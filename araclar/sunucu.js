// Yalnız bu bilgisayardan açılan küçük deneme sunucusu: npm run basla
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { extname, join, normalize, sep } from "node:path";
const KOK = fileURLToPath(new URL("..", import.meta.url));
const TUR = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml" };
const port = Number(process.env.PORT) || 8080;
createServer(async (istek, cevap) => {
  try {
    let yol = decodeURIComponent(new URL(istek.url, "http://yerel").pathname);
    if (yol.endsWith("/")) yol += "index.html";
    const dosya = normalize(join(KOK, yol));
    if (!dosya.startsWith(KOK) || dosya.includes(sep + ".")) throw new Error("dışarı");
    const icerik = await readFile(dosya);
    cevap.writeHead(200, { "Content-Type": `${TUR[extname(dosya)] ?? "application/octet-stream"}; charset=utf-8`, "Cache-Control": "no-store" }).end(icerik);
  } catch { cevap.writeHead(404).end("Bulunamadı"); }
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}`));
