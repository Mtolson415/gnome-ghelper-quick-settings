// SPDX-License-Identifier: GPL-3.0-or-later
import Clutter from 'gi://Clutter';
import St from 'gi://St';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as QuickSettings from 'resource:///org/gnome/shell/ui/quickSettings.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {ResponsiveLayout} from './responsiveLayout.js';

const ICON = 'computer-symbolic';
const PROFILE = '/sys/firmware/acpi/platform_profile';
const POWER_SUPPLY = '/sys/class/power_supply';
const PROFILE_NAMES = {quiet: 'Silent', low: 'Silent', balanced: 'Balanced', performance: 'Turbo'};

function readText(path) {
    try {
        const [ok, bytes] = GLib.file_get_contents(path);
        return ok ? new TextDecoder().decode(bytes).trim() : '';
    } catch {
        return '';
    }
}

function findChargeLimit() {
    try {
        const directory = Gio.File.new_for_path(POWER_SUPPLY);
        const entries = directory.enumerate_children(
            'standard::name', Gio.FileQueryInfoFlags.NONE, null);
        try {
            let entry;
            while ((entry = entries.next_file(null))) {
                const path = GLib.build_filenamev([POWER_SUPPLY, entry.get_name()]);
                const threshold = GLib.build_filenamev([path, 'charge_control_end_threshold']);
                if (readText(GLib.build_filenamev([path, 'type'])) === 'Battery' && readText(threshold))
                    return threshold;
            }
        } finally {
            entries.close(null);
        }
    } catch {
        // Other systems may not expose a readable battery threshold.
    }
    return null;
}

function executable() {
    const local = GLib.build_filenamev([GLib.get_home_dir(), '.local', 'bin', 'ghelper-linux']);
    return GLib.file_test(local, GLib.FileTest.IS_EXECUTABLE)
        ? local : GLib.find_program_in_path('ghelper-linux');
}

