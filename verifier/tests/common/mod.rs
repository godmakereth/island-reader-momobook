//! Synthetic GPT and raw partition fixtures. Only use in a new temporary directory.
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

fn crc(data: &[u8]) -> u32 {
    let mut table = [0u32; 256];
    for (i, t) in table.iter_mut().enumerate() {
        *t = i as u32;
        for _ in 0..8 {
            *t = (*t >> 1) ^ (0u32.wrapping_sub(*t & 1) & 0xedb88320);
        }
    }
    !data
        .iter()
        .fold(!0u32, |c, &b| (c >> 8) ^ table[(c as u8 ^ b) as usize])
}

pub fn seal(prefix: &mut [u8]) {
    let table = crc(&prefix[1024..1024 + 128 * 128]);
    let h = &mut prefix[512..604];
    h[88..92].copy_from_slice(&table.to_le_bytes());
    h[16..20].fill(0);
    let sum = crc(h);
    h[16..20].copy_from_slice(&sum.to_le_bytes());
}

pub fn make_pass(dir: &Path, partitions: &[(&str, u64)]) {
    fs::create_dir(dir).unwrap();
    let mut prefix = vec![0u8; 4 * 1024 * 1024];
    let h = &mut prefix[512..604];
    h[..8].copy_from_slice(b"EFI PART");
    h[10] = 1;
    h[12] = 92;
    h[24] = 1;
    h[32..40].copy_from_slice(&1_048_575u64.to_le_bytes());
    h[40] = 34;
    h[48..56].copy_from_slice(&1_048_542u64.to_le_bytes());
    h[72] = 2;
    h[80] = 128;
    h[84] = 128;
    let mut start = 128u64;
    for (i, &(label, sectors)) in partitions.iter().enumerate() {
        // Both fixtures start with two small uboot partitions covered by prefix.img.
        if i == 2 {
            start = 8192;
        }
        let n = 1024 + i * 128;
        prefix[n] = 1;
        prefix[n + 16] = (i + 1) as u8;
        prefix[n + 32..n + 40].copy_from_slice(&start.to_le_bytes());
        prefix[n + 40..n + 48].copy_from_slice(&(start + sectors - 1).to_le_bytes());
        for (j, byte) in label.bytes().enumerate() {
            prefix[n + 56 + 2 * j] = byte;
        }
        let mut data = vec![0u8; 16 * 1024];
        match label {
            "boot_a" | "boot_b" => {
                data[..8].copy_from_slice(b"ANDROID!");
                data[8..12].copy_from_slice(&4096u32.to_le_bytes());
                if label == "boot_a" {
                    data[36..40].copy_from_slice(&4096u32.to_le_bytes());
                } else {
                    data[20..24].copy_from_slice(&1580u32.to_le_bytes());
                    data[40] = 3;
                }
                data[4096..4112].copy_from_slice(b"Synthetic kernel");
            }
            "vbmeta_a" | "vbmeta_b" => {
                data[..4].copy_from_slice(b"AVB0");
                data[7] = 1;
                data[27] = 64;
            }
            "super" => {
                for index in [4096, 8192] {
                    data[index..index + 4].copy_from_slice(&0x616c4467u32.to_le_bytes());
                }
            }
            "misc" => {}
            _ => data[..label.len()].copy_from_slice(label.as_bytes()),
        }
        let mut file = fs::File::create_new(dir.join(format!("{label}.img"))).unwrap();
        file.write_all(&data).unwrap();
        file.set_len(sectors * 512).unwrap();
        if i < 2 {
            let begin = start as usize * 512;
            prefix[begin..begin + data.len()].copy_from_slice(&data);
        }
        start += sectors;
    }
    seal(&mut prefix);
    fs::write(dir.join("prefix.img"), &prefix).unwrap();
    fs::write(dir.join(".DS_Store"), b"ignored").unwrap();
}

pub struct Sample(pub PathBuf);
impl Drop for Sample {
    fn drop(&mut self) {
        fs::remove_dir_all(&self.0).unwrap();
    }
}

impl Sample {
    pub fn create() -> Self {
        static COUNTER: AtomicUsize = AtomicUsize::new(0);
        let seq = COUNTER.fetch_add(1, Ordering::Relaxed);
        let stamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let root = std::env::temp_dir().join(format!(
            "momo-synthetic-{}-{stamp}-{seq}",
            std::process::id()
        ));
        fs::create_dir(&root).unwrap();
        Self(root)
    }
}
