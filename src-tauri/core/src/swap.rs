//! Replacing a folder with a prepared one, without a moment where a failure
//! leaves neither.

use std::ffi::OsString;
use std::path::Path;

use crate::error::AppResult;

/// Put `staged` where `dest` is.
///
/// The old folder is renamed aside rather than deleted first: a delete that
/// stops half way (a file open on Windows, a full disk) would leave a broken
/// folder and no way back. If the new folder cannot be moved in, the old one
/// returns to its place. Both paths must be on one volume, so `staged` belongs
/// beside `dest`.
pub fn replace_dir(staged: &Path, dest: &Path) -> AppResult<()> {
    if std::fs::symlink_metadata(dest).is_err() {
        std::fs::rename(staged, dest)?;

        return Ok(());
    }

    let mut name = dest.file_name().map(OsString::from).unwrap_or_default();
    name.push(".old");
    let old = dest.with_file_name(name);

    // Left by an earlier swap that could not delete it. `dest` exists, so this
    // is never the only copy.
    if old.exists() {
        std::fs::remove_dir_all(&old)?;
    }

    std::fs::rename(dest, &old)?;

    if let Err(e) = std::fs::rename(staged, dest) {
        if let Err(back) = std::fs::rename(&old, dest) {
            tracing::error!(
                "could not put {} back, it is at {}: {back}",
                dest.display(),
                old.display()
            );
        }

        return Err(e.into());
    }

    if let Err(e) = std::fs::remove_dir_all(&old) {
        tracing::warn!("could not remove the replaced {}: {e}", old.display());
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_new_folder_replaces_the_old_one() {
        let tmp = tempfile::tempdir().expect("tmp");
        let (staged, dest) = (tmp.path().join("1.0.part"), tmp.path().join("1.0"));

        for (dir, text) in [(&staged, "new"), (&dest, "old")] {
            std::fs::create_dir(dir).expect("mkdir");
            std::fs::write(dir.join("a"), text).expect("write");
        }

        replace_dir(&staged, &dest).expect("swap");

        assert_eq!(
            std::fs::read_to_string(dest.join("a")).expect("read"),
            "new"
        );
        assert_eq!(std::fs::read_dir(tmp.path()).expect("list").count(), 1);
    }

    #[test]
    fn a_failed_swap_leaves_the_old_folder_in_place() {
        let tmp = tempfile::tempdir().expect("tmp");
        let dest = tmp.path().join("1.0");
        std::fs::create_dir(&dest).expect("mkdir");
        std::fs::write(dest.join("a"), "old").expect("write");

        assert!(replace_dir(&tmp.path().join("missing"), &dest).is_err());
        assert_eq!(
            std::fs::read_to_string(dest.join("a")).expect("read"),
            "old"
        );
    }
}
