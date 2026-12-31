import test from "node:test";
import assert from "node:assert/strict";
import { kontrolEt, sadelestir, baglantilariBul, birHarfFarkli, ifadeBul, kelimelereBol, EN_FAZLA_HARF } from "../kaynak/kontrol.js";
import { veriyiOku, ornekler } from "../araclar/veri-oku.js";
const veri = veriyiOku();
const bak = (m) => kontrolEt(m, veri);
const turler = (m) => bak(m).bulgular.map((b) => b.kimlik);

// "bilinen_eksik" işaretli örnekler testi bozmaz ama listede "todo" olarak görünür.
for (const o of ornekler("dolandiricilik"))
  test("yakalar: " + o.metin.slice(0, 60), { todo: o.bilinen_eksik }, () => assert.notEqual(bak(o.metin).sonuc, "belirti-yok"));
for (const o of ornekler("normal"))
  test("alarm vermez: " + o.metin.slice(0, 60), { todo: o.bilinen_eksik }, () => assert.equal(bak(o.metin).sonuc, "belirti-yok", turler(o.metin).join()));

test("Türkçe harfler ve görünmez karakterler sadeleşir", () => assert.equal(sadelestir("İADE Şİfre ıĞÜ\u200Bk"), "iade sifre iguk"));
test("Türkçe harf kullanılmadan yazılan mesaj da yakalanır", () => assert.equal(bak("KARGONUZ TESLIM EDILEMEDI adres bilgilerinizi guncelleyin https://a.example").sonuc, "tehlikeli"));
test("Harf arasına rakam sokulsa da yakalanır", () => assert.equal(bak("K4rgo degil karg0nuz tesl1m edilemedi https://a.example").sonuc, "tehlikeli"));

test("resmî adres alarm vermez, güvenli de demez", () => {
  const r = bak("https://www.turkiye.gov.tr/x");
  assert.equal(r.sonuc, "belirti-yok");
  assert.match(r.bulgular[0].neden, /göstermez/);
});
test("resmî adres başa yazılmış sahte alan", () => assert.ok(turler("https://www.turkiye.gov.tr.giris.example").includes("resmi_adres_onde")));
test("kurum adı geçen yabancı alan", () => assert.ok(turler("https://ptt-kargom.example").includes("kurum_taklidi")));
test("benzer yazım", () => { for (const h of ["denizbamk", "yurt1cikargo", "trendy0l", "sahibindem"]) assert.ok(turler(`https://${h}.example`).includes("benzer_yazim"), h); });
test("kurum adına benzemeyen sıradan alanlar", () => { for (const h of ["garantiliusta.example", "teber.example", "kargocu.example", "deniz.example", "parkbahce.example"]) assert.deepEqual(turler("https://" + h), ["taninmayan"], h); });
test("Kiril harfli taklit", () => assert.ok(turler("https://аkbank.example").includes("yabanci_harf")));
test("Türkçe harfli alan adı tek başına alarm vermez", () => assert.equal(bak("https://çiçekçi.example").sonuc, "belirti-yok"));
test("punycode ve kısaltıcı şüpheli sayılır", () => { assert.equal(bak("https://xn--rnek-5qa.example").sonuc, "supheli"); assert.equal(bak("https://kisa.example/a").sonuc, "supheli"); });
test("@ işareti ve ip adresi", () => { assert.ok(turler("https://www.akbank.com@kotu.example/").includes("kullanici_isareti")); assert.ok(turler("http://203.0.113.7/giris").includes("ip_adresi")); });
test("ev ağı adresi alarm vermez", () => assert.equal(bak("Modem ayarı http://192.168.1.1").sonuc, "belirti-yok"));

test("bağlantı olmayan yazılar bağlantı sanılmaz", () => {
  for (const m of ["Saat 10.30'da.Tamam", "T.C. Bakanlık", "ihbar@usom.gov.tr adresine yaz", "alındı.Görüşürüz", "3.000 TL ve/veya 4.5"]) assert.equal(baglantilariBul(m, veri.baglanti).length, 0, m);
});
test("cümle sonundaki nokta ve kesme işareti bağlantıya girmez", () => {
  assert.equal(baglantilariBul("Bak https://a.example/b.", veri.baglanti)[0].ham, "https://a.example/b");
  assert.equal(baglantilariBul("akbank.com'dan gir", veri.baglanti)[0].host, "akbank.com");
});
test("işaretlenen yer asıl metindeki yerdir", () => {
  const m = "👋 Kargonuz teslim edilemedi https://a.example";
  const b = bak(m).bulgular[0];
  assert.deepEqual(b.yerler.map((y) => m.slice(y.bas, y.son)), ["Kargonuz", "teslim edilemedi"]);
});
test("uyarı cümlesi eklemek dolandırıcıyı kurtarmaz", () => assert.equal(bak("Onay kodunu bana gönder. Kodu başka kimseyle paylaşmayın.").sonuc, "tehlikeli"));
test("para miktarı ifadesi", () => {
  for (const m of ["7,50 TL", "3 bin lira", "bin lira", "500tl", "250 dolar"]) assert.ok(ifadeBul(kelimelereBol(m), "{tutar}"), m);
  for (const m of ["lira", "tlf 5", "yüzde 40"]) assert.equal(ifadeBul(kelimelereBol(m), "{tutar}"), null, m);
});
test("bir harf farkı", () => { assert.ok(birHarfFarkli("akbank", "akbnak")); assert.ok(!birHarfFarkli("akbank", "akbank")); assert.ok(!birHarfFarkli("akbank", "parkbank")); });
test("boş ve çok uzun metin", () => {
  assert.equal(bak("").sonuc, "belirti-yok");
  const t = performance.now();
  bak("kargo a.b-".repeat(EN_FAZLA_HARF));
  assert.ok(performance.now() - t < 1000);
});
