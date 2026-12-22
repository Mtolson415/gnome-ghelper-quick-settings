# Architecture

```
GNOME Quick Settings
  ├── GHelperTile (extension.js)
  │   ├── Kernel sysfs (read-only state)
  │   └── GIO subprocess (fixed argv)
  │                 └── Existing G-Helper Linux CLI
  └── ResponsiveLayout (responsiveLayout.js)
      ├── Monitor work area in logical pixels
      ├── Native grid dimensions and full-width spans
      └── Vertical, grouped-column or scrolling control layout
```

## Lifecycle

The Shell enables the extension after the user session starts. The extension creates one system indicator containing a native QuickMenuToggle. G-Helper's own installation manages its tray autostart; the extension does not start another persistent process.

The adaptive layout measures the available monitor work area whenever the Quick Settings panel or G-Helper submenu opens. It tries the original grid width first, then up to four columns. Full-width controls retain their original semantics. If the G-Helper controls cannot fit in the remaining vertical space, they are placed in a scroll view.

Monitor changes close the current menu and restore the original grid before remeasurement at the next opening. Disable disconnects extension signals, restores original column spans and destroys the tile.

The scroll fallback applies to G-Helper's controls, not every built-in GNOME menu. Extremely small displays may still expose limitations in the surrounding native Shell menu.

## Hardware and command boundary

The tile finds a compatible charging threshold under the kernel's power-supply class and reads the existing platform profile. It hides corresponding groups if their state files are absent. G-Helper Linux remains the authoritative backend for every requested change. UI state is refreshed from hardware when possible; asynchronous backend handling can cause a short delay.

The executable is resolved from the normal user installation in ~/.local/bin or PATH. The command is passed as an argv array, never as a shell string. The extension does not bundle G-Helper or elevate privileges.

## Compatibility

GNOME Shell private Quick Settings APIs can change between releases. The extension only declares GNOME 51. Porting requires inspecting the target Shell implementation and running live tests.
