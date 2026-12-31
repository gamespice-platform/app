<p align="right"><a href="../README.md">← Back to README</a></p>

## Editing a game's settings files

Many games and their mods keep settings in text files that are written the first time the game runs. The config editor lets you change them without leaving the app. It opens from a sandbox page: the **Game settings** panel, described there as the files this game's mods read, with an **Edit** button. The panel only appears for games whose definition says where their settings files are.

![The config editor open on a mod's settings file](screenshots/config-editor.webp)

### Finding a file

The files are listed on the left, grouped by where they live, with their sizes. **Search files** narrows the list. If the list is empty, start the game once and come back: most games write their settings files on the first run.

### Editing and saving

Pick a file, change the text, and press **Save** (or Ctrl+S, Cmd+S on macOS). The file is marked **Unsaved** until you do, **Revert** throws your changes away, and switching to another file with unsaved changes asks first. The game reads the file when it starts, so restart it to see a change.

### What protects your files

Every save first keeps a copy of the previous contents in the app's backup folder, under `config/`, with a timestamp in front of the name. The new contents are written to a temporary file and then renamed into place, and the save is recorded in the activity log.

Only the files the game's definition lists can be opened. A file over the game's size limit is listed but not editable, and a file that is not UTF-8 text is refused. A sandbox cannot be saved into while it is being deployed or purged.

The editor is on by default. Turn it off with **Edit game settings in the app** under Settings, App.

Developers: the design and the reasoning behind the limits are in [config-editor.md](config-editor.md).
