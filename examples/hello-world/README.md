# Hello World — minimal Logseq plugin scaffold

A deliberately tiny Logseq plugin used as the starting template for DB-graph
plugins in this repo. On load it:

1. Logs the detected graph type (`DB` / `file` / `null`) to the developer console.
2. Pops a `Hello World` toast via `logseq.UI.showMsg`.

That is the entire feature. Use it as the skeleton when bootstrapping a new
DB-era plugin: replace `src/main.ts`, keep the build wiring.

## Stack

- `@logseq/libs` (only runtime dependency)
- `vite` + `typescript` (build)
- `vite-plugin-logseq` (rewrites asset paths so Logseq can load `dist/index.html`)

No React, no styles, no extra deps.

## Build

```sh
cd examples/hello-world
npm install
npm run build
```

Output lands in `examples/hello-world/dist/`.

## Load into Logseq (DB version preferred)

1. Settings → Advanced → enable **Developer mode**.
2. Plugins → **Load unpacked plugin** → pick the `examples/hello-world/` directory.
3. After the plugin loads you should see a green `Hello World` toast in the
   top-right corner.
4. Open the developer console (View → Toggle Developer Tools). You should see
   a line like `[hello-world] DB graph? true` (or `false` on a file graph,
   `null` if neither API was available).

## DB / file graph compatibility

The DB detection call is wrapped in `try / catch` and falls back to
`logseq.App.getInfo('supportDb')` when `checkCurrentIsDbGraph` is not
available. On a file graph the detection returns `null` instead of throwing,
so the plugin loads cleanly on both graph types. The toast itself works on
either.
