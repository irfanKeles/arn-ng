# overlay-scroll (bağlı panelin origin'i izlemesi, `origin-hidden`)

<!-- En fazla 150 satır. overlay.md'nin devamıdır: servis, katmanlar ve preset'ler orada. -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | Yok. Tüketici hiçbir şey eklemez (`cdkScrollable` gerekmez), ayarı yok |
| Entry point | `@arn-ng/ui/core` (dışa yeni ad açılmaz) |
| Tür | ortak yapı (iç) |
| Sınıf adları | iç: `FollowOriginStrategy` (CDK `ScrollStrategy`), `sightOf`, `staysOpen`, `isInside`, `renderedAncestors` |
| Dosya yolları | `projects/ui/core/src/overlay/overlay.scroll.ts`, `overlay.sight.ts`, `overlay.focus.ts`, `overlay.tree.ts` |

Bağlı preset'lerde (`dropdown`, `popover`, `tooltip`) geçerlidir. `modal` CDK'nın `block()` stratejisini kullanır.

## 2. Nasıl çalışır

- **Dinleyici:** `document`'ta ve origin'in içinde render edildiği her shadow root'ta tek capture `scroll` dinleyicisi. `scroll` composed değildir, shadow root içindeki kap `document`'tan duyulmaz. Dinleyiciler `enable()`'da eklenir, `disable()`'da bırakılır: kapalıyken 0.
- **İzleme:** olayın hedefi origin'in atasıysa (slot ve shadow root üzerinden) `updatePosition()`. Panelin kendi içi ve sayfadaki başka kaplar ata değildir, elenir.
- **Görünürlük:** `IntersectionObserver` (`root: document`, eşik 0 ve 0,001). İkinci eşik olmadan kenara tam bitişik origin "görünür" sayılır.
- **Sticky:** gözlemci sticky başlık / sütun altını görmez. İlgili her kaydırmada origin'in en çok dokuz noktasına `elementsFromPoint` ile bakılır, ilk görünür noktada durulur. Panel içindeki sticky öğeler sayılmaz.
- **Kutusunu kaybeden origin:** `ResizeObserver`. Zaten kaydırılıp gitmiş origin'in `display: none` olmasını `IntersectionObserver` bildirmez.
- **Donma:** origin görünmezken açık kalan panel son görünür yerinde durur (`setOrigin(son dikdörtgen)`), `updatePosition()` ve pencere boyutu da onu oynatmaz; origin dönünce yeniden izler. Karar kaydırma olayında `elementsFromPoint` ile verilir. Noktalar origin'i bulamazsa (`inert`, kabından büyük) gözlemci yeniden ölçer, son söz onundur.
- **Değişiklik:** `document`'ta capture `input` / `change`; olay panelde ya da ondan açılmış arn overlay'indeyse "değişti" sayılır, kapanana kadar öyle kalır.
- Açılışta görünmeyen origin, bir kez görünene kadar kapanış başlatmaz.
- Angular zone dışında çalışır, kapanış `NgZone.run` içindedir.

## 3. Ne zaman kapanır

Neden `origin-hidden`, çıkış animasyonu beklenmez.

| Panel | Sayfa kaydı | İç kap kaydı |
|---|---|---|
| tooltip, dropdown | kapanır | kapanır |
| dropdown, odak paneldeki metin alanında (aramalı select) | açık kalır, donar (mobil klavye sayfayı kaydırabilir) | kapanır |
| popover, değiştirilmemiş (odak içeride olsa da) | kapanır | kapanır |
| popover, kullanıcı içinde değer değiştirdi | açık kalır, donar (form verisi kaybolmasın) | açık kalır, donar |

- Açık kalan panelde odak içeriden dışarı çıkar ve origin hâlâ görünmüyorsa o anda kapanır. Pencerenin odağı kaybetmesi sayılmaz.
- Panelden açılmış arn overlay'indeki odak ve değişiklik içeride sayılır. Koddan yazılan değer değişiklik değildir.
- Origin `display: none` olur ya da DOM'dan çıkarsa istisna yok, kapanır.
- Sticky altında **tamamen** kalmak görünmez sayılır, kısmen kalmak sayılmaz.
- Odak bugünkü kuralla geri verilir, ama `preventScroll` ile: kap geri zıplamaz.

## 4. Ölçüm

200 satır × 10 sütun, her satırda select, sticky başlık, production derleme, 240 kaydırma (lab `table.mjs`):

| | Chromium | Firefox | WebKit |
|---|---|---|---|
| Kapalıyken `scroll` dinleyicisi | 0 | 0 | 0 |
| Açıkken dinleyici | 1 | 1 | 1 |
| Kaydırma başına süre, ms | 0,31 | 0,33 | 0,49 |

Ortanca kare süresi önceki paketle aynı. Süreye gözlemci geri çağrıları dahil değildir. Önceki pakette 59 px kaydırınca panel 59 px geride kalıyor ve origin görünmeyince kapanmıyordu.

## 5. Bilinen sınırlar (`pointer-events` satırı dışında koddan çıkarım, ölçülmedi)

| Durum | Sonuç |
|---|---|
| Gerçek mobil klavye | Testte ölçülemez; aramalı select ile elle denenecek ([not](../backlog-notes.md#not-select)) |
| Kapalı (`closed`) shadow root'un slot'u çevresindeki kap | Görülemez, panel izlemez |
| `input` / `change` üretmeyen kontrol (tıklamayla değer seçen özel bileşen) | Değişiklik sayılmaz, popover kapanır ([not](../backlog-notes.md#not-select)) |
| Shadow root içinde elle üretilen, `composed` olmayan `change` | Duyulmaz. Native kontroller `input` da üretir, o duyulur |
| `pointer-events: none` origin | Sticky altında kaldığı anlaşılmaz, kapanmaz; donma bir kare geç başlar |
| Panelden açılan başka kütüphane overlay'indeki odak | İçeride sayılmaz |
| Sanal kaydırma satır elemanını yeniden kullanıyor | Eleman aynı kaldığı için panel yeni satıra bağlı kalır |
| Değiştirilmiş popover'da odak kaydırmadan önce dışarıdaydı | Açık kalır; odağın çıkması yalnız origin görünmezken kapatır |

## 6. Testler ve bağlantılar

- `overlay.scroll.spec.ts` (üç motor): dikey, yatay, iç içe, sayfa, RTL, modal gövdesi, shadow DOM, sticky başlık / sütun, yukarıdaki tablonun her satırı, donma, odak, dinleyici sayısı. Her koruma tek tek bozularak kırmızı görüldü.
- Ana dosya: [overlay.md](overlay.md); nedenler: [overlay-close.md](overlay-close.md)
- Karar: decisions 2026-12 "Overlay iç kaydırma", "Popover kaydırmada: değişiklik"
