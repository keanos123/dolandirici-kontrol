# Bu mesaj gerçek mi?

SMS'i yapıştırıyorsun, sahte gibi duran yerlerini çizip nedenini söylüyor.

https://keanos123.github.io/dolandirici-kontrol/

Sahte kargo, banka, e-Devlet, trafik cezası, iş ilanı, "anne numaram değişti" gibi mesajlara bakıyor. Linkte de kurum taklidi var mı diye kontrol ediyor.

Mesaj hiçbir yere gitmiyor, her şey tarayıcıda çalışıyor. Link açılmıyor, sadece nasıl yazıldığına bakılıyor.

## Neyi yapamıyor

Sabit kurallarla çalışıyor. Bilmediği bir numara gelirse kaçırır, şu an yeni mesajların çoğunu da kaçırıyor. "Bir şey bulamadım" derse mesaj güvenli demek değil.

Yakalayamadığı örnekler `ornekler/` içinde `bilinen_eksik` diye duruyor.

## Çalıştırmak için

Node 22 lazım.

```
npm run basla
```

http://localhost:8080 adresinde açılır. Testler `npm test`.

Kurallar `veri/kaliplar/` içinde, kurumların gerçek adresleri `veri/kurumlar.json` dosyasında.

## Mesaj ekle

Sana böyle bir mesaj geldiyse [buradan ekleyebilirsin](https://github.com/keanos123/dolandirici-kontrol/issues/new/choose), kod bilmen gerekmiyor. İsmini, numaranı, IBAN'ını sil.

Kural eklemek istersen `veri/kaliplar/` içindeki dosyalardan birine bakıp aynı şekilde yaz. `ornekler/` içine de bir sahte, bir normal mesaj koy, sonra `npm test`.

MIT lisansı.
