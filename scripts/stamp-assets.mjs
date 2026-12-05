import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const rootArg = process.argv[2];

if (!rootArg) {
  console.error("Usage: node scripts/stamp-assets.mjs <deploy-dir>");
  process.exit(1);
}

const root = path.resolve(rootArg);
const skipDirs = new Set(["node_modules", ".git", ".rsync-partial"]);

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (skipDirs.has(entry.name)) continue;

    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }

  return files;
}

const files = await walk(root);
const hashes = new Map();

for (const file of files) {
  const rel = path.relative(root, file).split(path.sep).join("/");
  if (!/^(styles|scripts)\/.+\.(css|js)$/.test(rel)) continue;

  const contents = await readFile(file);
  hashes.set(rel, createHash("sha256").update(contents).digest("hex").slice(0, 8));
}

const assetRef =
  /((?:href|src)=")((?:\.\.\/)*)((?:styles|scripts)\/[^"?]+\.(?:css|js))(?:\?[^"]*)?(")/g;

let stamped = 0;

for (const file of files.filter((candidate) => candidate.endsWith(".html"))) {
  const text = await readFile(file, "utf8");
  const next = text.replace(assetRef, (match, open, prefix, assetPath, close) => {
    const hash = hashes.get(assetPath);
    if (!hash) return match;
    return `${open}${prefix}${assetPath}?v=${hash}${close}`;
  });

  if (next === text) continue;

  await writeFile(file, next);
  stamped += 1;
}

console.log(`Cache-busted ${stamped} HTML files (${hashes.size} assets).`);
for (const [asset, hash] of hashes) console.log(`  ${asset}?v=${hash}`);
