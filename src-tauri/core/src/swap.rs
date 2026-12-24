//! Replacing a folder with a prepared one, without a moment where a failure
//! leaves neither.

use std::ffi::OsString;
use std::path::{Path, PathBuf};

use crate::error::AppResult;

fn aside(dest: &Path) -> PathBuf {
    let mut name = dest.file_name().map(OsString::from).unwrap_or_default();
    name.push(".old");
    dest.with_file_name(name)
}

/// Put back the folder a crash in the middle of [`replace_dir`] left aside.
///
/// Only when `dest` is missing: then `<dest>.old` is the only copy. Returns
/// whether it was restored.
pub fn recover(dest: &Path) -> std::io::Result<bool> {
    let old = aside(dest);

    if std::fs::symlink_metadata(dest).is_ok() || !old.is_dir() {
        return Ok(false);
    }

    std::fs::rename(&old, dest)?;

    Ok(true)
}

/// Put `staged` where `dest` is.
///
/// The old folder is renamed aside rather than deleted first: a delete that
/// stops half way (a file open on Windows, a full disk) would leave a broken
/// folder and no way back. If the new folder cannot be moved in, the old one
/// returns to its place. Both paths must be on one volume, so `staged` belongs
/// beside `dest`.
pub fn replace_dir(staged: &Path, dest: &Path) -> AppResult<()> {
    recover(dest)?;

    if std::fs::symlink_metadata(dest).is_err() {
        std::fs::rename(staged, dest)?;

        return Ok(());
    }

    let old = aside(dest);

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

    /// A crash between the two renames leaves only `<name>.old`.
    #[test]
    fn a_swap_cut_short_is_recovered() {
        let tmp = tempfile::tempdir().expect("tmp");
        let (dest, old) = (tmp.path().join("1.0"), tmp.path().join("1.0.old"));
        std::fs::create_dir(&old).expect("mkdir");
        std::fs::write(old.join("a"), "old").expect("write");

        assert!(recover(&dest).expect("recover"));
        assert_eq!(
            std::fs::read_to_string(dest.join("a")).expect("read"),
            "old"
        );
        assert!(!recover(&dest).expect("again"));

        // And the next swap does the same before it starts, so a swap that
        // then fails still leaves the old files in place.
        std::fs::rename(&dest, &old).expect("cut");

        assert!(replace_dir(&tmp.path().join("missing"), &dest).is_err());
        assert!(dest.join("a").is_file());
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
