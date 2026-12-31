<p align="right"><a href="../README.md">← Back to README</a></p>

## Creating and editing a sandbox

A sandbox is a named set of mods for one game, with its own load order. In the **Library**, on the **On this device** tab, the **Sandbox** button on a game creates one and **Edit** on a sandbox changes it.

![The sandbox editor dialog](screenshots/sandbox-editor.webp)

### The fields

| Field | What it does |
| --- | --- |
| Name | Required, up to 64 characters. |
| Description | Optional, up to 500 characters. |
| Preset | Offered when creating a sandbox, for games that declare presets. |
| For | **Client** is a copy of the game you play, **Server** a dedicated server you host, **Both** accepts mods for either side. |
| How mods reach the game | Copy into the game folder, hard links, symbolic links, or a virtual filesystem (experimental). Only the methods the game supports are listed, and one that cannot be used on this machine says why. |
| Game folder | Where this sandbox's game is installed. Leave it unset to use the folder configured for the game. |
| Keep this on my account | The name, mods and load order follow you to your other machines. |
| Keep its mods up to date | Stages the newest release each subscription offers. |

For a game with kernel anti-cheat the dialog warns that anything but copying can be seen as tampering, and getting that wrong can cost you your account.

### Deleting a sandbox

Deleting first removes the files the sandbox deployed into the game folder. You can choose to leave them instead, but then nothing can undeploy them later.

Developers: the engine behind sandboxes is described in [sandboxes.md](sandboxes.md).
