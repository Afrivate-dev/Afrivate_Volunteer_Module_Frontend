const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const stage = path.join(root, ".imagekit-stage");
const exts = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif", ".ico"]);
const sources = ["src/Assets", "public"].map((dir) => path.join(root, dir));

function walk(dir, found) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, found);
    else if (exts.has(path.extname(name).toLowerCase())) found.push(full);
  }
}

const found = [];
sources.forEach((dir) => walk(dir, found));
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });

const map = {};
found.forEach((full, index) => {
  const ext = path.extname(full).toLowerCase();
  const safe = `afrivate-${String(index + 1).padStart(3, "0")}${ext}`;
  fs.copyFileSync(full, path.join(stage, safe));
  const relative = path.relative(root, full).split(path.sep).join("/");
  map[relative] = safe;
});

fs.writeFileSync(path.join(stage, "map.json"), JSON.stringify(map, null, 2));
console.log(found.length);
