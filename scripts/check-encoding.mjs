// Fails the build if UTF-8 text was saved after being misread as Windows-1252
// (shows on the site as garbled symbols). Repair: python scripts/fix-mojibake.py
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Written with escapes so this file never matches itself.
const BROKEN = /\u00c2[\u00a0-\u00bf]|\u00c3[\u0192\u2014\u00a0-\u00bf]|\u00e2[\u20ac\u0153\u2020\u201d\u2022][\u0080-\u00bf\u0152-\u2122]|\u00f0\u0178/;
const bad = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(tsx?|jsx?|mjs|json|css|html|svg|webmanifest)$/.test(name)) {
      readFileSync(path, "utf8").split("\n").forEach((line, i) => {
        if (BROKEN.test(line)) bad.push(`${path}:${i + 1}`);
      });
    }
  }
}
["src", "public"].forEach(walk);
if (bad.length) {
  console.error(`Garbled characters found:\n${bad.join("\n")}`);
  process.exit(1);
}
