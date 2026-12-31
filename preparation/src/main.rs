// Local, read-only acquisition. No loader changes, reboot or flash operations.
#[path = "../../verifier/src/gpt.rs"]
mod gpt;
use sha2::{Digest, Sha256};
use std::os::unix::fs::{DirBuilderExt, MetadataExt};
use std::{
    env,
    fs::{self, File},
    io::{Read, Write},
    path::Path,
    process::Command,
    time::{SystemTime, UNIX_EPOCH},
};
type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;
const MIB: u64 = 1024 * 1024;
const ADB: &str = "tools/android/platform-tools/adb";
const ADB_SUM: &str = "4b33aa705f7c9ac99b8bf10fa145f92569ba23289cabeab5ab4b03b63ccfc1ba";
const VERIFY: &str = "tools/bin/momo-verify";
const RK: &str = "tools/rockchip/bin/rkdeveloptool";
// Embedded at compile time. Runtime environment changes never alter the pins.
const VERIFY_SUM: Option<&str> = option_env!("MOMO_VERIFY_SHA256");
const RK_SUM: Option<&str> = option_env!("MOMO_RK_SHA256");
const DEST: &str = "原廠備份";
const V5: &str = "MOMO_EPD108_A06_T111_V05";
const V6: &str = "MOMO_EPD108_A06_T114_V06";
const NAMES: [&str; 15] = [
    "boot_a",
    "boot_b",
    "uboot_a",
    "uboot_b",
    "vbmeta_a",
    "vbmeta_b",
    "dtbo_a",
    "dtbo_b",
    "waveform",
    "security",
    "trust_a",
    "trust_b",
    "misc",
    "baseparameter",
    "super",
];

