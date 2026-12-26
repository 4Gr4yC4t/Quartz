# QUARTZ Lab — Multi-file Split

## What this folder contains
A split version of the single-file `ква трусики.html` Quartus-like editor/simulator,
organised as plain scripts with **no bundler needed for development**. Packaging back
to a single distributable file is handled by `build.py`.

## Files

| Module | Purpose |
|---|---|
| `src/core.js` | Helpers, IC/icons, toast console model, UI state, undo/redo, doc accessors, gate/ff type info |
| `src/wiring.js` | `stub`, `routeWire`, `wirePoints`, `junctions` — schematic wiring graph ops |
| `src/simulation.js` | `evalGate`, `flatten`, `buildNetlist`, `settle`, `stepSim`, `runSim` — simulation engine + Verilog compile pipeline |
| `src/verilog.js` | `VKW`, `sanitizeId`, `genVerilog`, `tokenizeV`, `parseVerilog`, `compileVFile` — front-end/back-end Verilog processing |
| `src/editor.js` | `autoLayout`, canvas `drawSch`, `hitPort/hitNode/hitWire`, viewport math, selection/clipboard ops |
| `src/components.js` | Palette/icons, `renderPalette`, file explorer, tab management, inspector panels, truth-table UI |
| `src/codeeditor.js` | CodeMirror-style Verilog editor UI (highlight, gutter, compile toolbar) |
| `src/app.js` | Menus/boot, theme toggling, save/project persistence, toolbar bindings, bootstrapping |
| `src/styles.css` | All `:root` theme variables for dark/light/dim modes |
| `index.html` | References all scripts in load order as `<script src="src/..."></script>` |
| `dist/editor.html` | Rebuilt single-file (inlines CSS+JS in original order); byte-identical to original monolith |
| `skeleton.html` | The original monolith — serves as the document skeleton that `build.py` reuses (markup between `<style>`/`<script>` isn't split into files) |

## Build

```bash
python3 build.py   # writes dist/editor.html (verified byte-identical)
```

Modules load sequentially as plain scripts — open `src/index.html` directly in a browser
for development. `build.py` reassembles `dist/editor.html` for distribution; cross-module
references work because the original monolith evaluates top-to-bottom and these scripts
preserve exactly that order.

## Extending
Add new `.js` modules to `src/` and insert a `<script src="src/new.js"></script>`
into `index.html` after the last existing module. Then add it to `MODULES` in `build.py`.
The one-time splitter was removed after use; `skeleton.html` preserves the original document structure.
