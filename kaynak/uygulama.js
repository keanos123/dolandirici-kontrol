import { kontrolEt } from "./kontrol.js";
const $ = (id) => document.getElementById(id);

const YAZI = {
  tehlikeli: { baslik: "Bu mesaj sahte görünüyor", ozet: "Linke basma, cevap da yazma." },
  supheli: { baslik: "Şüpheli", ozet: "Kesin sahte diyemem ama dikkat et." },
  "belirti-yok": { baslik: "Bir şey bulamadım", ozet: "Bu, mesaj güvenli demek değil. Emin değilsen göndereni kendi bulduğun numaradan ara." },
};
const GENEL_ONERI = "Kim ararsa arasın şifreni, kart bilgini ve telefonuna gelen kodu söyleme.";
const ORNEK = "PTT: Paketiniz adres eksikliği nedeniyle teslim edilemedi. Adresinizi güncelleyin: https://ptt-teslimat.example/guncelle";

const oku = async (yol) => {
  const c = await fetch(yol);
  if (!c.ok) throw new Error(yol);
  return c.json();
};
async function veriyiGetir() {
  const [dizin, kurumlar, baglanti, uyarilar] = await Promise.all(["dizin", "kurumlar", "baglanti", "uyari-cumleleri"].map((d) => oku(`veri/${d}.json`)));
  const kaliplar = await Promise.all(dizin.kaliplar.map((k) => oku(`veri/kaliplar/${k}.json`)));
  return { kaliplar, kurumlar, baglanti, uyarilar };
}
const veri = veriyiGetir();
veri.catch(() => hata("Kurallar yüklenemedi. İnternetini kontrol edip sayfayı yenile."));

function hata(yazi) {
  $("hata").textContent = yazi;
  $("hata").hidden = !yazi;
}
function oge(ad, yazi) {
  const o = document.createElement(ad);
  if (yazi) o.textContent = yazi;
  return o;
}

/** Mesajı, belirtilerin geçtiği yerleri numaralı işaretleyerek yazar. Metin hep düz yazı olarak eklenir. */
function balonuYaz(metin, belirtiler) {
  const sinirlar = new Set([0, metin.length]);
  const yerler = belirtiler.flatMap((b, i) => b.yerler.map((y) => ({ ...y, no: i + 1 })));
  for (const y of yerler) sinirlar.add(y.bas).add(y.son);
  const s = [...sinirlar].sort((a, b) => a - b);
  const parcalar = [];
  for (let i = 0; i + 1 < s.length; i++) {
    const nolar = [...new Set(yerler.filter((y) => y.bas <= s[i] && y.son >= s[i + 1]).map((y) => y.no))];
    const yazi = metin.slice(s[i], s[i + 1]);
    if (!nolar.length) { parcalar.push(document.createTextNode(yazi)); continue; }
    const m = oge("mark", yazi);
    const surer = yerler.some((y) => nolar.includes(y.no) && y.bas < s[i + 1] && y.son > s[i + 1]);
    if (!surer) m.append(oge("sup", nolar.join(",")));
    parcalar.push(m);
  }
  $("balon").replaceChildren(...parcalar);
}

function sonucuGoster(metin, r, ornek = false) {
  const y = YAZI[r.sonuc];
  const belirtiler = r.bulgular.filter((b) => b.seviye !== "bilgi");
  const bilgiler = r.bulgular.filter((b) => b.seviye === "bilgi" && !(b.kimlik === "taninmayan" && r.sonuc === "belirti-yok"));
  $("sonuc").dataset.sonuc = r.sonuc;
  $("baslik").textContent = y.baslik;
  const yabanci = r.sonuc === "belirti-yok" && r.baglantilar.find((b) => !b.resmi);
  $("ozet").textContent = yabanci ? `Ama ${yabanci.alan} adresini tanımıyorum. Sen de tanımıyorsan açma.`
    : r.sonuc === "tehlikeli" && !r.baglantilar.length ? "Cevap yazma, para gönderme." : y.ozet;
  balonuYaz(metin, belirtiler);
  $("nedenler").replaceChildren(...belirtiler.map((b) => {
    const li = oge("li");
    li.textContent = b.neden;
    return li;
  }));
  $("nedenler").hidden = !belirtiler.length;
  $("bilgiler").replaceChildren(...bilgiler.map((b) => oge("li", b.neden)));
  $("bilgiler").hidden = !bilgiler.length;
  $("oneriler").replaceChildren(...[...r.oneriler, GENEL_ONERI].map((o) => oge("li", o)));
  $("mesela").hidden = !ornek;
  $("yap").hidden = ornek;
  const kutu = $("sonuc");
  kutu.hidden = false;
  if (ornek) return;
  $("baslik").focus({ preventScroll: true });
  const yumusak = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  kutu.scrollIntoView({ behavior: yumusak ? "smooth" : "auto", block: "nearest" });
}

async function kontrol() {
  const metin = $("metin").value.trim();
  if (!metin) { hata("Önce mesajı yapıştır."); $("metin").focus(); return; }
  try {
    const v = await veri;
    hata("");
    sonucuGoster(metin, kontrolEt(metin, v));
  } catch { hata("Kurallar yüklenemedi. İnternetini kontrol edip sayfayı yenile."); }
}

$("form").addEventListener("submit", (e) => { e.preventDefault(); kontrol(); });
$("metin").addEventListener("input", () => { $("temizle").hidden = !$("metin").value; $("sonuc").hidden = true; hata(""); });
$("temizle").addEventListener("click", () => { $("metin").value = ""; $("temizle").hidden = true; $("sonuc").hidden = true; hata(""); $("metin").focus(); });
veri.then((v) => { if (!$("metin").value) sonucuGoster(ORNEK, kontrolEt(ORNEK, v), true); }, () => {});
