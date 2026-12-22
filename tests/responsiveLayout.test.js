// SPDX-License-Identifier: GPL-3.0-or-later
import test from 'node:test';
import assert from 'node:assert/strict';
import {ResponsiveLayout} from '../responsiveLayout.js';

function fixture(area) {
    const state = {compact: false, constrained: 0};
    const children = [
        {get_preferred_height: () => [0, 0]},
        ...Array.from({length: 4}, (_, i) => ({meta: {columnSpan: i === 0 ? 2 : 1}})),
    ];
    const layout = {
        nColumns: 2,
        get_child_meta: (_, child) => child.meta,
        layout_changed() {},
    };
    const grid = {
        layout_manager: layout,
        get_children: () => children,
        get_first_child: () => children[0],
        get_preferred_width: () => [0, layout.nColumns * 210],
        get_preferred_height: () => [0, {2: 460, 3: 330, 4: 250}[layout.nColumns]],
    };
    const signals = new Map();
    let next = 0;
    const events = {
        connect(name, callback) {
            const id = ++next;
            signals.set(id, {name, callback});
            return id;
        },
        disconnect(id) { assert.ok(signals.delete(id)); },
    };
    const tile = {
        menu: {...events},
        setCompact(value) { state.compact = value; state.constrained = 0; },
        getMenuSize: () => state.compact
            ? {width: 620, height: 210}
            : {width: 310, height: 510},
        constrainMenu(height) { state.constrained = height; },
    };
    const menu = {_grid: grid, _overlay: {}, box: grid, ...events};
    const main = {
        panel: {statusArea: {quickSettings: {menu}}},
        layoutManager: {
            findIndexForActor: () => 0,
            getWorkAreaForMonitor: () => area,
            ...events,
        },
    };
    return {responsive: new ResponsiveLayout(tile, main), layout, state, children, signals};
}

for (const scenario of [
    {name: 'tall display keeps two columns', area: {width:1280, height:1050}, expanded:true, columns:2, compact:false, scroll:false},
    {name: 'short wide display uses compact controls', area: {width:1280, height:650}, expanded:true, columns:3, compact:true, scroll:false},
    {name: 'narrow display uses scroll fallback', area: {width:540, height:560}, expanded:true, columns:2, compact:false, scroll:true},
    {name: 'collapsed menu uses additional columns when needed', area: {width:1280, height:480}, expanded:false, columns:3, compact:false, scroll:false},
    {name: 'very short wide display can use four columns', area: {width:1280, height:520}, expanded:true, columns:4, compact:true, scroll:false},
]) {
    test(scenario.name, () => {
        const {responsive, layout, state, children, signals} = fixture(scenario.area);
        responsive.fit(scenario.expanded);
        assert.equal(layout.nColumns, scenario.columns);
        assert.equal(state.compact, scenario.compact);
        assert.equal(state.constrained > 0, scenario.scroll);
        assert.equal(children[1].meta.columnSpan, scenario.columns);
        responsive.destroy();
        assert.equal(layout.nColumns, 2);
        assert.equal(children[1].meta.columnSpan, 2);
        assert.equal(signals.size, 0);
    });
}

test('monitor changes are remeasured on next open', () => {
    const area = {width:1280, height:650};
    const {responsive, layout} = fixture(area);
    responsive.fit(true);
    assert.equal(layout.nColumns, 3);
    area.height = 1200;
    responsive.fit(true);
    assert.equal(layout.nColumns, 2);
    responsive.destroy();
});
