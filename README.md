# Vesa Onay Merkezi

WorkZone platformu için şirket içi onay süreçleri micro frontend modülü.

Support, izin, performans, efor, form ve diğer WorkZone süreçlerinden gelen onay kayıtlarını tek kurumsal ekranda toplar. Veri kaynağı Support Server API’dir (`ApproveItems`, `WorkFlow`).

## Geliştirme

```bash
npm install
npm start
```

Port: **8084** — Shell `modules-remote.json` içinde `approval` kaydı ile eşleşir.

## Özellikler

- Durum sekmeleri: bekleyen / onaylanan / reddedilen / gönderilen
- Süreç tipi çipleri: Talep, MSP, Efor, İzin, Performans, Form, Diğer
- Filtreler: süreç tanımı, müşteri, talep no, hızlı arama
- Sol panel: süreç rozetli onay listesi, bekleme süresi, MSP / müşteri bilgisi
- Sağ panel: süreçe özel detay, kaynak modül bağlantısı, onay geçmişi, onay/red
- Support Server API: `ApproveItems`, `WorkFlow/Contiune`, `WorkFlowItem`, `WorkFlowDefination`

## Route

- Shell: `/approval`
- Hash: `#/approval/inbox`
