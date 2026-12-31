mod gpt;
use gpt::{Layout, MIN_PREFIX, SECTOR};
use sha2::{Digest, Sha256};
use std::collections::{BTreeMap, BTreeSet};
use std::env;
use std::fs::{self, File};
use std::io::{Read, Seek, SeekFrom, Write};
use std::os::unix::fs::MetadataExt;
use std::path::Path;

type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;
type Manifest = BTreeMap<String, String>;

fn check(ok: bool, reason: &str) -> Result<()> {
    if !ok {
        return Err(reason.into());
    }
    Ok(())
}

fn le32(data: &[u8], offset: usize) -> u32 {
    u32::from_le_bytes(data[offset..offset + 4].try_into().unwrap())
}

// The caller supplies the first 128 KiB, or a smaller image in full. These are structure checks, not
// proof of authenticity or a substitute for an actual boot test.
fn check_image_header(label: &str, bytes: &[u8], size: u64) -> Result<()> {
    if matches!(label, "boot_a" | "boot_b") {
        check(&bytes[..8] == b"ANDROID!", "缺少 ANDROID! 開機標頭")?;
        let kernel = u64::from(le32(bytes, 8));
        let (page, ramdisk) = match le32(bytes, 40) {
            0..=2 => (u64::from(le32(bytes, 36)), u64::from(le32(bytes, 16))),
            3 | 4 => {
                check(
                    (1580..=4096).contains(&le32(bytes, 20)),
                    "boot 表頭長度異常",
                )?;
                (4096, u64::from(le32(bytes, 12)))
            }
            _ => return Err("無法辨識 boot 標頭版本".into()),
        };
        check(
            (2048..=65536).contains(&page)
                && page.is_power_of_two()
                && kernel > 0
                && page + kernel.div_ceil(page) * page + ramdisk <= size,
            "boot 分頁或核心與 ramdisk 大小異常",
        )?;
        let sample = &bytes[page as usize..((page + kernel) as usize).min(bytes.len())];
        check(
            sample.iter().any(|&b| b != sample[0]) && sample.iter().any(|&b| b != 0 && b != 255),
            "開機映像的核心起始區全為填充資料",
        )?;
    } else if matches!(label, "vbmeta_a" | "vbmeta_b") {
        check(&bytes[..4] == b"AVB0", "缺少 AVB0 驗證標頭")?;
        let major = u32::from_be_bytes(bytes[4..8].try_into().unwrap());
        let auth = u64::from_be_bytes(bytes[12..20].try_into().unwrap());
        let aux = u64::from_be_bytes(bytes[20..28].try_into().unwrap());
        check(
            major == 1
                && auth.is_multiple_of(64)
                && aux.is_multiple_of(64)
                && auth <= size - 256
                && aux <= size - 256 - auth,
            "AVB 版本或區塊長度異常",
        )?;
    } else if label == "super" {
        // Raw dynamic-partition image, not Android sparse format.
        check(
            bytes.len() >= 8196
                && le32(bytes, 4096) == 0x616c4467
                && le32(bytes, 8192) == 0x616c4467,
            "super 缺少主要或備用 LP geometry 標記",
        )?;
    }
    Ok(())
}

fn open_image(path: &Path) -> Result<File> {
    let meta = path.symlink_metadata()?;
    check(
        meta.is_file() && meta.nlink() == 1,
        "只接受一般檔案，拒絕連結",
    )?;
    let file = File::open(path)?;
    let actual = file.metadata()?;
    check(
        (actual.dev(), actual.ino()) == (meta.dev(), meta.ino()),
        "讀取時檔案已被替換",
    )?;
    Ok(file)
}

fn digest(
    mut file: File,
    label: &str,
    size: u64,
    mut overlap: Option<(&mut File, u64)>,
) -> Result<String> {
    check(file.metadata()?.len() == size, "檔案長度與分區大小不符")?;
    let mut hash = Sha256::new();
    let mut buf = vec![0; 128 * 1024];
    let mut other = vec![0; buf.len()];
    let mut first_byte = 0;
    let mut varied = false;
    let mut non_blank = false;
    let mut offset = 0;
    while offset < size {
        let len = (size - offset).min(buf.len() as u64) as usize;
        let block = &mut buf[..len];
        file.read_exact(block)?;
        if offset == 0 {
            check_image_header(label, block, size)?;
            first_byte = block[0];
        }
        for page in block.chunks(4096) {
            check(!page.iter().all(|&b| b == 0xcc), "發現整塊 0xCC 資料")?;
        }
        non_blank = non_blank || block.iter().any(|&b| b != 0 && b != 255);
        varied = varied || block.iter().any(|&b| b != first_byte);
        if let Some((prefix, end)) = &mut overlap {
            let count = (*end).saturating_sub(offset).min(len as u64) as usize;
            if count > 0 {
                prefix.read_exact(&mut other[..count])?;
                check(
                    other[..count] == block[..count],
                    "內容與 prefix.img 重疊部分不符",
                )?;
            }
        }
        hash.update(block);
        offset += len as u64;
    }
    if REQUIRED.contains(&label) || UBOOT.contains(&label) || label == "super" {
        check(non_blank && varied, "只有空白或固定填充值")?;
    }
    check(file.read(&mut [0])? == 0, "讀取時檔案長度改變")?;
    let mut hex = String::with_capacity(64);
    for byte in hash.finalize() {
        std::fmt::Write::write_fmt(&mut hex, format_args!("{byte:02x}"))?;
    }
    Ok(hex)
}

