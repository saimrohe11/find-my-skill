import fs from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(process.cwd(), "out");

function walk(dir, callback) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) callback(full, entry.name, dir);
  }
}

function collectTxtFiles(dir, prefixParts = []) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTxtFiles(full, [...prefixParts, entry.name]));
    } else if (entry.isFile() && entry.name.endsWith(".txt")) {
      results.push({ full, flatName: [...prefixParts, entry.name].join(".") });
    }
  }
  return results;
}

function processDir(dir) {
  walk(dir, (full, name, parentDir) => {
    if (name.startsWith("__next.")) {
      const files = collectTxtFiles(full, [name]);
      for (const f of files) {
        const dest = path.join(parentDir, f.flatName);
        if (!fs.existsSync(dest)) {
          fs.copyFileSync(f.full, dest);
        }
      }
    } else {
      processDir(full);
    }
  });
}

processDir(OUT_DIR);
console.log("Synced Next.js 16 static export dotted RSC payload aliases in ./out");
