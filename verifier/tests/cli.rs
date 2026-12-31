//! Tiny, artificial fixtures only. No device or production backup paths.
use std::fs;
use std::io::Write;
use std::path::PathBuf;
use std::process::{Command, Output, Stdio};
mod common;
use common::{seal, Sample};

impl Sample {
    fn new() -> Self {
        let sample = Self::create();
        for dir in [sample.first(), sample.second()] {
            common::make_pass(
                &dir,
                &[
                    ("uboot_a", 32),
                    ("uboot_b", 32),
                    ("boot_a", 32),
                    ("boot_b", 32),
                    ("vbmeta_a", 32),
                    ("vbmeta_b", 32),
                    ("waveform", 32),
                    ("misc", 32),
                    ("super", 600),
                ],
            );
        }
        sample
    }
    fn first(&self) -> PathBuf {
        self.0.join("a")
    }
    fn second(&self) -> PathBuf {
        self.0.join("b")
    }
    fn verify(&self) -> Output {
        Command::new(env!("CARGO_BIN_EXE_momo-verify"))
            .arg(self.first())
            .arg(self.second())
            .output()
            .unwrap()
    }
    fn fails(&self, expected: &str) {
        let out = self.verify();
        assert_eq!(out.status.code(), Some(1));
        assert!(out.stdout.is_empty());
        let stderr = String::from_utf8_lossy(&out.stderr);
        assert!(
            stderr.contains(expected),
            "expected {expected}, got {stderr}"
        );
    }
    fn rejects_edit(&self, name: &str, edit: impl Fn(&mut [u8]), expected: &str) {
        let path = self.first().join(name);
        let original = fs::read(&path).unwrap();
        let mut data = original.clone();
        edit(&mut data);
        for dir in [self.first(), self.second()] {
            fs::write(dir.join(name), &data).unwrap();
        }
        self.fails(expected);
        for dir in [self.first(), self.second()] {
            fs::write(dir.join(name), &original).unwrap();
        }
    }
}

#[test]
fn valid_manifest_checked_by_shasum_in_both_directories() {
    let s = Sample::new();
    let out = s.verify();
    assert!(out.status.success(), "{out:?}");
    assert_eq!(String::from_utf8_lossy(&out.stdout).lines().count(), 10);
    for dir in [s.first(), s.second()] {
        let mut command = Command::new("/usr/bin/shasum")
            .current_dir(dir)
            .args(["-a", "256", "-c", "-"])
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .spawn()
            .unwrap();
        command
            .stdin
            .take()
            .unwrap()
            .write_all(&out.stdout)
            .unwrap();
        assert!(command.wait().unwrap().success());
    }
}

#[test]
fn invalid_gpt_and_overlap_rejected_even_when_both_reads_match() {
    let s = Sample::new();
    s.rejects_edit("prefix.img", |p| p[560] ^= 1, "表頭 CRC32");
    s.rejects_edit("prefix.img", |p| p[1032] ^= 1, "分區表 CRC32");
    s.rejects_edit(
        "prefix.img",
        |p| {
            p[1024 + 128 + 32..1024 + 128 + 40].copy_from_slice(&129u64.to_le_bytes());
            seal(p);
        },
        "互相重疊",
    );
    s.rejects_edit(
        "prefix.img",
        |p| {
            p[512 + 80..512 + 84].fill(255);
            seal(p);
        },
        "分區表超出",
    );
    s.rejects_edit("uboot_b.img", |p| p[20] ^= 1, "重疊部分不符");
}

#[test]
fn invalid_boot_and_blank_kernels() {
    let s = Sample::new();
    s.rejects_edit("boot_a.img", |p| p[0] = 0, "ANDROID!");
    s.rejects_edit("boot_b.img", |p| p[8..12].fill(255), "ramdisk");
    for b in [0, 0x55, 0xff] {
        s.rejects_edit("boot_b.img", |p| p[4096..].fill(b), "核心起始區");
    }
}

#[test]
fn invalid_avb_geometry_waveform_and_cc_reads() {
    let s = Sample::new();
    s.rejects_edit("vbmeta_a.img", |p| p[3] = 0, "AVB0");
    s.rejects_edit("vbmeta_b.img", |p| p[12..20].fill(255), "AVB 版本");
    s.rejects_edit("waveform.img", |p| p.fill(0xff), "空白");
    s.rejects_edit("super.img", |p| p[8192] = 0, "LP geometry");
    s.rejects_edit("super.img", |p| p[262144..266240].fill(0xcc), "0xCC");
}

#[test]
fn missing_unlisted_and_short_images() {
    let s = Sample::new();
    fs::write(s.first().join("unknown.img"), [0u8]).unwrap();
    s.fails("不在 GPT");
    fs::remove_file(s.first().join("unknown.img")).unwrap();
    fs::write(s.first().join("waveform.img"), [0u8; 512]).unwrap();
    s.fails("檔案長度");
    fs::remove_file(s.first().join("uboot_a.img")).unwrap();
    s.fails("缺少必要映像 uboot_a");
}

#[test]
fn two_reads_must_agree_including_prefix_and_extras() {
    let s = Sample::new();
    for name in ["waveform.img", "prefix.img", "super.img"] {
        let path = s.second().join(name);
        let raw = fs::read(&path).unwrap();
        let mut data = raw.clone();
        *data.last_mut().unwrap() ^= 8;
        fs::write(&path, &data).unwrap();
        s.fails(&format!("{name} 兩輪 SHA-256 不同"));
        fs::write(&path, &raw).unwrap();
    }
    fs::remove_file(s.second().join("misc.img")).unwrap();
    s.fails("兩輪映像清單不一致");
}

#[test]
fn same_directory_and_linked_files_not_accepted() {
    let s = Sample::new();
    let out = Command::new(env!("CARGO_BIN_EXE_momo-verify"))
        .arg(s.first())
        .arg(s.first())
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(1));
    assert!(out.stdout.is_empty());
    let path = s.second().join("waveform.img");
    let target = s.first().join("waveform.img");
    fs::remove_file(&path).unwrap();
    std::os::unix::fs::symlink(&target, &path).unwrap();
    s.fails("拒絕連結");
    fs::remove_file(&path).unwrap();
    fs::hard_link(&target, &path).unwrap();
    s.fails("拒絕連結");
}
