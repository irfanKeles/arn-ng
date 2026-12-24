# overlay-top-layer (top layer'dan açılan overlay)

<!-- En fazla 150 satır. overlay.md'nin devamıdır: z-index katmanları orada. -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | Yok, ayarı yok (`appendTo` benzeri seçenek açılmaz) |
| Entry point | `@arn-ng/ui/core`, `@arn-ng/ui/theme.css` |
| Tür | ortak yapı (iç) |
| Sınıf adları | iç: `topLayerPlace` |
| Dosya yolları | `projects/ui/core/src/overlay/overlay.top-layer.ts`, `overlay.service.ts` |

Kural: **yalnız açan eleman zaten top layer'daysa** overlay de orada açılır. Diğer her durumda CDK container'ında, `--arn-z-*` ile. Sebep: top layer z-index'ten bağımsız olarak sayfanın üstündedir; Material dialog içinden açılan panel yoksa altta kalır ve tıklanmaz.

## 2. Nasıl karar verilir

- **Açan eleman:** `origin`; yoksa açan bileşenin elemanı; o top layer'da değilse açılış anında odaklı eleman. Sonuncusu, sayfadaki bileşenin `ng-template`'i başka kütüphanenin dialog'unda gösterildiğinde gerekir.
- **Top layer'da mı:** atalarından biri `:popover-open`, `:modal` ya da `:fullscreen`. Container'ı da içeren ata (tam ekran `<html>`) sayılmaz.
- **Host nereye:**

| En yakın ata | Host'un yeri | Neden |
|---|---|---|
| Modal `<dialog>` | dialog'un içi | Dışındaki her şey inert: tıklanmaz, odak almaz |
| `popover="auto"` / `hint` | popover'ın içi | Dışına tıklama onu kapatır |
| CDK / Material / arn overlay'i, tam ekran eleman | CDK container'ı | Inert yok |

- `usePopover: true` ile açılır; global `OVERLAY_DEFAULT_CONFIG` yine verilmez.
- Sıra açılış sırasıdır. İç içe z-index yükseltmesi atlanır: backdrop burada host'un içindedir, satır içi z-index onu panelin üstüne çıkarırdı. `theme.css` aynı nedenle `.arn-overlay-host[popover] > .arn-overlay-backdrop` için `z-index: auto` yazar.

## 3. Davranış (ölçüldü, Chromium / Firefox / WebKit)

- Escape yalnız en üsttekini kapatır; native dialog'da da (`preventDefault()` dialog'un kapanmasını durdurur).
- Dialog'un boş yerine tıklamak paneli kapatır, dialog'u kapatmaz. Backdrop, odak tuzağı ve odağın geri dönüşü container'dakiyle aynıdır.
- Native dialog koddan kapatılırsa içindeki bağlı panel `origin-hidden` ile kapanır.
- Gerçek Material 22.3.5 ile lab'da: panel, aramalı panel, arn modal ve `mat-dialog-content` kaydırması üç motorda geçti.

## 4. Bilinen sınırlar

| Durum | Sonuç |
|---|---|
| Top layer'daki overlay'ler arası sıra | Açılış sırası; `--arn-z-*` işlemez |
| Shadow root içindeki modal `<dialog>` | CDK stilleri oraya ulaşmaz; panel container'da kalır ve inert olur |
| Firefox 121–124 (popover API'si yok; çıkarım, ölçülmedi) | Top layer yok: native dialog içinden açılan panel altta ve inert |
| arn modal açıkken içinde olduğu native dialog koddan kapatılır | Modal kendiliğinden kapanmaz (origin'i yok) |
| Sayfadan açılan overlay, üstte Material dialog varken | Dialog'un altında kalır (kural gereği) |

## 5. Testler ve bağlantılar

- `overlay.top-layer.spec.ts` (üç motor, gerçek fare ve klavye): Material yerine `usePopover: true` CDK overlay'i (`testing/overlay.ts` `openTopLayerDialog`). Tam ekran `<html>` yalnız seçici taklidiyle sınanır. Gerçek Material yalnız lab'da.
- Ana dosya: [overlay.md](overlay.md)
- Karar: decisions 2026-12 "Overlay top layer koşullu"
