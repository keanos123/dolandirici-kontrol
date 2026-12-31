// Örnek mesajlarda kaçını yakaladığını ve kaç normal mesaja boşuna alarm verdiğini yazar.
import { kontrolEt } from "../kaynak/kontrol.js";
import { veriyiOku, ornekler } from "./veri-oku.js";
const veri = veriyiOku();
for (const [ad, dolandirici] of [["dolandiricilik", true], ["normal", false]]) {
  const liste = ornekler(ad).map((o) => ({ ...o, r: kontrolEt(o.metin, veri) }));
  const say = (s) => liste.filter((o) => o.r.sonuc === s).length;
  console.log(`\n${ad}: ${liste.length} örnek | tehlikeli ${say("tehlikeli")}, şüpheli ${say("supheli")}, belirti yok ${say("belirti-yok")}`);
  for (const o of liste.filter((o) => dolandirici === (o.r.sonuc === "belirti-yok")))
    console.log(`  ${dolandirici ? "KAÇTI" : "YANLIŞ ALARM"} [${o.r.sonuc}] ${o.metin}\n      ${o.r.bulgular.map((b) => b.kimlik).join(", ")}`);
}
console.log("\nBu sayılar yalnız depodaki örnekler içindir, gerçek hayattaki başarıyı göstermez: kuralların çoğu bu örneklere bakılarak yazıldı.");
