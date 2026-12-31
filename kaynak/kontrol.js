// Kontrol motoru. Ağa çıkmaz, hiçbir şey saklamaz: metin ve kurallar girer, sonuç çıkar.
// Hem tarayıcıda hem testlerde aynı dosya çalışır.

export const EN_FAZLA_HARF = 5000;

const HARF = {
  ı: "i", İ: "i", ş: "s", ğ: "g", ç: "c", ö: "o", ü: "u", "’": " ", "‘": " ",
  // Latin harfine benzeyen Kiril ve Yunan harfleri
  а: "a", е: "e", о: "o", р: "p", с: "c", х: "x", у: "y", і: "i", ѕ: "s", к: "k", м: "m", т: "t", в: "b", н: "h", ο: "o", α: "a", ε: "e", ι: "i", κ: "k", ν: "v", ρ: "p", τ: "t",
};
const GORUNMEZ = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/u;

/** Tek harfi Türkçe ekleri ve aksanı düşmüş küçük harfe çevirir. */
function harfiSadelestir(h) {
  const kucuk = HARF[h] ?? HARF[h.toLowerCase()] ?? h.toLowerCase();
  return kucuk.normalize("NFKD").replace(/\p{M}/gu, "");
}
export function sadelestir(metin) {
  return [...metin].filter((h) => !GORUNMEZ.test(h)).map(harfiSadelestir).join("");
}

/** "ş1fre" gibi, harflerin arasına sıkıştırılmış rakamları harfe çevirir. */
function rakamHilesiniCoz(k) {
  if (!/[a-z][0135]+[a-z]/.test(k)) return k;
  return k.replace(/(?<=[a-z])[0135]+(?=[a-z])/g, (r) => [...r].map((x) => ({ 0: "o", 1: "i", 3: "e", 5: "s" })[x]).join(""));
}

/** Metni kelimelere böler. Her kelime, asıl metindeki yerini ve kaçıncı cümlede olduğunu taşır. */
export function kelimelereBol(metin) {
  const kelimeler = [];
  let yazi = "", bas = 0, cumle = 0, i = 0, noktaVar = false;
  const bitir = (son) => {
    if (yazi) kelimeler.push({ yazi, cozulmus: rakamHilesiniCoz(yazi), bas, son, cumle });
    yazi = "";
  };
  for (const h of metin) {
    const boy = h.length;
    if (!GORUNMEZ.test(h)) {
      const s = harfiSadelestir(h);
      if (/^[a-z0-9]+$/.test(s)) {
        if (!yazi) {
          if (noktaVar) cumle++;
          bas = i;
        }
        noktaVar = false;
        yazi += s;
      } else {
        bitir(i);
        if (/[.!?;\n]/.test(h)) noktaVar = true;
      }
    }
    i += boy;
  }
  bitir(metin.length);
  return kelimeler;
}

const ifadeOnbellek = new Map();
/** "hesab bloke" -> hesabınız bloke edildi. Her kelime baştan eşleşir; sonuna ! konursa birebir aranır. */
function ifadeyiCoz(ifade) {
  let p = ifadeOnbellek.get(ifade);
  if (!p) {
    p = sadelestir(ifade).split(/[^a-z0-9!]+/).filter(Boolean).map((k) => ({ k: k.replace(/!/g, ""), birebir: k.endsWith("!") }));
    ifadeOnbellek.set(ifade, p);
  }
  return p;
}
const uyar = (kelime, { k, birebir }) => [kelime.yazi, kelime.cozulmus].some((y) => (birebir ? y === k : y.startsWith(k)));

const PARA_BIRIMI = /^(tl|lira|euro|avro|dolar)/;
/** {tutar} özel ifadesi: 50 TL, 7,50 lira, 3 bin lira gibi bir para miktarı. */
function tutarBul(kelimeler) {
  for (let i = 1; i < kelimeler.length; i++) {
    if (!PARA_BIRIMI.test(kelimeler[i].yazi)) continue;
    let j = i - 1;
    if (/^(bin|yuz|milyon)$/.test(kelimeler[j].yazi)) j = Math.max(0, j - 1);
    if (/^\d+$/.test(kelimeler[j].yazi) || /^(bin|yuz)$/.test(kelimeler[i - 1].yazi)) return { bas: kelimeler[j].bas, son: kelimeler[i].son };
  }
  const bitisik = kelimeler.find((k) => /^\d+(tl|lira)/.test(k.yazi));
  return bitisik ? { bas: bitisik.bas, son: bitisik.son } : null;
}

export function ifadeBul(kelimeler, ifade) {
  if (ifade === "{tutar}") return tutarBul(kelimeler);
  const p = ifadeyiCoz(ifade);
  if (!p.length) return null;
  for (let i = 0; i + p.length <= kelimeler.length; i++) {
    if (p.every((parca, j) => uyar(kelimeler[i + j], parca))) return { bas: kelimeler[i].bas, son: kelimeler[i + p.length - 1].son };
  }
  return null;
}

