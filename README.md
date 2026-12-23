<p align="center"><img src="docs/mark.svg" width="72" alt=""></p>
<h1 align="center">G-Helper Quick Settings for GNOME</h1>
<p align="center">Performance modes, charging limits and display controls in GNOME Quick Settings.</p>
<p align="center"><strong>GNOME 51</strong> &nbsp; · &nbsp; v0.1.0 &nbsp; · &nbsp; <a href="https://mtolson415.github.io/gnome-ghelper-quick-settings/">Interactive gallery</a> &nbsp; · &nbsp; <a href="#installation">Installation</a> &nbsp; · &nbsp; <a href="https://github.com/Mtolson415/gnome-ghelper-quick-settings/issues">Report an issue</a></p>

Native ASUS laptop controls in the GNOME Shell system menu, powered by [G-Helper Linux](https://github.com/Bansaidnes/GHelper-Linux).

**Early preview · GNOME Shell 51 · GPL-3.0-or-later**

This independent extension connects GNOME Quick Settings to the existing G-Helper Linux command-line interface. It does not replace G-Helper, implement its hardware backend, or add a privileged daemon.

## Screenshots

GNOME Shell 51.2 running the extension in a test session. Open the arrow on the G-Helper tile to see performance modes, charge limits and display controls. Available controls depend on your hardware.

| Quick Settings | G-Helper controls |
| --- | --- |
| ![G-Helper tile in Quick Settings](docs/quick.png) | ![Expanded G-Helper controls](docs/controls.png) |

## Features

- Click the Quick Settings tile to open the full G-Helper application.
- Select Silent, Balanced or Turbo performance modes where the platform profile is available.
- Set 60%, 80% or 100% battery charging limits where the kernel exposes a supported threshold.
- Toggle display refresh rate, automatic refresh-rate mode and the hardware overlay.
- Automatically increase the Quick Settings grid from two to three or four columns when necessary and space permits.
- Reflow the G-Helper submenu into side-by-side groups, or scroll the controls on narrow displays.
- Restore the original Quick Settings grid when the extension is disabled.
- Start automatically with GNOME after enabling the extension once; G-Helper itself uses its own autostart mechanism.

## Requirements and compatibility

| Component | Requirement |
|---|---|
| Desktop | GNOME Shell 51 (51.2 was the development environment) |
| Backend | G-Helper Linux 0.6.0 or a compatible version exposing the same CLI |
| Hardware | ASUS laptop with supported Linux hardware interfaces |
| Build tools | Node.js 22+, Bash, zip and unzip |

The extension was developed on an ASUS ROG Flow Z13 (GZ302EA). The JavaScript syntax, layout simulations and extension archive have been validated. The menu has been rendered in a GNOME 51.2 test session. Device operations and other laptop models still need community testing. Do not treat unsupported devices or older GNOME versions as confirmed compatible.

## Installation

1. Install G-Helper Linux by following the [upstream installation instructions](https://github.com/Bansaidnes/GHelper-Linux).
2. Verify that its CLI is available and check your GNOME version.

   ```sh
   ghelper-linux --version
   gnome-shell --version
   ```

3. Clone and package this extension.

   ```sh
   git clone https://github.com/Mtolson415/gnome-ghelper-quick-settings.git
   cd gnome-ghelper-quick-settings
   npm run check
   npm run build
   gnome-extensions install dist/ghelper-quick-settings@mtolson415.shell-extension.zip
   ```

4. Log out and log back in, then enable it.

   ```sh
   gnome-extensions enable ghelper-quick-settings@mtolson415
   ```

5. Open the top-right GNOME Quick Settings menu. Click **G-Helper** to launch the app, or use the arrow for its controls.

No administrator privileges are required to install or enable this extension. Hardware operations remain subject to the upstream application's authorization and device support.

### Migrating from the original local prototype

If you installed the original `ghelper-quick-settings@catalyst.local` prototype, disable it before enabling this project to avoid two tiles and conflicting layout changes.

```sh
gnome-extensions disable ghelper-quick-settings@catalyst.local
```

### Updates and removal

Rebuild after pulling changes, then install with `--force` and log out and back in.

```sh
git pull --ff-only
npm run check
npm run build
gnome-extensions install --force dist/ghelper-quick-settings@mtolson415.shell-extension.zip
```

To remove the extension (this does not uninstall G-Helper Linux):

```sh
gnome-extensions disable ghelper-quick-settings@mtolson415
gnome-extensions uninstall ghelper-quick-settings@mtolson415
```

## Design and security

The extension invokes the existing `ghelper-linux` executable with fixed argument arrays via GIO. It never uses shell command interpolation, requests root, or writes hardware sysfs files directly. It reads kernel profile and battery information for the UI. There is no telemetry, networking, or additional background service in the extension.

The responsive layout uses GNOME 51's internal Quick Settings grid. As these interfaces are not stable across GNOME releases, compatibility is intentionally limited to version 51. See [architecture](docs/architecture.md) and [manual QA](docs/testing.md).

## Development

```sh
npm run check    # Syntax checks and layout unit tests
npm run build    # Build and verify the GNOME extension ZIP
```

No npm dependencies are required. GitHub Actions validates and packages the extension on pushes and pull requests.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## Credits and license

Created as an independent community integration. Thanks to [Bansaidnes and the G-Helper Linux contributors](https://github.com/Bansaidnes/GHelper-Linux), [G-Helper](https://github.com/seerge/g-helper) and the GNOME community. Not affiliated with or endorsed by ASUS, GNOME or upstream G-Helper projects.

This extension is licensed under [GPL-3.0-or-later](LICENSE). The upstream projects retain their respective licenses.

---

[Michael Tolson](https://github.com/Mtolson415) · [Portfolio](https://miketolson.com/)
