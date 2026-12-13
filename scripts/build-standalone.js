// Inlines CSS + JS into one portable HTML file (dist/navigator-standalone.html)
// for previews or hosts that only accept a single file.
const fs = require("fs"), path = require("path");
const src = path.join(__dirname, "..", "src");
let html = fs.readFileSync(path.join(src, "index.html"), "utf8");
html = html.replace("</title>", '</title>\n  <meta name="claude:search" content="A friendly, mobile-first guide for parents navigating dental insurance benefits. Parents answer four short questions and get a personalized checklist of questions for their insurer, an annual premium calculation and an optional cost comparison. Teal and cream design with large tap targets.">');
html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/, "");
html = html.replace('<link rel="stylesheet" href="styles.css">', () => "<style>\n" + fs.readFileSync(path.join(src, "styles.css"), "utf8") + "\n</style>");
for (const f of ["config.js", "content.js", "logic.js", "track.js", "app.js"]) {
  html = html.replace(`<script src="${f}"></script>`, () => "<script>\n" + fs.readFileSync(path.join(src, f), "utf8") + "\n</script>");
}
// Inline fonts and images as data URIs so the single file has no dependencies.
const mime = { ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp" };
html = html.replace(/(["(])(assets\/[\w./-]+\.(?:woff2|png|jpg|webp))/g, (m, q, rel) => {
  const file = path.join(src, rel);
  return q + "data:" + mime[path.extname(file)] + ";base64," + fs.readFileSync(file).toString("base64");
});
fs.mkdirSync(path.join(__dirname, "..", "dist"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "..", "dist", "navigator-standalone.html"), html);
console.log("dist/navigator-standalone.html", html.length, "bytes");