const GHelperTile = GObject.registerClass(
class GHelperTile extends QuickSettings.QuickMenuToggle {
    _init() {
        super._init({title: 'G-Helper', iconName: ICON, toggleMode: false});
        this._disposed = false;
        this._busy = false;
        this._profiles = [];
        this._chargeItems = [];
        this._chargePath = findChargeLimit();
        this.menu.setHeader(ICON, 'G-Helper Linux', 'ASUS laptop controls');
        this.connect('clicked', () => this._openApp());
        this.menu.addAction('Open G-Helper', () => this._openApp());

        // Keep menu actions in real PopupMenuSections so GNOME retains its
        // keyboard navigation, focus, menu closing and accessibility behavior.
        this._controls = new PopupMenu.PopupMenuSection();
        this._controls.box.style = 'spacing: 8px;';
        this._scroll = new St.ScrollView({
            hscrollbar_policy: St.PolicyType.NEVER,
            vscrollbar_policy: St.PolicyType.NEVER,
            x_expand: true,
            child: this._controls.box,
        });
        this._controls.actor = this._scroll;
        this._scroll._delegate = this._controls;
        this.menu.addMenuItem(this._controls);

        if (readText(PROFILE)) {
            const section = this._addGroup('Performance mode');
            for (const [label, mode] of [['Silent', 'silent'], ['Balanced', 'balanced'], ['Turbo', 'turbo']]) {
                const item = section.addAction(label, () => this._run(['--mode', mode]));
                this._profiles.push([item, label]);
            }
        }

        if (this._chargePath) {
            const section = this._addGroup('Battery charge limit');
            for (const amount of [60, 80, 100]) {
                const item = section.addAction(amount + '%', () => this._run(['--charge', String(amount)]));
                this._chargeItems.push([item, amount]);
            }
        }

        const display = this._addGroup('Display');
        display.addAction('Toggle refresh rate', () => this._run(['--refresh', 'toggle']));
        display.addAction('Automatic refresh rate', () => this._run(['--refresh', 'auto']));
        display.addAction('Toggle hardware overlay', () => this._run(['--overlay', 'toggle']));
        this.menu.connect('open-state-changed', (_menu, open) => {
            if (open)
                this._sync();
        });
        this.connect('destroy', () => { this._disposed = true; });
        this._sync();
    }

    _addGroup(title) {
        const section = new PopupMenu.PopupMenuSection();
        section.box.y_align = Clutter.ActorAlign.START;
        section.addMenuItem(new PopupMenu.PopupSeparatorMenuItem(title));
        this._controls.addMenuItem(section);
        return section;
    }

    setCompact(columns) {
        this._scroll.height = -1;
        this._scroll.vscrollbar_policy = St.PolicyType.NEVER;
        this._controls.box.orientation = columns
            ? Clutter.Orientation.HORIZONTAL : Clutter.Orientation.VERTICAL;
    }

    getMenuSize() {
        const [minWidth, width] = this.menu.box.get_preferred_width(-1);
        const [, height] = this.menu.box.get_preferred_height(-1);
        const [, contentHeight] = this._controls.box.get_preferred_height(-1);
        return {minWidth, width, height, contentHeight};
    }

    constrainMenu(maxHeight) {
        const size = this.getMenuSize();
        if (size.height <= maxHeight)
            return;
        // Preserve the header and launcher; only the actual controls scroll.
        const chrome = Math.max(0, size.height - size.contentHeight);
        this._scroll.vscrollbar_policy = St.PolicyType.AUTOMATIC;
        this._scroll.height = Math.max(64, Math.floor(maxHeight - chrome));
    }

    _sync() {
        const profile = PROFILE_NAMES[readText(PROFILE)] ?? '';
        const charge = this._chargePath ? readText(this._chargePath) : '';
        this.subtitle = profile || 'ASUS controls';
        for (const [item, label] of this._profiles)
            item.setOrnament(profile === label ? PopupMenu.Ornament.DOT : PopupMenu.Ornament.NONE);
        for (const [item, amount] of this._chargeItems)
            item.setOrnament(Number(charge) === amount ? PopupMenu.Ornament.DOT : PopupMenu.Ornament.NONE);
    }

    _openApp() {
        try {
            const program = executable();
            if (!program)
                throw new Error('G-Helper Linux is not installed.');
            Gio.Subprocess.new([program, '--show'], Gio.SubprocessFlags.NONE);
            Main.panel.statusArea.quickSettings.menu.close();
        } catch (error) {
            Main.notifyError('G-Helper', String(error.message ?? error));
        }
    }

    _run(args) {
        if (this._busy) {
            Main.notify('G-Helper', 'A previous command is still running.');
            return;
        }
        try {
            const program = executable();
            if (!program)
                throw new Error('G-Helper Linux is not installed.');
            const proc = Gio.Subprocess.new([program, ...args],
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE);
            this._busy = true;
            proc.communicate_utf8_async(null, null, (source, result) => {
                try {
                    const [, stdout, stderr] = source.communicate_utf8_finish(result);
                    if (!this._disposed && !source.get_successful())
                        Main.notifyError('G-Helper', (stderr || stdout || 'Command failed.').trim().slice(0, 300));
                } catch (error) {
                    if (!this._disposed)
                        Main.notifyError('G-Helper', String(error.message ?? error));
                } finally {
                    this._busy = false;
                    if (!this._disposed)
                        this._sync();
                }
            });
        } catch (error) {
            this._busy = false;
            Main.notifyError('G-Helper', String(error.message ?? error));
        }
    }
});

export default class GHelperExtension extends Extension {
    enable() {
        this._indicator = new QuickSettings.SystemIndicator();
        this._tile = new GHelperTile();
        this._indicator.quickSettingsItems.push(this._tile);
        Main.panel.statusArea.quickSettings.addExternalIndicator(this._indicator);
        this._responsive = new ResponsiveLayout(this._tile, Main);
    }

    disable() {
        if (!this._indicator)
            return;
        Main.panel.statusArea.quickSettings.menu.close({animate: false});
        this._responsive?.destroy();
        this._responsive = null;
        this._tile.menu.destroy();
        for (const item of this._indicator.quickSettingsItems)
            item.destroy();
        this._indicator.destroy();
        this._tile = null;
        this._indicator = null;
    }
}
