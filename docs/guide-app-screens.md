<p align="right"><a href="../README.md">← Back to README</a></p>

## Downloads, friends, RCON and settings

### Downloads

**Library**, then **Downloads**. Mod installs and sandbox files queue here. The header shows how many are in the queue, the current speed, how much is left and how many have finished, and sets a speed limit for everything. Each row can be paused, resumed, retried or cancelled, and opening its details gives it a speed limit of its own or moves it to the front of the queue.

![The download queue](screenshots/downloads.webp)

Developers: resume, checksums and bandwidth limits are described in [downloads.md](downloads.md).

### Friends

**Friends** in the sidebar, once signed in. It lists who is online, what they are playing, friend requests, party invites and the party you are in. A friend who is on a server has a button that opens it. To add someone, open their profile and press **Add friend**.

![The Friends page](screenshots/friends.webp)

### RCON

RCON runs commands on a server you administer. Press **Add a server** and give it the server's RCON address, protocol (Source RCON or Frostbite) and password. The password is encrypted on this device and never sent to GameSpice. The console has buttons for common commands, and the up and down arrows walk your history. **Clear the log** removes the history for that server.

![The RCON console with three saved servers](screenshots/rcon.webp)

Developers: the two protocols and how passwords are kept are described in [rcon.md](rcon.md).

### Settings

**Settings** has five pages: **App** (theme, text size, server latency, download limits, updates), **Account**, **Downloads**, **Plugins** and **Logging**.

![The app settings page](screenshots/settings.webp)

Developers: see [settings-and-logging.md](settings-and-logging.md).
