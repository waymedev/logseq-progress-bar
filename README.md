# logseq-plugin-todo-db

DB-graph port of [pengx17/logseq-plugin-todo-master](https://github.com/pengx17/logseq-plugin-todo-master). Inserts a `{{renderer :todomaster}}` macro that visualizes TODO / DOING / DONE counts across child blocks as a progress bar.

Only supports Logseq DB graphs. On a file graph the plugin loads but renders a friendly notice instead of a bar.

## Build

```
npm install
npm run build
```

## Test

```
npm test
```

## Load as a development plugin

1. `npm run build` to produce `dist/`.
2. In Logseq: Settings → Advanced → enable Developer mode.
3. Plugins → Load unpacked plugin → pick this repo root.
4. Use the slash command `[TODO Master] Add Progress Bar` in any block.
