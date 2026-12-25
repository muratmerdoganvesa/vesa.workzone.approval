# Vesa Onay Merkezi

WorkZone platformu için şirket içi onay süreçleri micro frontend modülü.

Support, izin, performans, efor, form ve diğer WorkZone süreçlerinden gelen onay kayıtlarını tek kurumsal ekranda toplar. Onay ekranı yalnız Backbone `/api/approvals` API’sini çağırır (adres: `public/api-config.json`). Her uygulama orada bir **sağlayıcı** olarak kayıtlıdır; Support hazır gelir. Sağlayıcı ekleme ve JSON eşleme: `vesa.backbone/src/Modules/Approvals/README.md`.

## Geliştirme

```bash
npm install
npm start
```

Port: **8084** — Shell `modules-remote.json` içinde `approval` kaydı ile eşleşir.

## Özellikler

- Durum sekmeleri: bekleyen / onaylanan / reddedilen / gönderilen
- Kaynak filtresi ve sağlayıcının bildirdiği süreç tipi çipleri
- Filtreler: müşteri, talep no, hızlı arama
- Sol panel: onay listesi, bekleme süresi, MSP / müşteri bilgisi
- Sağ panel: detay, kaynak uygulama bağlantısı, onay geçmişi, onay/red
- Yanıt vermeyen kaynak ekranda bildirilir; diğerleri listelenmeye devam eder

## Route

- Shell: `/approval`
- Hash: `#/approval/inbox`