// ---------- Bağlantılar ----------

function asilAlan(host, ikinciDuzey) {
  const p = host.split(".");
  const n = ikinciDuzey.includes(p.slice(-2).join(".")) ? 3 : 2;
  return p.slice(-n).join(".");
}
const altinda = (host, alan) => host === alan || host.endsWith("." + alan);

/** Metindeki bağlantıları, asıl metindeki yerleriyle bulur. */
export function baglantilariBul(metin, ayar) {
  const sonuc = [];
  for (const e of metin.matchAll(/[^\s<>"'“”‘’(){}|,;]+/gu)) {
    let ham = e[0], bas = e.index;
    const sema = ham.search(/h(?:tt|xx)ps?:\/\//i);
    if (sema > 0) { ham = ham.slice(sema); bas += sema; }
    ham = ham.replace(/[.:!?*\]…]+$/u, "");
    const temiz = [...ham].filter((h) => !GORUNMEZ.test(h)).join("").replace(/^hxxp/i, "http");
    const semali = /^https?:\/\//i.test(temiz);
    if (!semali) {
      if (temiz.includes("@")) continue; // e-posta adresi
      const m = /^((?:[\p{L}\p{N}-]+\.)+)(\p{L}{2,}|xn--[a-z0-9-]+)(:\d+)?([/?#].*)?$/iu.exec(temiz);
      if (!m) continue;
      const uzanti = sadelestir(m[2]);
      if (!/^www\./i.test(temiz) && !m[4] && !ayar.semasiz_uzantilar.includes(uzanti)) continue;
    }
    let u;
    try { u = new URL(semali ? temiz : "https://" + temiz); } catch { continue; }
    if (!u.hostname) continue;
    const yazilan = temiz.replace(/^https?:\/\//i, "").split(/[/?#]/)[0].split("@").pop().replace(/:\d+$/, "").toLocaleLowerCase("en");
    sonuc.push({ ham, bas, son: bas + ham.length, host: u.hostname.replace(/\.$/, ""), yazilan, semali, sifresiz: semali && u.protocol === "http:", isaretli: Boolean(u.username || u.password), yol: u.pathname });
  }
  return sonuc;
}

/** İki yazı arasında en çok bir harf farkı (değişme, eksik, fazla ya da yer değiştirme) var mı? */
export function birHarfFarkli(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const iskelet = (s) => s.replace(/rn/g, "m").replace(/vv/g, "w").replace(/0/g, "o").replace(/[1l]/g, "i").replace(/3/g, "e").replace(/5/g, "s");

function kurumTaklidi(host, kurumlar, ikinciDuzey) {
  const alan = asilAlan(host, ikinciDuzey);
  const uzanti = alan.split(".").slice(1).join(".");
  const govde = sadelestir(host.slice(0, host.length - uzanti.length - 1));
  const bolumler = govde.split(".");
  const parcalar = new Set([...govde.split(/[.-]/), ...bolumler.map((b) => b.replace(/-/g, ""))].filter(Boolean));
  let benzer = null;
  for (const kurum of kurumlar) {
    for (const ad of kurum.adreste) {
      for (const p of parcalar) {
        if (p === ad || (ad.length >= 7 && p.includes(ad))) return { tur: "kurum_taklidi", kurum };
        if (ad.length >= 6 && iskelet(p) === iskelet(ad)) benzer ??= kurum;
        else if (ad.length >= 7 && birHarfFarkli(p, ad)) benzer ??= kurum;
      }
    }
  }
  return benzer && { tur: "benzer_yazim", kurum: benzer };
}

export function baglantiyiIncele(b, veri) {
  const { ikinci_duzey, kisalticilar, ucretsiz_barindirma, indirilen_dosyalar } = veri.baglanti;
  const alan = asilAlan(b.host, ikinci_duzey);
  const bulgular = [];
  const ekle = (tur, bilgi = {}) => bulgular.push({ tur, alan, ...bilgi });
  const kurum = veri.kurumlar.kurumlar.find((k) => k.alanlar.some((a) => altinda(b.host, new URL("https://" + a).hostname)));
  const uzanti = veri.kurumlar.kurumsal_uzantilar.liste.find((u) => b.host.endsWith("." + u));
  const resmi = Boolean(kurum || uzanti);

  if (b.isaretli) ekle("kullanici_isareti");
  const dosya = /\.([a-z0-9]{2,4})$/i.exec(b.yol)?.[1].toLowerCase();
  if (dosya && indirilen_dosyalar.includes(dosya) && !resmi) ekle("dosya_indirme", { uzanti: dosya });

  if (resmi) {
    ekle("resmi_adres", { kurum: kurum?.ad ?? `.${uzanti} uzantısını kullanan kurum` });
    return { ...b, alan, resmi, bulgular };
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(b.host) || b.host.startsWith("[")) {
    const evAgi = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(b.host);
    ekle(evAgi ? "taninmayan" : "ip_adresi");
    return { ...b, alan: b.host, resmi, bulgular: bulgular.map((x) => ({ ...x, alan: b.host })) };
  }
  if (/[^\p{Script=Latin}\p{N}.\-]/u.test(b.yazilan)) ekle("yabanci_harf");
  const yazilan = sadelestir(b.yazilan);
  const onde = veri.kurumlar.kurumlar.flatMap((k) => k.alanlar.map((a) => [k, a])).find(([, a]) => ("." + yazilan).includes("." + sadelestir(a) + "."));
  if (onde) ekle("resmi_adres_onde", { kurum: onde[0].ad, gercek: onde[1] });
  else {
    const t = kurumTaklidi(yazilan, veri.kurumlar.kurumlar, ikinci_duzey);
    if (t) ekle(t.tur, { kurum: t.kurum.ad, gercek: t.kurum.alanlar[0] });
  }
  if (/(^|\.)xn--/.test(b.yazilan)) ekle("punycode");
  if (kisalticilar.some((k) => altinda(b.host, k))) ekle("kisaltilmis");
  if (ucretsiz_barindirma.some((k) => altinda(b.host, k))) ekle("ucretsiz_barindirma");
  if (b.sifresiz) ekle("sifresiz");
  if (!bulgular.length) ekle("taninmayan");
  return { ...b, alan, resmi, bulgular };
}

// ---------- Sonuç ----------

const PUAN = { guclu: 3, zayif: 1, bilgi: 0 };
export const SONUCLAR = ["belirti-yok", "supheli", "tehlikeli"];
const doldur = (s, b) => s.replace(/\{(\w+)\}/g, (_, k) => b[k] ?? "");

/**
 * @param {string} metin  Yapıştırılan mesaj
 * @param {object} veri   {kaliplar, kurumlar, baglanti, uyarilar}
 * @returns {{sonuc: string, bulgular: object[], baglantilar: object[], oneriler: string[]}}
 */
export function kontrolEt(metin, veri) {
  metin = metin.slice(0, EN_FAZLA_HARF);
  const baglantilar = baglantilariBul(metin, veri.baglanti).map((b) => baglantiyiIncele(b, veri));
  // Adresin içindeki kelimeler mesajın sözü sayılmasın diye bağlantıların yerine boşluk konur.
  let sozler = metin;
  for (const b of baglantilar) sozler = sozler.slice(0, b.bas) + " ".repeat(b.son - b.bas) + sozler.slice(b.son);
  const kelimeler = kelimelereBol(sozler);
  const uyariCumleleri = new Set();
  for (const c of new Set(kelimeler.map((k) => k.cumle))) {
    if (veri.uyarilar.liste.some((u) => ifadeBul(kelimeler.filter((k) => k.cumle === c), u))) uyariCumleleri.add(c);
  }
  const uyarisiz = kelimeler.filter((k) => !uyariCumleleri.has(k.cumle));
  const yabanci = baglantilar.some((b) => !b.resmi);

  let bulgular = [];
  for (const kalip of veri.kaliplar) {
    for (const kural of kalip.kurallar) {
      if (kural.baglanti === "yabanci" && !yabanci) continue;
      const nerede = kural.uyari_cumlesini_sayma ? uyarisiz : kelimeler;
      const yerler = kural.hepsi.map((grup) => { for (const i of grup) { const y = ifadeBul(nerede, i); if (y) return y; } return null; });
      if (yerler.some((y) => !y)) continue;
      bulgular.push({ kimlik: kural.id, seviye: kural.seviye, baslik: kalip.ad, neden: kural.neden, yerler, yedek: Boolean(kalip.yedek), oneri: kalip.ne_yapmali });
    }
  }
  for (const b of baglantilar) {
    for (const f of b.bulgular) {
      const n = veri.baglanti.nedenler[f.tur];
      if (bulgular.some((x) => x.kimlik === f.tur && x.neden === doldur(n.metin, f))) continue;
      bulgular.push({ kimlik: f.tur, seviye: n.seviye, baslik: "Bağlantı", neden: doldur(n.metin, f), yerler: [{ bas: b.bas, son: b.son }] });
    }
  }
  // Belirgin bir hikâye bulunduysa genel uyarılar aynı şeyi tekrar etmesin.
  if (bulgular.some((b) => b.seviye === "guclu")) bulgular = bulgular.filter((b) => !b.yedek);
  const oneriler = [...new Set(bulgular.map((b) => b.oneri).filter(Boolean))];
  bulgular.sort((a, b) => PUAN[b.seviye] - PUAN[a.seviye]);
  const puan = bulgular.reduce((t, b) => t + PUAN[b.seviye], 0);
  return { sonuc: puan >= 3 ? "tehlikeli" : puan >= 1 ? "supheli" : "belirti-yok", bulgular, baglantilar, oneriler };
}
