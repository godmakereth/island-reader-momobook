use crate::{check, le32, Result};
use std::collections::BTreeMap;
use std::ops::Range;

pub const SECTOR: u64 = 512;
pub const MIN_PREFIX: usize = 4 * 1024 * 1024;
pub type Layout = BTreeMap<String, Range<u64>>;

fn le64(data: &[u8], offset: usize) -> u64 {
    u64::from_le_bytes(data[offset..offset + 8].try_into().unwrap())
}

// UEFI GPT uses the reflected IEEE CRC-32 polynomial.
fn crc32(bytes: &[u8]) -> u32 {
    let mut crc = u32::MAX;
    for byte in bytes {
        crc ^= u32::from(*byte);
        for _ in 0..8 {
            crc = (crc >> 1) ^ if crc & 1 == 1 { 0xedb8_8320 } else { 0 };
        }
    }
    !crc
}

pub fn parse(prefix: &[u8]) -> Result<Layout> {
    check(prefix.len() >= MIN_PREFIX, "prefix.img 少於 4 MiB")?;
    let sector = &prefix[512..1024];
    check(&sector[..8] == b"EFI PART", "LBA 1 找不到 GPT")?;
    let size = le32(sector, 12) as usize;
    check(
        le32(sector, 8) == 0x0001_0000 && (92..=512).contains(&size),
        "GPT 版本或表頭長度異常",
    )?;
    let mut header = sector[..size].to_vec();
    header[16..20].fill(0);
    check(crc32(&header) == le32(sector, 16), "GPT 表頭 CRC32 錯誤")?;
    let first = le64(sector, 40);
    let last = le64(sector, 48);
    let backup = le64(sector, 32);
    check(
        le64(sector, 24) == 1 && first <= last && last < backup && backup < u64::MAX / SECTOR,
        "GPT 磁區範圍異常",
    )?;

    let start = le64(sector, 72);
    let count = u64::from(le32(sector, 80));
    let width = u64::from(le32(sector, 84));
    check(
        start >= 2 && start < first && count > 0 && width >= 128 && width.is_power_of_two(),
        "GPT 分區表格式錯誤",
    )?;
    let offset = start * SECTOR;
    let length = count * width;
    check(
        length <= first * SECTOR - offset && offset + length <= prefix.len() as u64,
        "GPT 分區表超出前 4 MiB 或侵入資料區",
    )?;
    let table = &prefix[offset as usize..(offset + length) as usize];
    check(crc32(table) == le32(sector, 88), "GPT 分區表 CRC32 錯誤")?;

    let mut layout = Layout::new();
    for entry in table.chunks_exact(width as usize) {
        if entry[..16].iter().all(|&x| x == 0) {
            continue;
        }
        let begin = le64(entry, 32);
        let end = le64(entry, 40);
        check(
            first <= begin && begin <= end && end <= last,
            "GPT 分區越界",
        )?;
        let units = entry[56..128]
            .as_chunks::<2>()
            .0
            .iter()
            .map(|&b| u16::from_le_bytes(b))
            .take_while(|&x| x != 0)
            .collect::<Vec<_>>();
        let label = String::from_utf16(&units).map_err(|_| "GPT 分區名稱解碼失敗")?;
        check(!label.is_empty() && label != "prefix", "GPT 分區名稱異常")?;
        let range = begin * SECTOR..(end + 1) * SECTOR;
        check(layout.insert(label, range).is_none(), "GPT 出現重名分區")?;
    }
    let mut ranges = layout.values().collect::<Vec<_>>();
    ranges.sort_unstable_by_key(|r| r.start);
    check(
        ranges.windows(2).all(|r| r[0].end <= r[1].start),
        "GPT 分區互相重疊",
    )?;
    Ok(layout)
}

#[cfg(test)]
mod tests {
    #[test]
    fn crc_reference() {
        assert_eq!(super::crc32(b"123456789"), 0xcbf4_3926);
    }
}
