// Veri dosyalarındaki yazım hatalarını, katkı verenin anlayacağı cümlelerle bildirir.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { veriyiOku, ornekler } from "../araclar/veri-oku.js";
import { baglantilariBul, baglantiyiIncele } from "../kaynak/kontrol.js";
const veri = veriyiOku();
const dolu = (s) => typeof s === "string" && s.trim().length > 0;

test("veri/kaliplar içindeki her dosya dizin.json'da yazılı", () => {
  const dosyalar = readdirSync(new URL("../veri/kaliplar/", import.meta.url)).map((d) => d.replace(/\.json$/, "")).sort();
  assert.deepEqual([...veri.kaliplar.map((k) => k.id)].sort(), dosyalar, "Yeni dosya eklediysen adını veri/dizin.json listesine de yaz.");
});
test("kurallar eksiksiz", () => {
  const kimlikler = new Set();
  for (const k of veri.kaliplar) {
    assert.ok(dolu(k.ad) && dolu(k.ne_yapmali), `${k.id}: "ad" ve "ne_yapmali" boş olamaz.`);
    for (const r of k.kurallar) {
      const y = `${k.id} / ${r.id}`;
      assert.ok(dolu(r.id) && !kimlikler.has(r.id), `${y}: "id" boş ya da başka kuralda kullanılmış.`);
      kimlikler.add(r.id);
      assert.ok(["guclu", "zayif", "bilgi"].includes(r.seviye), `${y}: "seviye" guclu, zayif ya da bilgi olmalı.`);
      assert.ok(["yabanci", "farketmez"].includes(r.baglanti), `${y}: "baglanti" yabanci ya da farketmez olmalı.`);
      assert.ok(dolu(r.neden), `${y}: "neden" boş olamaz.`);
      assert.ok(Array.isArray(r.hepsi) && r.hepsi.length > 0 && r.hepsi.every((g) => g.length && g.every(dolu)), `${y}: "hepsi" içindeki gruplar boş olamaz.`);
      assert.ok(r.hepsi.length > 1 || (r.baglanti === "yabanci" && r.seviye !== "guclu"), `${y}: tek grupla kural yazma, çok fazla yanlış alarm verir.`);
    }
  }
});
test("kurum adresleri geçerli ve nasıl doğrulandığı yazılı", () => {
  for (const k of veri.kurumlar.kurumlar) {
    assert.ok(k.alanlar.length && k.alanlar.every((a) => !/[/:\s]/.test(a)), `${k.ad}: adres yalnız alan adı olmalı, örneğin ptt.gov.tr`);
    assert.match(k.kontrol ?? "", /^\d{4}-\d{2}-\d{2}, /, `${k.ad}: "kontrol" alanına tarih ve nasıl baktığını yaz.`);
  }
});
test("örneklerde kişisel bilgi ve gerçek bağlantı yok", () => {
  for (const ad of ["dolandiricilik", "normal"]) for (const o of ornekler(ad)) {
    const y = `"${o.metin.slice(0, 50)}"`;
    assert.ok(dolu(o.metin), `${ad}: boş örnek var.`);
    assert.doesNotMatch(o.metin, /TR\d{2}[\d ]{10,}/i, `${y}: IBAN yazma.`);
    assert.doesNotMatch(o.metin, /(\+90|\b0)[\s(]*5\d{2}/, `${y}: telefon numarası yazma.`);
    assert.doesNotMatch(o.metin, /\b\d{11}\b/, `${y}: 11 haneli numara yazma, kimlik numarası olabilir.`);
    for (const b of baglantilariBul(o.metin, veri.baglanti)) {
      const guvenli = /\.(example|invalid)$/.test(b.host) || (baglantiyiIncele(b, veri).resmi && !/\/./.test(b.yol));
      assert.ok(guvenli, `${y}: bağlantının sonunu .example yap (${b.host}).`);
    }
  }
});
