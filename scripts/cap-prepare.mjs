import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const staticDir = join(process.cwd(), ".vercel", "output", "static");
const assetsDir = join(staticDir, "assets");

const files = readdirSync(assetsDir);
const entryJs = files.find((f) => /^index-.*\.js$/.test(f));
const entryCss = files.find((f) => /^styles-.*\.css$/.test(f));

if (!entryJs) {
  console.error("[cap-prepare] Could not find index-*.js in", assetsDir);
  process.exit(1);
}

const cssTag = entryCss
  ? `    <link rel="stylesheet" href="/assets/${entryCss}" />\n`
  : "";

const html = `<!doctype html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>Remont Service Launcher</title>
${cssTag}  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/assets/${entryJs}"></script>
  </body>
</html>
`;

writeFileSync(join(staticDir, "index.html"), html, "utf-8");
console.log("[cap-prepare] Generated", join(staticDir, "index.html"));
