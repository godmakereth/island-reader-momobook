//! Exercise only verify and readback in an isolated tree.
#[path = "../../verifier/tests/common/mod.rs"]
mod common;

use sha2::{Digest, Sha256};
use std::fs::{self, File};
use std::io::{Read, Seek, SeekFrom, Write};
use std::path::Path;
use std::process::{Command, Output};

const MIB_IN_SECTORS: u64 = 2048;
const PARTITIONS: &[(&str, u64)] = &[
    ("uboot_a", 32),
    ("uboot_b", 32),
    ("boot_a", 96 * MIB_IN_SECTORS),
    ("boot_b", 96 * MIB_IN_SECTORS),
    ("vbmeta_a", 32),
    ("vbmeta_b", 32),
    ("dtbo_a", 32),
    ("dtbo_b", 32),
    ("waveform", 2 * MIB_IN_SECTORS),
    ("security", 32),
    ("trust_a", 32),
    ("trust_b", 32),
    ("misc", 32),
    ("baseparameter", 32),
    ("super", 128 * MIB_IN_SECTORS),
];

const ID: &str =
    "device=0000000000000000\nfirmware=MOMO_EPD108_A06_T111_V05\nslot=_b\nbattery=90\ntime=1\n";

fn checksum(path: &Path) -> String {
    let mut file = File::open(path).unwrap();
    let mut hash = Sha256::new();
    let mut buf = vec![0; 512 * 1024];
    loop {
        let count = file.read(&mut buf).unwrap();
        if count == 0 {
            break;
        }
        hash.update(&buf[..count]);
    }
    let mut hex = String::new();
    for byte in hash.finalize() {
        std::fmt::Write::write_fmt(&mut hex, format_args!("{byte:02x}")).unwrap();
    }
    hex
}

fn verify(root: &Path, sample: &Path) -> Output {
    Command::new(root.join("tools/bin/momo-prep"))
        .current_dir(root)
        .arg("verify")
        .arg(sample)
        .output()
        .unwrap()
}

fn reject(root: &Path, sample: &Path, expected: &str) {
    let output = verify(root, sample);
    assert_eq!(output.status.code(), Some(1), "{output:?}");
    assert!(!String::from_utf8_lossy(&output.stdout).contains("核對通過"));
    assert!(
        String::from_utf8_lossy(&output.stderr).contains(expected),
        "{output:?}"
    );
}

fn edit_last_byte(path: &Path, byte: u8) {
    let mut file = File::options().write(true).open(path).unwrap();
    file.seek(SeekFrom::End(-1)).unwrap();
    file.write_all(&[byte]).unwrap();
}

#[test]
#[ignore = "Tests deployed binaries only. See preparation/tests/README.md."]
fn deployed_verify_accepts_intact_pair_and_rejects_drift() {
    let temp = common::Sample::create();
    let root = &temp.0;
    let bin = Path::new(env!("CARGO_MANIFEST_DIR")).join("../tools/bin");
    fs::create_dir_all(root.join("tools/bin")).unwrap();
    // Deliberately exclude adb, Rockchip tooling and all real device records.
    for exe in ["momo-prep", "momo-verify"] {
        fs::copy(bin.join(exe), root.join("tools/bin").join(exe)).unwrap();
    }
    let sample = root.join("合成測試 專用").join("1-0000000000000000");
    let folder = sample.join("雙讀核對");
    fs::create_dir_all(&folder).unwrap();
    let identity = sample.join("device.txt");
    fs::write(&identity, ID).unwrap();

    // Assemble expected file list and digest independently of the two executables.
    let mut manifest = format!("{}  device.txt\n", checksum(&identity));
    let mut names = PARTITIONS.iter().map(|(name, _)| *name).collect::<Vec<_>>();
    names.push("prefix");
    names.sort_unstable();
    for pass in ["A", "B"] {
        common::make_pass(&folder.join(pass), PARTITIONS);
        for name in &names {
            let rel = format!("雙讀核對/{pass}/{name}.img");
            manifest.push_str(&format!("{}  {rel}\n", checksum(&sample.join(&rel))));
        }
    }
    assert_eq!(manifest.lines().count(), 33);
    let list = folder.join("SHA256SUMS");
    fs::write(&list, &manifest).unwrap();
    let expected = checksum(&list);
    let result = verify(root, &sample);
    assert!(result.status.success(), "{result:?}");
    let text = String::from_utf8_lossy(&result.stdout);
    assert!(
        text.contains("核對通過") && text.contains(&expected),
        "{result:?}"
    );
    assert!(text.contains("不含 userdata"), "{result:?}");

    let readback = |path: &Path| {
        Command::new(root.join("tools/bin/momo-prep"))
            .current_dir(root)
            .arg("readback")
            .arg(&sample)
            .arg(path)
            .output()
            .unwrap()
    };
    assert!(!readback(&folder.join("A")).status.success());
    let after = root.join("獨立讀回模擬");
    fs::create_dir(&after).unwrap();
    for name in ["prefix.img", "waveform.img", "boot_a.img", "boot_b.img"] {
        fs::copy(folder.join("A").join(name), after.join(name)).unwrap();
    }
    let checked = readback(&after);
    assert!(checked.status.success(), "{checked:?}");
    edit_last_byte(&after.join("boot_a.img"), 7);
    let failed = readback(&after);
    assert_eq!(failed.status.code(), Some(1));
    assert!(String::from_utf8_lossy(&failed.stderr).contains("boot_a.img 與原備份不一致"));

    let a = folder.join("A/super.img");
    let b = folder.join("B/super.img");
    edit_last_byte(&b, 8);
    reject(root, &sample, "super.img 兩輪 SHA-256 不同");
    edit_last_byte(&a, 8);
    reject(root, &sample, "內容與原始清單不符");
    for path in [&a, &b] {
        edit_last_byte(path, 0);
    }

    fs::write(&identity, ID.replace("battery=90", "battery=91")).unwrap();
    reject(root, &sample, "內容與原始清單不符");
    fs::write(&identity, ID).unwrap();
    fs::write(&list, &manifest[..manifest.len() - 1]).unwrap();
    reject(root, &sample, "內容與原始清單不符");
    fs::write(&list, &manifest).unwrap();
    fs::remove_file(folder.join("A/waveform.img")).unwrap();
    reject(root, &sample, "缺少 waveform.img");
    // Even a valid checksum supplied at runtime cannot approve a changed executable.
    let altered = root.join("tools/bin/momo-verify");
    fs::remove_file(&altered).unwrap();
    fs::write(&altered, b"not an executable").unwrap();
    let rejected = Command::new(root.join("tools/bin/momo-prep"))
        .current_dir(root)
        .env("MOMO_VERIFY_SHA256", checksum(&altered))
        .arg("verify")
        .arg(&sample)
        .output()
        .unwrap();
    assert_eq!(rejected.status.code(), Some(1));
    assert!(String::from_utf8_lossy(&rejected.stderr).contains("驗證器版本或校驗值不符"));
    assert!(!root.join("原廠備份").exists());
}
