import { kontrolEt } from "./kontrol.js";
const $ = (id) => document.getElementById(id);

const YAZI = {
  tehlikeli: { baslik: "Tehlikeli görünüyor", ozet: "Bağlantıya dokunma, cevap yazma.", simge: "M24 5 45 42H3ZM24 18v11M24 35.500v.1" },
  supheli: { baslik: "Şüpheli", ozet: "Kesin değil ama dikkat etmen gereken bir şey var.", simge: "M24 5a19 19 0 1 0 0 38 19 19 0 0 0 0-38ZM24 14v12M24 33.500v.1" },
  "belirti-yok": { baslik: "Belirti bulamadım", ozet: "Bu, mesajın güvenli olduğu anlamına gelmez. Emin değilsen göndereni kendin bulduğun numaradan ara.", simge: "M21 6a15 15 0 1 0 0 30 15 15 0 0 0 0-30ZM32 32 43 43" },
};
const GENEL_ONERI = "Seni kim arıyor ya da yazıyor olursa olsun şifre, kart bilgisi ve telefonuna gelen kodu verme.";
const ORNEK = {
  kargo: "PTT: Paketiniz adres eksikliği nedeniyle teslim edilemedi. Adresinizi güncelleyin: https://ptt-teslimat.example/guncelle",
  yakinim: "Anne telefonum bozuldu, bu yeni numaram. Eskisini sil. Acil bir ödemem var, şu IBAN'a para atar mısın akşam veririm.",
  normal: "Kargonuz dağıtıma çıkmıştır. Teslimat kodunuz 4821. Kodu yalnızca kuryeye söyleyiniz.",
};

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

function sonucuGoster(metin, r) {
  const y = YAZI[r.sonuc];
  const belirtiler = r.bulgular.filter((b) => b.seviye !== "bilgi");
  const bilgiler = r.bulgular.filter((b) => b.seviye === "bilgi" && !(b.kimlik === "taninmayan" && r.sonuc === "belirti-yok"));
  $("sonuc").dataset.sonuc = r.sonuc;
  $("baslik").textContent = y.baslik;
  const yabanci = r.sonuc === "belirti-yok" && r.baglantilar.find((b) => !b.resmi);
  $("ozet").textContent = yabanci ? `Ama ${yabanci.alan} adresini tanımıyorum. Sen de tanımıyorsan açma. Bu sonuç mesajın güvenli olduğu anlamına gelmez.`
    : r.sonuc === "tehlikeli" && !r.baglantilar.length ? "Cevap yazma, para gönderme, bilgi verme." : y.ozet;
  $("simge").setAttribute("d", y.simge);
  balonuYaz(metin, belirtiler);
  $("nedenler").replaceChildren(...belirtiler.map((b) => {
    const li = oge("li");
    li.append(oge("b", b.baslik), oge("span", b.neden));
    return li;
  }));
  $("nedenler").hidden = !belirtiler.length;
  $("bilgiler").replaceChildren(...bilgiler.map((b) => oge("li", b.neden)));
  $("bilgiler").hidden = !bilgiler.length;
  $("oneriler").replaceChildren(...[...r.oneriler, GENEL_ONERI].map((o) => oge("li", o)));
  const kutu = $("sonuc");
  kutu.hidden = false;
  kutu.classList.remove("yeni");
  void kutu.offsetWidth;
  kutu.classList.add("yeni");
  $("baslik").focus({ preventScroll: true });
  const yumusak = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!matchMedia("(min-width: 60rem)").matches) kutu.scrollIntoView({ behavior: yumusak ? "smooth" : "auto", block: "start" });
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
for (const d of document.querySelectorAll("[data-ornek]")) d.addEventListener("click", () => { $("metin").value = ORNEK[d.dataset.ornek]; $("temizle").hidden = false; kontrol(); });
