# Bu mesaj gerçek mi?

Gelen SMS'i ya da bağlantıyı yapıştırırsın, sayfa dolandırıcılık belirtisi arar. Bulursa mesajın neresinde olduğunu işaretler ve nedenini Türkçe yazar.

**Dene:** https://keanos123.github.io/dolandirici-kontrol/

Üç sonuç var:

| Sonuç | Anlamı |
|---|---|
| Tehlikeli görünüyor | Bilinen bir dolandırıcılık kalıbına uyuyor |
| Şüpheli | Kesin değil ama dikkat etmen gereken bir şey var |
| Belirti bulamadım | Kurallardan hiçbiri uymadı. **Güvenli demek değildir.** |

Sayfa hiçbir mesaja "güvenli" demez.

## Yazdığın mesaja ne oluyor

- Kontrol tarayıcının içinde yapılır, mesaj hiçbir yere gönderilmez.
- Sayfanın başka sitelere bağlanması `index.html` içindeki güvenlik kuralıyla (CSP) kapalıdır.
- Mesajdaki bağlantı açılmaz, yalnız yazılışına bakılır.
- Çerez, sayaç ve kayıt yok.

## Neye bakıyor

- **Hikâye:** sahte kargo, banka, e-Devlet, trafik cezası, iade, iş ilanı, "numaram değişti", kod isteme, ödül, yatırım.
- **Bağlantı:** kurum adını taklit eden adres, tek harfi değiştirilmiş adres, benzer görünen yabancı harf, kısaltılmış bağlantı, uygulama dosyası.

## Sınırları

- Yalnız kurallarda yazılı kalıpları tanır. Yeni bir hikâyeyi büyük ihtimalle kaçırır.
- Bilinen kaçaklar ve yanlış alarmlar örnek dosyalarında `bilinen_eksik` diye işaretli. Listeyi görmek için `npm run olc`.
- O komutun verdiği oran gerçek hayattaki başarı değildir, çünkü kurallar o örneklere bakılarak yazıldı.
- Kurum listesinde olmayan bir adres kötü demek değildir, yalnız tanınmıyor demektir.

## Bilgisayarında çalıştır

[Node.js](https://nodejs.org) 22 ya da üstü yeter, başka paket gerekmez.

```
npm run basla
```

Sonra `http://localhost:8080` adresini aç.

```
npm test
npm run olc
```

## Dosyalar

| Yer | İçinde ne var |
|---|---|
| `veri/kaliplar/` | Dolandırıcılık hikâyeleri, her konu ayrı dosya |
| `veri/kurumlar.json` | Kurumların kendi adresleri ve nasıl doğrulandıkları |
| `veri/baglanti.json` | Kısaltıcılar ve bağlantı uyarılarının metinleri |
| `ornekler/` | Testlerin kullandığı kurmaca mesajlar |
| `kaynak/kontrol.js` | Kontrolü yapan kod |
| `kaynak/uygulama.js` | Sayfanın kodu |

## Katkı

Kod bilmen gerekmez. Sana gelen bir dolandırıcılık mesajını örnek olarak eklemek en büyük yardım: [CONTRIBUTING.md](CONTRIBUTING.md)

## Lisans

[MIT](LICENSE)
