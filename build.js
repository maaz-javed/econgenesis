/* EconGenesis index builder.
   Cloudflare Pages runs this automatically every time you save a change on GitHub
   (build command: node build.js). It reads every Markdown file in content/learn,
   content/research and content/news, and every model in models/, and writes
   content/index.json, which the Learn, Models, Research and News pages read.
   You do not need to run or edit this file. */

const fs = require("fs");
const path = require("path");

const ROOT = __dirname;

function parseFrontMatter(text) {
  const m = text.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const meta = {};
  m[1].split(/\r?\n/).forEach(line => {
    const i = line.indexOf(":");
    if (i < 1) return;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if (val.startsWith("[") && val.endsWith("]")) {
      val = val.slice(1, -1).split(",").map(v => v.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
    } else {
      val = val.replace(/^["']|["']$/g, "");
    }
    meta[key] = val;
  });
  return meta;
}

function readFolder(folder) {
  const dir = path.join(ROOT, "content", folder);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => f.endsWith(".md") && !f.startsWith("_"))
    .map(f => {
      const meta = parseFrontMatter(fs.readFileSync(path.join(dir, f), "utf8"));
      return { ...meta, file: `content/${folder}/${f}` };
    })
    .filter(item => String(item.draft) !== "true");
}

function readModels() {
  const dir = path.join(ROOT, "models");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => f.endsWith(".js") && !f.startsWith("_"))
    .map(f => {
      const text = fs.readFileSync(path.join(dir, f), "utf8");
      const m = text.match(/\/\*---\s*\r?\n([\s\S]*?)\r?\n---\*\//);
      const meta = m ? parseFrontMatter("---\n" + m[1] + "\n---") : {};
      const id = f.replace(/\.js$/, "");
      return { ...meta, id, link: `model.html?m=${id}` };
    })
    .filter(item => String(item.draft) !== "true");
}

const byDateDesc = (a, b) => String(b.date || "").localeCompare(String(a.date || ""));
const byOrder = (a, b) => (Number(a.order) || 999) - (Number(b.order) || 999);

const index = {
  generated: new Date().toISOString(),
  learn: readFolder("learn").sort(byOrder),
  research: readFolder("research").sort(byDateDesc),
  news: readFolder("news").sort(byDateDesc),
  models: readModels().sort(byOrder)
};

fs.writeFileSync(path.join(ROOT, "content", "index.json"), JSON.stringify(index, null, 2));
console.log(`Index built: ${index.learn.length} learn, ${index.research.length} research, ${index.news.length} news, ${index.models.length} models.`);
