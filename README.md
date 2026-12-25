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

- Üst çubuk: durum sekmeleri, arama, filtreler (istendiğinde açılır), yenile
- Sol: sade onay listesi; 7 günden uzun bekleyenler kırmızı
- Sağ: detay, onay geçmişi, altta sabit onayla / reddet
- Telefonda liste ve detay ayrı ekran olarak açılır
- Yanıt vermeyen kaynak ekranda bildirilir; diğerleri listelenmeye devam eder

## Sağlayıcı yönetimi

`#/approval/providers` — yalnız `Approvals:AdminEmails` kullanıcıları (üst çubuktaki katman simgesi). Sağlayıcı ekleme, JSON eşleme ve örnek yanıtla deneme.

## Route

- Shell: `/approval`
- Hash: `#/approval/inbox`
