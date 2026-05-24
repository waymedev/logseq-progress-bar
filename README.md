# logseq-plugin-todo-db

DB-graph port of [pengx17/logseq-plugin-todo-master](https://github.com/pengx17/logseq-plugin-todo-master). Inserts a `{{renderer :todomaster}}` macro that visualizes TODO / DOING / DONE counts across child blocks as a progress bar.

> Status: scaffold + data layer only (sub-issue CWM-63). UI, packaging, and install instructions land in CWM-64 and CWM-65.

## Build

```
npm install
npm run build
```

## Test

```
npm test
```

Only supports Logseq DB graphs. On a file graph the plugin loads but renders a friendly notice instead of a bar.
