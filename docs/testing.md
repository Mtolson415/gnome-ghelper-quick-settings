# Testing

## Automated validation

Run `npm run check` and `npm run build`. The tests use fake actors and monitor work areas to verify tall, short-wide, short-narrow and very short displays, restoring column spans, disconnecting signals, and remeasurement after resizing. They do not instantiate GNOME Shell or exercise hardware.

## Manual test checklist

Run on a GNOME 51 session with G-Helper Linux installed. Have a second login session or terminal available to disable the extension if needed.

- [ ] Install and enable; verify only one tile appears.
- [ ] Click the tile to open G-Helper.
- [ ] Open the tile's arrow menu; use keyboard and mouse to navigate.
- [ ] Switch supported profiles and verify the change with G-Helper.
- [ ] Change charge limits and verify the effective threshold.
- [ ] Try refresh-rate and overlay actions on supported devices.
- [ ] Increase display scaling until the dropdown needs additional columns.
- [ ] Rotate or resize the display and reopen the menu.
- [ ] On a short, narrow display, scroll the G-Helper controls to the last action.
- [ ] Disable and verify the original Quick Settings layout is restored.
- [ ] Re-enable, log out and back in; confirm the tile starts with GNOME.
- [ ] Test missing executable, unsupported hardware and backend errors.

Collect relevant Shell logs using `journalctl --user -b -o cat`. Remove personal paths, private data and unrelated log entries before attaching them to a public issue.
