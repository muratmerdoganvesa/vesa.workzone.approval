# Vesa Onay Merkezi

WorkZone platformu için şirket içi onay süreçleri micro frontend modülü.

## Geliştirme

```bash
npm install
npm start
```

Port: **8084** — Shell `modules-remote.json` içinde `approval` kaydı ile eşleşir.

## Özellikler

- Sol panel: bekleyen / onaylanan / reddedilen / gönderilen onay listesi
- Sağ panel: seçili kaydın detayı, onay geçmişi timeline, onay/red aksiyonları
- Support Server API: `ApproveItems`, `WorkFlow/Contiune`, `WorkFlowItem`, `WorkFlowDefination`

## Route

- Shell: `/approval`
- Hash: `#/approval/inbox`