const REQUIRED: &[&str] = &["boot_a", "boot_b", "vbmeta_a", "vbmeta_b", "waveform"];
const UBOOT: &[&str] = &["uboot", "uboot_a", "uboot_b"];

fn labels(dir: &Path, layout: &Layout) -> Result<BTreeSet<String>> {
    let mut found = BTreeSet::new();
    for item in fs::read_dir(dir)? {
        let name = item?.file_name();
        let Some(label) = name.to_str().ok_or("檔名非 UTF-8")?.strip_suffix(".img") else {
            continue;
        };
        if label == "prefix" {
            continue;
        }
        check(
            label
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b"_.-".contains(&b)),
            "不支援的分區檔名",
        )?;
        check(
            layout.contains_key(label),
            &format!("{label}.img 不在 GPT 內"),
        )?;
        found.insert(label.to_owned());
    }
    for &label in REQUIRED
        .iter()
        .chain(UBOOT.iter().filter(|&&key| layout.contains_key(key)))
    {
        check(found.contains(label), &format!("缺少必要映像 {label}.img"))?;
    }
    Ok(found)
}

fn read_pass(dir: &Path) -> Result<Manifest> {
    let mut prefix =
        open_image(&dir.join("prefix.img")).map_err(|e| format!("prefix.img — {e}"))?;
    let len = prefix.metadata()?.len();
    check(
        len >= MIN_PREFIX as u64 && len.is_multiple_of(SECTOR),
        "prefix.img 必須至少 4 MiB 並與磁區對齊",
    )?;
    let mut head = vec![0; MIN_PREFIX];
    prefix.read_exact(&mut head)?;
    let layout = gpt::parse(&head)?;
    let selected = labels(dir, &layout)?;
    let mut manifest = Manifest::new();
    for label in selected {
        let name = format!("{label}.img");
        let range = &layout[&label];
        let overlap = if range.start < len {
            prefix.seek(SeekFrom::Start(range.start))?;
            Some((&mut prefix, len - range.start))
        } else {
            None
        };
        let hash = open_image(&dir.join(&name))
            .and_then(|f| digest(f, &label, range.end - range.start, overlap))
            .map_err(|e| format!("{name} — {e}"))?;
        manifest.insert(name, hash);
    }
    prefix.rewind()?;
    manifest.insert(
        "prefix.img".into(),
        digest(prefix, "prefix", len, None).map_err(|e| format!("prefix.img — {e}"))?,
    );
    Ok(manifest)
}

fn run() -> Result<()> {
    let args: Vec<_> = env::args_os().collect();
    check(args.len() == 3, "用法為 momo-verify 第一輪目錄 第二輪目錄")?;
    let (a, b) = (Path::new(&args[1]), Path::new(&args[2]));
    let (ma, mb) = (a.symlink_metadata()?, b.symlink_metadata()?);
    check(
        ma.is_dir() && mb.is_dir() && (ma.dev(), ma.ino()) != (mb.dev(), mb.ino()),
        "需要兩個不同的實體目錄",
    )?;
    let first = read_pass(a).map_err(|e| format!("第一輪 — {e}"))?;
    let second = read_pass(b).map_err(|e| format!("第二輪 — {e}"))?;
    check(first.keys().eq(second.keys()), "兩輪映像清單不一致")?;
    for (name, hash) in &first {
        check(second[name] == *hash, &format!("{name} 兩輪 SHA-256 不同"))?;
    }
    let mut out = std::io::stdout().lock();
    for (name, hash) in first {
        writeln!(out, "{hash}  {name}")?;
    }
    Ok(())
}

fn main() {
    if let Err(error) = run() {
        eprintln!("備份驗證未通過 — {error}");
        std::process::exit(1);
    }
}
