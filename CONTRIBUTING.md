# Katkı

## Kod bilmeden örnek ekle

GitHub'da **Issues → New issue → Örnek mesaj ekle** formunu doldur. Gerisini biz yaparız.

**Göndermeden önce kişisel her şeyi değiştir:**

- İsim, telefon, IBAN, T.C. kimlik ve kart numarasını sil ya da uydur.
- Bağlantının sonunu `.example` yap. Örnek: `https://ptt-teslimat.example/guncelle`. Çalışan zararlı bağlantı koyma.
- Kurum adları kalabilir.

## Örneği dosyaya kendin ekle

`ornekler/dolandiricilik.json` dosyasına bir satır:

```json
{"kalip":"kargo","metin":"Paketiniz teslim edilemedi, adresinizi güncelleyin: https://kargo-adres.example"}
```

Yanlış alarm veren normal bir mesajsa `ornekler/normal.json` dosyasına:

```json
{"metin":"Kargonuz dağıtıma çıkmıştır."}
```

Araç örneği henüz doğru bilemiyorsa satıra `"bilinen_eksik": true` ekle. Test bozulmaz, yapılacak iş olarak listede kalır.

## Kural ekle ya da düzelt

Kurallar `veri/kaliplar/` içinde. Bir kural şöyle:

```json
{
  "id": "kargo-adres-baglanti",
  "seviye": "guclu",
  "baglanti": "yabanci",
  "hepsi": [
    ["kargo", "paket", "gönderi"],
    ["adres eksik", "teslim edilemedi"]
  ],
  "neden": "Kargo bahanesiyle seni bir bağlantıya götürüyor."
}
```

- **`hepsi`**: Her gruptan en az bir ifade mesajda geçmeli.
- **İfadeler kelime başına bakar**: `paket` yazınca "paketiniz" de tutar. Birebir olsun istersen sonuna `!` koy: `eft!`. Para miktarı için `{tutar}` yaz.
- **`seviye`**: `guclu` tek başına "tehlikeli" yapar. `zayif` "şüpheli" yapar, üç tanesi "tehlikeli" olur. `bilgi` sonucu değiştirmez.
- **`baglanti`**: `yabanci` yalnız mesajda tanınmayan bir bağlantı varsa çalışır. `farketmez` her zaman çalışır.
- **`neden`**: Kullanıcının okuyacağı cümle. Kısa ve sade yaz.

Yeni konu açıyorsan dosyanın adını `veri/dizin.json` listesine de ekle.

**Her kural için en az bir dolandırıcılık örneği, bir de ona benzeyen normal mesaj ekle.** Normal mesajda alarm vermek, bir dolandırıcılığı kaçırmak kadar kötü: insanlar uyarıya inanmayı bırakır.

## Kurum adresi ekle

`veri/kurumlar.json` dosyasına ekle. Adresi arama sonucundan ya da mesajdan alma, kurumun kendi sayfasını açıp doğrula. `kontrol` alanına tarihi ve nasıl baktığını yaz.

## Göndermeden önce

```
npm test
npm run olc
```

Testler geçmeli, normal mesajlarda yeni yanlış alarm çıkmamalı.