fn check(ok: bool, reason: &str) -> Result<()> {
    if ok {
        Ok(())
    } else {
        Err(reason.into())
    }
}
fn le32(data: &[u8], i: usize) -> u32 {
    u32::from_le_bytes(data[i..i + 4].try_into().unwrap())
}
fn checksum(data: impl AsRef<[u8]>) -> String {
    let mut hex = String::with_capacity(64);
    for b in Sha256::digest(data) {
        std::fmt::Write::write_fmt(&mut hex, format_args!("{b:02x}")).unwrap();
    }
    hex
}
fn timestamp() -> Result<u64> {
    Ok(SystemTime::now().duration_since(UNIX_EPOCH)?.as_secs())
}
fn new_file(path: &Path, data: impl AsRef<[u8]>) -> Result<()> {
    let mut f = File::create_new(path)?;
    f.write_all(data.as_ref())?;
    f.sync_all()?;
    Ok(())
}
fn call(cmd: &mut Command, desc: &str) -> Result<String> {
    let out = cmd.output().map_err(|e| format!("{desc} 啟動失敗 {e}"))?;
    check(
        out.status.success(),
        &format!("{desc} 失敗，狀態 {}", out.status),
    )?;
    Ok(String::from_utf8(out.stdout)?.trim().to_owned())
}
fn usb_count(s: &str) -> usize {
    s.lines()
        .filter(|v| {
            v.split_once('=').is_some_and(|(k, v)| {
                k.trim().ends_with("\"idVendor\"") && matches!(v.trim(), "8711" | "0x2207")
            })
        })
        .count()
}
fn device(s: &str) -> Result<(&str, &str)> {
    let list: Vec<_> = s
        .lines()
        .filter(|l| !l.is_empty() && !l.starts_with("List of devices") && !l.starts_with('*'))
        .collect();
    check(
        list.len() == 1,
        "需要剛好一台 ADB 裝置。請檢查 USB 資料線、MMI 選單及本機授權。",
    )?;
    let values: Vec<_> = list[0].split_whitespace().collect();
    check(
        values.get(1) == Some(&"device"),
        "ADB 尚未授權或離線。請確認畫面與本機授權。",
    )?;
    let tid = values
        .iter()
        .find_map(|v| v.strip_prefix("transport_id:"))
        .ok_or("沒有 USB 連線編號")?;
    check(
        tid.parse::<u64>().is_ok() && values[0] != "????????????",
        "無法辨識裝置",
    )?;
    Ok((values[0], tid))
}
fn version<'a>(a: &'a str, b: &'a str, slot: &str) -> Result<&'a str> {
    check(
        a.is_empty() || b.is_empty() || a == b,
        "兩欄韌體資訊不同，先核對原機畫面。",
    )?;
    let v = if a.is_empty() { b } else { a };
    check(matches!(slot, "_a" | "_b"), "無法確認開機槽")?;
    check(
        (v == V5 && slot == "_b") || v == V6,
        "不符合已查核的韌體或開機槽，請停下核對，不要切槽或自行更新。",
    )?;
    Ok(v)
}
fn private_root(path: &Path) -> Result<()> {
    if let Err(e) = fs::DirBuilder::new().mode(0o700).create(path) {
        if e.kind() != std::io::ErrorKind::AlreadyExists {
            return Err(e.into());
        }
    }
    let meta = path.symlink_metadata()?;
    check(
        meta.is_dir() && meta.mode() & 0o077 == 0,
        "備份根目錄須為僅自己可存取的實體目錄，請先檢查權限與連結。",
    )
}
fn verified_tool(path: &str, expected: &str, error: &str) -> Result<()> {
    let file = Path::new(path);
    let meta = file
        .symlink_metadata()
        .map_err(|_| format!("找不到 {path}，請先參閱 docs/backup.md"))?;
    check(
        meta.is_file() && meta.nlink() == 1 && checksum(fs::read(file)?) == expected,
        error,
    )
}
fn probe() -> Result<()> {
    verified_tool(ADB, ADB_SUM, "ADB 檔案校驗失敗")?;
    println!("ADB 37.0.4 核對通過。只檢查 USB 裝置與系統資訊。");
    let usb = call(
        Command::new("/usr/sbin/ioreg").args(["-p", "IOUSB", "-r", "-l", "-w0"]),
        "USB 檢查",
    )?;
    match usb_count(&usb) {
        0 => return Err("未偵測到 Rockchip USB 裝置。未建立任何備份。".into()),
        1 => (),
        _ => return Err("偵測到多台 Rockchip USB 裝置，請只保留一台。".into()),
    }
    let list = call(Command::new(ADB).args(["devices", "-l"]), "ADB 列舉")?;
    let (ident, id) = device(&list)?;
    // libusb may omit usb: from the transport listing. Ask ADB for the
    // USB-only transport, then pin later queries to the specific id.
    let usb_serial = call(
        Command::new(ADB).args(["-d", "get-serialno"]),
        "USB 身分核對",
    )?;
    check(
        usb_serial == ident && ident != "unknown",
        "USB 裝置與 ADB 名單不符",
    )?;
    let adb = |args: &[&str]| {
        call(
            Command::new(ADB).args(["-t", id, "shell"]).args(args),
            "ADB 讀取",
        )
    };
    let prop = |name: &str| adb(&["getprop", name]);
    let model = prop("ro.product.model")?;
    check(
        model.to_ascii_lowercase().contains("momobook") || model == "ME0701-C-N",
        "型號無法確認，停止讀取。",
    )?;
    let android = prop("ro.build.version.release")?;
    let fota = prop("ro.fota.version")?;
    let display = prop("ro.fota.display.version")?;
    let slot = prop("ro.boot.slot_suffix")?;
    println!("型號 {model}\nAndroid {android}\n韌體 {fota}\n顯示版本 {display}\n開機槽 {slot}");
    check(android == "11", "這份備份流程只評估過 Android 11。")?;
    let ver = version(&fota, &display, &slot)?;
    // Heuristics only. A normal release build cannot prove stock provenance.
    let build = prop("ro.build.type")?;
    let manager = adb(&["pm", "list", "packages", "com.topjohnwu.magisk"])?;
    check(
        build == "user" && manager.is_empty(),
        "系統有修改跡象或原廠狀態無法確認，不能直接當成原廠來源。",
    )?;
    let battery = adb(&["dumpsys", "battery"])?;
    let val = |s: &str| {
        battery
            .lines()
            .find_map(|line| line.trim().strip_prefix(s))
            .and_then(|v| v.trim().parse::<u32>().ok())
    };
    let level = val("level:").ok_or("無法確認電量")?;
    check(
        val("scale:") == Some(100) && (80..=100).contains(&level),
        "電量未確認或低於 80%，先充電。",
    )?;
    let key = &checksum(ident)[..16];
    let t = timestamp()?;
    private_root(Path::new(DEST))?;
    let dir = Path::new(DEST).join(format!("{t}-{key}"));
    fs::create_dir(&dir)?;
    new_file(
        &dir.join("device.txt"),
        format!("device={key}\nfirmware={ver}\nslot={slot}\nbattery={level}\ntime={t}\n"),
    )?;
    println!("電量 {level}%　裝置代號 {key}\n檢查紀錄存於 {}\n尚未讀取分區。請核對機身畫面並先匯出個人資料。",dir.display());
    Ok(())
}
fn main() {
    if let Err(e) = run() {
        eprintln!("停止　{e}");
        std::process::exit(1)
    }
}
fn run() -> Result<()> {
    let args: Vec<_> = env::args_os().skip(1).collect();
    match (args.first().and_then(|s| s.to_str()), args.len()) {
        (Some("probe"), 1) => probe(),
        (Some("capture"), 2) => capture(Path::new(&args[1])),
        (Some("verify"), 2) => verify(Path::new(&args[1])),
        (Some("readback"), 3) => readback(Path::new(&args[1]), Path::new(&args[2])),
        _ => Err(
            "用法 momo-prep probe、capture / verify 加記錄目錄，或 readback 加記錄與讀回目錄"
                .into(),
        ),
    }
}
fn identity(dir: &Path, fresh: bool) -> Result<String> {
    check(
        dir.symlink_metadata().is_ok_and(|m| m.is_dir()),
        "找不到指定資料夾。請拖入本次檢查的實體目錄。",
    )?;
    let path = dir.join("device.txt");
    check(
        path.symlink_metadata()
            .is_ok_and(|m| m.is_file() && m.len() < 4096),
        "此目錄缺少有效的 device.txt。請選擇 01 檢查後產生的資料夾。",
    )?;
    let text = fs::read_to_string(path)?;
    let field = |key: &str| {
        text.lines()
            .find_map(|l| l.strip_prefix(key))
            .ok_or("檢查紀錄不完整")
    };
    let t = field("time=")?.parse::<u64>()?;
    let name = field("device=")?;
    check(
        name.len() == 16 && name.bytes().all(|b| b.is_ascii_hexdigit()),
        "缺少裝置代號",
    )?;
    check(
        dir.file_name().and_then(|f| f.to_str()) == Some(format!("{t}-{name}").as_str()),
        "裝置紀錄和資料夾不相符",
    )?;
    check(
        (80..=100).contains(&field("battery=")?.parse::<u32>()?),
        "電量紀錄有誤",
    )?;
    let slot = field("slot=")?;
    let v = version(field("firmware=")?, "", slot)?;
    if fresh {
        check(
            dir.canonicalize()?.parent() == Some(Path::new(DEST).canonicalize()?.as_path()),
            "請選擇本機原始檢查目錄",
        )?;
        check(
            timestamp()?.checked_sub(t).is_some_and(|s| s <= 3600),
            "檢查已超過一小時，請重新辨識。",
        )?;
    }
    println!("請核對來源　{name}　{v}　boot{slot}");
    Ok(checksum(&text))
}
fn loader_line(s: &str) -> Result<&str> {
    let mut lines = s.lines().filter(|s| s.contains("DevNo="));
    let line = lines
        .next()
        .ok_or("目前找不到 Loader 裝置。此工具不會切換模式。")?;
    check(
        lines.next().is_none()
            && line.contains("Vid=0x2207,")
            && line.contains("LocationID=")
            && line.ends_with("Loader"),
        "需要唯一且可讀取的 Rockchip Loader 裝置。",
    )?;
    Ok(line)
}
fn plan(layout: &gpt::Layout) -> Result<u64> {
    let mut total = gpt::MIN_PREFIX as u64;
    for name in NAMES {
        let r = layout
            .get(name)
            .ok_or_else(|| format!("缺少 {name}，需另行核對分區表"))?;
        let len = r.end - r.start;
        let ok = match name {
            "boot_a" | "boot_b" => len == 96 * MIB,
            "super" => (128 * MIB..=16 * 1024 * MIB).contains(&len),
            "waveform" => len == 2 * MIB,
            _ => (512..=128 * MIB).contains(&len),
        };
        check(
            ok && r.end <= 64 * 1024 * MIB,
            &format!("{name} 大小或位置異常"),
        )?;
        total += len;
    }
    Ok(total)
}
fn validate_first_block(label: &str, b: &[u8]) -> Result<()> {
    if label.starts_with("boot_") {
        check(b.starts_with(b"ANDROID!"), "開機區資料無效")?
    }
    if label == "super" {
        check(
            b.len() >= 8196 && le32(b, 4096) == 0x616c4467 && le32(b, 8192) == 0x616c4467,
            "無法辨識 super 主副結構",
        )?
    }
    Ok(())
}
fn check_verifier() -> Result<()> {
    verified_tool(
        VERIFY,
        VERIFY_SUM.ok_or("未指定驗證器摘要，請用 sh tools/build-local.sh 重新建置。")?,
        "驗證器版本或校驗值不符",
    )
}
fn capture(dir: &Path) -> Result<()> {
    let ident = identity(dir, true)?;
    for entry in fs::read_dir(dir)? {
        let entry = entry?;
        check(
            entry.file_type()?.is_file()
                && (entry.file_name() == "device.txt" || entry.file_name() == ".DS_Store"),
            "目錄已使用或有額外檔案，禁止重用或覆寫。",
        )?;
    }
    verified_tool(
        RK,
        RK_SUM.ok_or("未建置 Rockchip 工具，請參閱 docs/backup.md 的選用建置。")?,
        "rkdeveloptool 校驗不符",
    )?;
    check_verifier()?;
    let work = dir.join("未完成");
    fs::create_dir(&work)?;
    let logs = work.join("連線記錄");
    fs::create_dir(&logs)?;
    let rk = Path::new(RK).canonicalize()?;
    let list = || -> Result<String> {
        let s = call(
            Command::new(&rk).current_dir(&logs).arg("list"),
            "檢查 Loader 模式",
        )?;
        Ok(loader_line(&s)?.to_owned())
    };
    let device = list()?;
    println!("低階 USB 無法自動核對 ADB 序號。確定仍接同一台原機、已核對原廠狀態及電量後，輸入上方 16 碼裝置代號才會開始讀取。");
    let mut response = String::new();
    std::io::stdin().read_line(&mut response)?;
    let id = dir
        .file_name()
        .unwrap()
        .to_str()
        .unwrap()
        .split_once('-')
        .unwrap()
        .1;
    check(
        response.trim() == id && identity(dir, true)? == ident,
        "未確認同一台機器，取消",
    )?;
    let part = work.join("chunk.tmp");
    let read = |folder: &Path, label: &str, start: u64, len: u64| -> Result<()> {
        let mut img = File::create_new(folder.join(format!("{label}.img")))?;
        let mut pos = 0;
        while pos < len {
            check(list()? == device, "USB 位置或狀態變更，保留未完成資料")?;
            let bytes = (len - pos).min(64 * MIB);
            let tmp = work.canonicalize()?.join("chunk.tmp");
            check(!tmp.try_exists()?, "找到未處理的暫存資料")?;
            call(
                Command::new(&rk)
                    .current_dir(&logs)
                    .arg("read")
                    .arg(((start + pos) / gpt::SECTOR).to_string())
                    .arg(bytes.to_string())
                    .arg(&tmp),
                "RK 讀取",
            )?;
            check(
                part.symlink_metadata()?.is_file() && part.metadata()?.len() == bytes,
                "暫存映像大小異常",
            )?;
            let mut block = Vec::with_capacity(bytes as usize);
            File::open(&part)?.read_to_end(&mut block)?;
            check(
                !block
                    .as_chunks::<4096>()
                    .0
                    .iter()
                    .any(|p| p.iter().all(|v| *v == 0xcc)),
                "偵測到無效 0xCC 資料。保留現場，停止讀取。",
            )?;
            if pos == 0 {
                validate_first_block(label, &block)?;
            }
            img.write_all(&block)?;
            fs::remove_file(&part)?;
            pos += bytes;
        }
        img.sync_all()?;
        println!("  {label}　{} MiB", len / MIB);
        Ok(())
    };
    let mut first = None;
    for pass in ["A", "B"] {
        println!("讀取第 {pass} 輪，請保持供電與連接");
        let folder = work.join(pass);
        fs::create_dir(&folder)?;
        read(&folder, "prefix", 0, gpt::MIN_PREFIX as u64)?;
        let prefix = fs::read(folder.join("prefix.img"))?;
        let layout = gpt::parse(&prefix)?;
        let total = plan(&layout)?;
        if let Some(prev) = first.as_ref() {
            check(prev == &prefix, "兩輪 GPT 或前段資料不同")?;
        } else {
            let free = call(Command::new("/bin/df").arg("-Pk").arg(dir), "檢查可用空間")?;
            let kb = free
                .lines()
                .last()
                .and_then(|s| s.split_whitespace().nth(3))
                .ok_or("無法取得可用空間")?
                .parse::<u64>()?;
            check(
                kb >= (2 * total + 2048 * MIB) / 1024,
                "空間不足以雙讀系統分區並預留 2 GiB",
            )?;
            first = Some(prefix);
        }
        for label in NAMES {
            let r = &layout[label];
            read(&folder, label, r.start, r.end - r.start)?;
        }
    }
    check(
        list()? == device && identity(dir, false)? == ident,
        "來源資料或 USB 位置已變更",
    )?;
    let manifest = compare(&work, &ident)?;
    new_file(&work.join("SHA256SUMS"), manifest)?;
    let target = dir.join("雙讀核對");
    check(!target.try_exists()?, "已有核對結果，停止")?;
    fs::rename(&work, &target)?;
    verify(dir)
}
fn compare(folder: &Path, ident: &str) -> Result<String> {
    check_verifier()?;
    check(folder.symlink_metadata()?.is_dir(), "需要實體資料夾")?;
    for pass in ["A", "B"] {
        let dir = folder.join(pass);
        check(dir.symlink_metadata()?.is_dir(), "雙讀資料夾不可為連結")?;
        let header = dir.join("prefix.img").symlink_metadata()?;
        check(
            header.is_file() && header.len() == gpt::MIN_PREFIX as u64,
            "原始磁碟前段長度或檔案形式錯誤",
        )?;
        plan(&gpt::parse(&fs::read(dir.join("prefix.img"))?)?)?;
        for name in NAMES {
            check(
                dir.join(format!("{name}.img")).is_file(),
                &format!("缺少 {name}.img"),
            )?;
        }
    }
    let result = Command::new(VERIFY)
        .arg(folder.join("A"))
        .arg(folder.join("B"))
        .output()?;
    check(
        result.status.success(),
        &String::from_utf8_lossy(&result.stderr),
    )?;
    let mut manifest = format!("{ident}  device.txt\n");
    let lines = String::from_utf8(result.stdout)?;
    check(lines.lines().count() == NAMES.len() + 1, "映像數量不符")?;
    for pass in ["A", "B"] {
        for line in lines.lines() {
            let (hash, name) = line.split_once("  ").ok_or("雜湊清單格式錯誤")?;
            manifest.push_str(&format!("{hash}  雙讀核對/{pass}/{name}\n"));
        }
    }
    Ok(manifest)
}
fn verified_manifest(dir: &Path) -> Result<String> {
    let ident = identity(dir, false)?;
    let folder = dir.join("雙讀核對");
    check(
        folder.symlink_metadata().is_ok_and(|m| m.is_dir()),
        "缺少雙讀核對目錄，原廠備份尚未完成。",
    )?;
    let sums = folder
        .join("SHA256SUMS")
        .symlink_metadata()
        .map_err(|_| "缺少核對清單，請保留現場。")?;
    check(sums.is_file() && sums.len() < 65536, "清單類型或大小不正確")?;
    let stored = fs::read_to_string(folder.join("SHA256SUMS"))
        .map_err(|_| "缺少雙讀清單，不能當作完成備份")?;
    check(stored == compare(&folder, &ident)?, "內容與原始清單不符")?;
    Ok(stored)
}
fn verify(dir: &Path) -> Result<()> {
    let stored = verified_manifest(dir)?;
    println!("核對通過　每輪含前 4 MiB、14 個關鍵分區與 super。不含 userdata，未做刷回測試。\n清單識別碼 {}　請將此值另外保存，外接副本也要比對。",checksum(stored));
    Ok(())
}
fn readback(dir: &Path, later: &Path) -> Result<()> {
    let expected = verified_manifest(dir)?;
    check(
        later.symlink_metadata()?.is_dir()
            && !later.canonicalize()?.starts_with(dir.canonicalize()?),
        "請選擇獨立的實機讀回目錄，不能拿原備份自我比對。",
    )?;
    let mut buf = vec![0; 256 * 1024];
    for name in ["prefix.img", "waveform.img", "boot_a.img", "boot_b.img"] {
        let rel = format!("雙讀核對/A/{name}");
        let original = dir.join(&rel).metadata()?;
        let path = later.join(name);
        let info = path
            .symlink_metadata()
            .map_err(|_| format!("缺少讀回檔 {name}"))?;
        check(
            info.is_file()
                && info.nlink() == 1
                && info.len() == original.len()
                && (info.dev(), info.ino()) != (original.dev(), original.ino()),
            &format!("讀回檔 {name} 類型或長度不符"),
        )?;
        let mut f = File::open(&path)?;
        let mut h = Sha256::new();
        loop {
            let n = f.read(&mut buf)?;
            if n == 0 {
                break;
            }
            h.update(&buf[..n]);
        }
        let mut hex = String::with_capacity(64);
        for b in h.finalize() {
            std::fmt::Write::write_fmt(&mut hex, format_args!("{b:02x}"))?;
        }
        check(
            expected.lines().any(|s| s == format!("{hex}  {rel}")),
            &format!("讀回檔 {name} 與原備份不一致。請保留連線，先不要重開機。"),
        )?;
        println!("{name}　長度與 SHA-256 一致");
    }
    println!(
        "四份讀回檔與原備份相同。仍需確認檔案來自實機，並另測開機和各項功能。清單識別碼 {}",
        checksum(expected)
    );
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn private_root_creates_real_directory_and_rejects_links() {
        let base = std::env::temp_dir().join(format!(
            "momo-root-{}-{}",
            std::process::id(),
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        fs::create_dir(&base).unwrap();
        let root = base.join("backup");
        private_root(&root).unwrap();
        private_root(&root).unwrap();
        assert_eq!(root.metadata().unwrap().mode() & 0o077, 0);
        let link = base.join("linked");
        std::os::unix::fs::symlink(&root, &link).unwrap();
        assert!(private_root(&link).is_err());
        fs::remove_dir_all(&base).unwrap();
    }
    #[test]
    fn detects_usb() {
        assert_eq!(
            usb_count("  | \"idVendor\" = 8711\n  \"idProduct\" = 8711"),
            1
        );
    }
    #[test]
    fn adb_rejects_unsafe() {
        for s in [
            "",
            "test unauthorized usb:1 transport_id:2",
            "a device usb:1 transport_id:4\nb device usb:2 transport_id:5",
            "x device",
        ] {
            assert!(device(s).is_err());
        }
        assert_eq!(
            device("List of devices attached\ntest device usb:1 transport_id:2").unwrap(),
            ("test", "2")
        );
        assert_eq!(device("test device transport_id:1").unwrap(), ("test", "1"));
    }
    #[test]
    fn version_gate() {
        assert!(version(V5, "", "_b").is_ok());
        assert!(version("", V6, "_a").is_ok());
        assert!(version(V5, V6, "_b").is_err());
        assert!(version(V5, V5, "_a").is_err());
        assert!(version("X", "", "").is_err());
    }
    #[test]
    fn exclude_maskrom_and_multiple() {
        let s = "DevNo=1\tVid=0x2207,Pid=0x350a,LocationID=4\tLoader";
        assert!(loader_line(s).is_ok());
        assert!(loader_line(&s.replace("Loader", "Maskrom")).is_err());
        assert!(loader_line(&format!("{s}\n{s}")).is_err());
    }
    #[test]
    fn no_empty() {
        assert!(plan(&gpt::Layout::new()).is_err());
        assert!(validate_first_block("super", &[0; 8196]).is_err());
        assert!(validate_first_block("boot_b", &[0; 16]).is_err());
    }
}
