import { readFileSync } from "node:fs";
const oku = (y) => JSON.parse(readFileSync(new URL("../" + y, import.meta.url), "utf8"));
export const veriyiOku = () => ({
  kaliplar: oku("veri/dizin.json").kaliplar.map((k) => ({ id: k, ...oku(`veri/kaliplar/${k}.json`) })),
  kurumlar: oku("veri/kurumlar.json"),
  baglanti: oku("veri/baglanti.json"),
  uyarilar: oku("veri/uyari-cumleleri.json"),
});
export const ornekler = (ad) => oku(`ornekler/${ad}.json`);
