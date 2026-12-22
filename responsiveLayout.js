// SPDX-License-Identifier: GPL-3.0-or-later
// GNOME 51 has a native configurable QuickSettingsLayout. Preserve its
// existing spans and only widen the grid when the measured menu would not fit.
export class ResponsiveLayout {
    constructor(tile, main) {
        this.tile = tile;
        this.main = main;
        this.panel = main.panel.statusArea.quickSettings;
        this.menu = this.panel.menu;
        this.grid = this.menu._grid;
        this.layout = this.grid?.layout_manager;
        this.originalColumns = this.layout?.nColumns ?? 2;
        this.spans = new Map();
        this.connections = [];
        if (!this.layout || !this.menu._overlay)
            return;

        this._connect(this.menu, 'open-state-changed', (_menu, open) => {
            if (open)
                this.fit(false);
        });
        this._connect(tile.menu, 'open-state-changed', (_menu, open) => {
            if (open)
                this.fit(true);
        });
        this._connect(tile.menu, 'menu-closed', () => {
            if (this.menu.isOpen)
                this.fit(false);
        });
        this._connect(this.main.layoutManager, 'monitors-changed', () => {
            if (this.menu.isOpen) {
                // Closing safely finishes GNOME's in-flight menu animations.
                // The next open measures the new monitor and scale.
                this.menu.close({animate: false});
            }
            this.restore();
        });
    }

    _connect(object, signal, callback) {
        this.connections.push([object, object.connect(signal, callback)]);
    }

    _setColumns(count) {
        const children = this.grid.get_children();
        for (const child of this.spans.keys()) {
            if (!children.includes(child))
                this.spans.delete(child);
        }
        // First child is the native overlay placeholder, not a control.
        for (const child of children.slice(1)) {
            const meta = this.layout.get_child_meta(this.grid, child);
            if (!this.spans.has(child))
                this.spans.set(child, meta.columnSpan);
            const original = this.spans.get(child);
            const span = original === this.originalColumns ? count : original;
            if (meta.columnSpan !== span)
                meta.columnSpan = span;
        }
        this.layout.nColumns = count;
        this.layout.layout_changed();
    }

    restore() {
        if (!this.layout)
            return;
        const children = this.grid.get_children();
        for (const [child, span] of this.spans) {
            if (children.includes(child))
                this.layout.get_child_meta(this.grid, child).columnSpan = span;
        }
        this.spans.clear();
        this.layout.nColumns = this.originalColumns;
        this.layout.layout_changed();
        this.tile.setCompact(false);
    }

    fit(expanded) {
        try {
            this._fit(expanded);
        } catch (error) {
            console.error('G-Helper adaptive layout:', error);
            this.restore();
        }
    }

    _fit(expanded) {
        const index = this.main.layoutManager.findIndexForActor(this.panel);
        const area = this.main.layoutManager.getWorkAreaForMonitor(index);
        if (!area?.height || !area?.width)
            return;

        // Work area uses logical pixels, so this also handles fractional scaling.
        const budgetHeight = Math.max(100, area.height - 56);
        const budgetWidth = Math.max(100, area.width - 56);
        let best = null;
        let selected = null;

        for (let count = this.originalColumns; count <= Math.max(4, this.originalColumns); count++) {
            this._setColumns(count);
            const [, gridWidth] = this.grid.get_preferred_width(-1);
            const [, gridHeight] = this.grid.get_preferred_height(-1);
            const placeholder = this.grid.get_first_child();
            const [, overlayHeight] = placeholder.get_preferred_height(-1);
            const [, boxHeight] = this.menu.box.get_preferred_height(-1);
            const [, boxWidth] = this.menu.box.get_preferred_width(-1);
            const chromeH = Math.max(0, boxHeight - gridHeight);
            const chromeW = Math.max(0, boxWidth - gridWidth);
            if (gridWidth + chromeW > budgetWidth && count > this.originalColumns)
                continue;

            const baseHeight = Math.max(0, gridHeight - overlayHeight) + chromeH;
            const variants = expanded ? [false, true] : [false];
            for (const compact of variants) {
                this.tile.setCompact(compact);
                const size = expanded ? this.tile.getMenuSize() : {width: 0, height: 0};
                // The submenu is an overlay spanning the whole native grid.
                if (compact && size.width > gridWidth)
                    continue;
                const overflow = Math.max(0, baseHeight + size.height - budgetHeight);
                const candidate = {count, compact, baseHeight, overflow};
                if (!best || overflow < best.overflow)
                    best = candidate;
                if (overflow === 0) {
                    selected = candidate;
                    break;
                }
            }
            if (selected)
                break;
        }

        selected ??= best;
        if (!selected) {
            this.restore();
            return;
        }
        this._setColumns(selected.count);
        this.tile.setCompact(selected.compact);
        if (expanded && selected.overflow > 0)
            this.tile.constrainMenu(Math.max(100, budgetHeight - selected.baseHeight));
    }

    destroy() {
        for (const [object, id] of this.connections)
            object.disconnect(id);
        this.connections.length = 0;
        this.restore();
    }
}
