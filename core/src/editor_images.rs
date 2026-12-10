//! Images inserted into Markdown documents from the desktop editor.
//!
//! Kept in its own module so the store only carries a one-line delegate.

use anyhow::{bail, Context, Result};
use std::fs;
use std::io::Write;
use std::path::Path;

use crate::store::Store;

const MAX_IMAGE_BYTES: usize = 20 * 1024 * 1024;
/// Base64 is 4/3 of the decoded size; reject early instead of decoding a huge payload.
const MAX_BASE64_BYTES: usize = MAX_IMAGE_BYTES / 3 * 4 + 4;

/// Writes an image into the document's `assets/` folder.
///
/// The format is detected from the bytes, never from the client file name,
/// and the returned value is the path to insert into Markdown.
pub(crate) fn save(
    store: &Store,
    directory: &Path,
    name: Option<&str>,
    data: &[u8],
) -> Result<String> {
    if data.is_empty() {
        bail!("图片内容为空")
    }
    if data.len() > MAX_IMAGE_BYTES {
        bail!("图片超过 20 MiB")
    }
    let extension = extension(data).context("暂不支持此图片格式")?;
    let parent = store.authorize(directory)?;
    if !parent.is_dir() {
        bail!("图片必须保存在文件夹中")
    }
    let assets = parent.join("assets");
    match fs::symlink_metadata(&assets) {
        Ok(meta) if meta.file_type().is_symlink() => bail!("assets 不能是符号链接"),
        Ok(meta) if !meta.is_dir() => bail!("assets 不是文件夹"),
        Ok(_) => {}
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => fs::create_dir(&assets)?,
        Err(error) => return Err(error.into()),
    }
    let assets = store.authorize(&assets)?;
    let stem = stem(name);
    for index in 1..=1000 {
        let file = if index == 1 {
            format!("{stem}.{extension}")
        } else {
            format!("{stem}-{index}.{extension}")
        };
        let target = assets.join(&file);
        let mut output = match fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&target)
        {
            Ok(output) => output,
            Err(error) if error.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(error) => return Err(error.into()),
        };
        if let Err(error) = output.write_all(data).and_then(|_| output.sync_all()) {
            drop(output);
            let _ = fs::remove_file(&target);
            return Err(error.into());
        }
        return Ok(file);
    }
    bail!("同名图片过多，请修改图片文件名")
}

/// The `save_image` operation: decodes the base64 payload and stores it.
pub(crate) fn save_base64(
    store: &Store,
    directory: &str,
    name: Option<String>,
    data: &str,
) -> Result<String> {
    use base64::Engine;
    if data.len() > MAX_BASE64_BYTES {
        bail!("图片超过 20 MiB")
    }
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(data.as_bytes())
        .map_err(|_| anyhow::anyhow!("图片内容无效"))?;
    let file = save(store, Path::new(directory), name.as_deref(), &bytes)?;
    Ok(format!("assets/{file}"))
}

fn extension(data: &[u8]) -> Option<&'static str> {
    if data.starts_with(b"\x89PNG\r\n\x1a\n") {
        return Some("png");
    }
    if data.starts_with(b"\xff\xd8\xff") {
        return Some("jpg");
    }
    if data.starts_with(b"GIF87a") || data.starts_with(b"GIF89a") {
        return Some("gif");
    }
    if data.len() >= 12 && &data[..4] == b"RIFF" && &data[8..12] == b"WEBP" {
        return Some("webp");
    }
    let head = String::from_utf8_lossy(&data[..data.len().min(1024)]);
    let text = head.trim_start_matches('\u{feff}').trim_start();
    (text.starts_with("<svg") || (text.starts_with("<?xml") && text.contains("<svg"))).then_some("svg")
}

fn stem(name: Option<&str>) -> String {
    let raw = name
        .and_then(|value| Path::new(value).file_stem())
        .and_then(|value| value.to_str())
        .unwrap_or("");
    let mut stem = String::new();
    for ch in raw.chars() {
        if ch.is_control() || matches!(ch, '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|') {
            continue;
        }
        stem.push(if ch.is_whitespace() { '-' } else { ch });
    }
    let mut stem: String = stem.trim_matches(['.', '-', ' ']).chars().take(60).collect();
    while stem.ends_with(['.', '-', ' ']) {
        stem.pop();
    }
    let reserved = {
        let upper = stem.split('.').next().unwrap_or("").to_ascii_uppercase();
        matches!(upper.as_str(), "CON" | "PRN" | "AUX" | "NUL")
            || (upper.len() == 4
                && (upper.starts_with("COM") || upper.starts_with("LPT"))
                && upper.ends_with(['1', '2', '3', '4', '5', '6', '7', '8', '9']))
    };
    if stem.is_empty()
        || reserved
        || matches!(
            stem.to_ascii_lowercase().as_str(),
            "image" | "img" | "blob" | "screenshot" | "未命名" | "图片" | "截图"
        )
    {
        return format!("image-{}", chrono::Local::now().format("%Y%m%d-%H%M%S"));
    }
    stem
}
