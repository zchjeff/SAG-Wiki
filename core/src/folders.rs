//! Creating folders inside an indexed root.
//!
//! Kept in its own module so the store only carries a one-line delegate.

use anyhow::{bail, Result};
use std::fs;
use std::path::{Path, PathBuf};

use crate::store::Store;

/// Creates `name` inside `parent` and returns the new folder's path.
pub(crate) fn create(store: &Store, parent: &Path, name: &str) -> Result<PathBuf> {
    let parent = store.authorize(parent)?;
    anyhow::ensure!(parent.is_dir(), "请选择文件夹");
    let name = name.trim();
    let stem = name.split('.').next().unwrap_or("").to_ascii_uppercase();
    let reserved = matches!(stem.as_str(), "CON" | "PRN" | "AUX" | "NUL")
        || (stem.len() == 4
            && (stem.starts_with("COM") || stem.starts_with("LPT"))
            && stem.ends_with(['1', '2', '3', '4', '5', '6', '7', '8', '9']));
    if name.is_empty()
        || name.starts_with('.')
        || reserved
        || name.contains(['/', '\\', ':', '\0', '?', '*', '<', '>', '|', '"'])
        || name.chars().any(char::is_control)
        || name.trim_end_matches([' ', '.']) != name
        || name.len() > 255
    {
        bail!("文件或文件夹名称无效")
    }
    let target = parent.join(name);
    match fs::create_dir(&target) {
        Ok(()) => {}
        Err(error) if error.kind() == std::io::ErrorKind::AlreadyExists => {
            if target.is_dir() {
                bail!("文件夹已存在")
            } else {
                bail!("同名文件已存在")
            }
        }
        Err(error) => return Err(error.into()),
    }
    Ok(target)
}

/// The `create_folder` operation: returns the created path as text.
pub(crate) fn create_text(store: &Store, parent: &str, name: &str) -> Result<String> {
    let path = create(store, Path::new(parent), name)?;
    crate::store::path_text(&path)
}
