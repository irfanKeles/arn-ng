# badge (`ArnBadge`)

<!-- En fazla 150 satır. Kurallar: ../rules/component-files.md. Karar: ../decisions/2026-11.md "ArnBadge uygulaması". -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | `arn-badge` (statik), `a[arnBadge]` (link) |
| Entry point | `@arn-ng/ui/badge` (`ArnBadge`, tip `ArnBadgeVariant`: `default`, `secondary`, `destructive`, `success`, `warning`, `info`, `outline`) |
| Tür | element + attribute, tek `@Component` (iki seçici, tek sınıf; sarmalayıcı yok) |
| Sınıf adları | `ArnBadge`; CSS `.arn-badge`, öznitelikler `data-variant`, `data-count`, `data-dot`, `data-hidden`, `data-loading`; iç sınıflar `.arn-badge-count`, `.arn-badge-dot`, `.arn-badge-label`, `.arn-badge-spinner` |
| Dosya yolları | `projects/ui/badge/src/badge.ts`, `badge.html`, `badge.css`, `badge.types.ts`, `badge.spec.ts`, `badge.contrast.spec.ts` |

## 2. Mimari ve CDK

- **Neden tek sınıf, iki seçici:** iki yüz de aynı host'u boyar; `<a>` gerçek link kalır (`href`, `routerLink`, orta tık native). `rules/architecture.md`'deki "directive `Arn<Ad>Directive` + element `Arn<Ad>`" adlandırması sarmalayıcılı iki yüz içindir; badge'de sarmalayıcı yok (karar).
- **Şablon** (`badge.html`): `loading` ise spinner svg; sonra kipe göre biri: dot (`.arn-badge-dot` + `label` varsa gizli `.arn-badge-label`), count (`.arn-badge-count` span'inde `text()`: boşluksuz metin düğümü), içerik (`<ng-content />`). Kip önceliği: `dot` > `count` > içerik.
- **Config:** yalnız `ɵinjectArnDefault('badge', 'variant', this.variant)` → `data-variant`; girdi > `defaults.badge.variant` > `'default'` ([config-defaults.md](config-defaults.md)). `variant` girdisi varsayılansız, verilmezse `variant()` `undefined` döner. `size` / `density` yok, global `size` badge'i etkilemez; sabit metin yok, `messages` alt başlığı yok.
- **Core iç export'ları:** `ɵdevWarn`, `ɵdisabledLink` (devre dışı link; ArnButton ile ortak, [config.md](config.md) §7), `ɵinjectArnDefault` (`variant` için bileşen varsayılanı; [config-defaults.md](config-defaults.md)).
- **Köşe rozeti:** host `arnButtonBadge` özniteliğini taşıyorsa constructor'da `Renderer2` ile `aria-hidden="true"` yazılır (bağlama değil: bağlama tüketicinin kendi `aria-hidden`'ını da silerdi). Badge button'u import etmez; yerleşim ArnButton'ın `[arnButtonBadge]` CSS'idir.
- CDK parçası yok (etkileşimsiz; link native).

## 3. Token'lar

Hiçbiri tanımlanmaz, yedekle okunur ([../rules/styling.md](../rules/styling.md)); seçiciler `@layer arn.components` içinde ve `:where()`'li. Yeni global token yok. Renkte öncelik: genel > varyant > kütüphane değeri (decisions 2026-12 "Varyant token'ları").

| Ad | Yedek | Not |
|---|---|---|
| `--arn-badge-height` | `calc(var(--arn-spacing) * 5 + var(--arn-border-width) * 2)` (22px) | `min-inline-size` de bu: tek hane daire |
| `--arn-badge-padding-inline` | `calc(var(--arn-spacing) * 2)`; count kipinde `* 1.5` | |
| `--arn-badge-font-size` | `var(--arn-text-xs)` | `font-weight-medium`, `line-height: 1` |
| `--arn-badge-icon-size` / `-gap` | `calc(var(--arn-spacing) * 3)` / `var(--arn-spacing)` | Yansıtılan `<svg>` ve spinner |
| `--arn-badge-radius` | `var(--arn-radius-full)` | |
| `--arn-badge-dot-size` | `calc(var(--arn-spacing) * 2)` | |
| `--arn-badge-bg` / `-fg` / `-border-color` / `-bg-hover` | genel, her varyantı (dot dahil) ezer; yedek `--arn-badge-<varyant>-<özellik>` | `bg-hover` yalnız `a` |
| `--arn-badge-<varyant>-<özellik>` (28: 7 varyant × aynı dört özellik) | kütüphane değeri, aşağıdaki tablo | |
| `--arn-badge-ring-color` | `--arn-ring`; destructive ve durum varyantları `--arn-<varyant>` | Kenarlık da bu renge döner |
| `--arn-badge-spinner-duration` | `1s`; reduced-motion'da `× 3` | |

Varyant token'larının yedekleri (`FILL` = `var(--arn-badge-bg, var(--arn-badge-<v>-bg, <bg>))`):

| Varyant | bg | fg | border-color | bg-hover (link) | Dot |
|---|---|---|---|---|---|
| default | `--arn-primary` | `--arn-primary-foreground` | `transparent` | `mix(FILL 85%, background)` | bg'yi okur |
| secondary | `--arn-secondary` | `--arn-secondary-foreground` | `transparent` | `mix(FILL 85%, foreground)` | okumaz: `--arn-muted-foreground` |
| destructive, success, warning, info (`X`) | `light-dark(X, mix(X 60%, background))` | `--arn-X-foreground` | `transparent` | `light-dark(mix(FILL 92%, black), mix(FILL 83.3333%, background))` | bg'yi okur, yedek düz `--arn-X` |
| outline | `transparent` | `--arn-foreground` | `--arn-border` | `--arn-muted` (türemez) | bg ve border-color'ı okumaz: halka `--arn-muted-foreground` |

- `mix` = `color-mix(in oklab, …)` ([karar](../decisions/2026-12.md) "Renk karışımı oklab"). Secondary ve outline dot yalnız genel token'ları okur (3:1). `X` varyantlarının `FILL`'i her temada ayrı yazılır ([button.md](button.md) §3).
- Durum varyantları ([karar](../decisions/2026-12.md) "Durum renkleri"): her biri kendi `[data-variant]` seçicisinde (normal, dot, hover, focus), yalnız kendi anlamlı ve varyant token'ını okur; iç değişken yok. Pastel görünüm ve yazılı rozette nokta sonraki iş, aynı varyant token'larına bağlanır.
- `color-mix()` içinde `light-dark()`: anlamlı renkler üzerinden bütün `color-mix()`'li renklerde var; güncel üç motorda çalışıyor, taban sürümlerde ölçülmedi ([button.md](button.md) §7).

## 4. Override rehberi

- **Global:** `:root { --arn-badge-radius: …; }` ya da anlamlı token.
- **Yalnız bir varyant:** `:root { --arn-badge-secondary-bg: …; }`; genel `--arn-badge-bg` onu ezer.
- **Container:** `.toolbar { --arn-badge-height: 1.25rem; }` (host'ta tanım yok, içteki her rozet izler).
- **Tek örnek:** tek sınıf (`.brand { --arn-badge-bg: …; }` ya da doğrudan `background`); katmansız olduğu için kazanır (kütüphane `arn.components`'ta). Dolgulu varyantta link hover'ı verilen dolgudan türer.

## 5. Davranış ve a11y

| Tuş | Davranış |
|---|---|
| Tab | `<arn-badge>` odak almaz; `a[arnBadge]` alır, devre dışıysa atlanır |
| Enter | Yalnız `a[arnBadge]`: gider (native) |

- **Sayaç:** `count` 0 → `data-hidden` (gizli), `showZero` "0" gösterir; `count > max` → `"{max}+"` (varsayılan 99). Geçersiz `count` (negatif, kesirli) gizli, `max < 1` → 99; ikisi de `ɵdevWarn`. Rakam düz `String`; RTL'de "99+" tarayıcıda "+99" görünür (kabul, karar).
- **Duyuru yok:** `aria-live` yok, girdi de yok. Köşe rozeti `aria-hidden` olduğu için içindeki live bölge zaten konuşmazdı; tüketici CDK `LiveAnnouncer` ile anlamlı cümleyi duyurur (docs Accessibility).
- **Dot:** metinsiz; adı `label` (görsel gizli span, yalnız dot kipinde). `label` yoksa ve köşe rozeti değilse `ɵdevWarn`. İç `.arn-badge-dot` span'i host'u `:empty` olmaktan çıkarır (ArnButton'ın `:empty` gizlemesi).
- **Gizlilik kendi kuralında:** `:where(.arn-badge[data-hidden])` ve `:where(.arn-badge:empty)` → `display: none`; ArnButton'ın `:empty` kuralıyla aynı özgüllükte olduğundan yükleme sırasına bırakılmadı. `hidden` özniteliği kullanılmaz (yazarın `display`'i ezer).
- **Yüklenme:** `loading` spinner'ı başa koyar, `.arn-badge-spinner + svg` gizlenir (başlangıç ikonu), yazı kalır, `aria-busy="true"`. Dot'ta yok sayılır ve uyarır.
- **Link:** hover yalnız `@media (hover: hover)`; `:focus-visible` 3px `box-shadow` halka + kenarlık halka rengi + forced-colors için saydam `outline`. `:active` yok, tap highlight açık kalır.
- **Devre dışı link:** `aria-disabled="true"`, `ɵdisabledLink` (tabindex −1 sakla / geri yükle, capture tıklama ve orta tık (`auxclick` button 1) iptali; sağ tık geçer), opaklık 0.5, hover yok. Sınır: sağ tık menüsündeki "Yeni sekmede aç" engellenemez ([button.md](button.md) §5). `<arn-badge disabled>` etkisiz, `ɵdevWarn`.
- **Kontrast** (kütüphane renkleri, paylaşımlı helper, açık / koyu): normal `--arn-background` üstünde default 17.16/14.22, secondary 16.42/14.48, destructive 4.76/6.92, success 4.94/4.91, warning 5.05/4.80, info 5.26/6.49, outline 19.79/18.96 (`--arn-card`'da yalnız outline koyu 17.16). Link hover: default 11.96/9.77, secondary 11.19/9.73, destructive 5.75/8.71, success 5.95/6.53, warning 6.07/6.41, info 6.30/8.25, outline 18.15/14.48. Dot zemine: default 17.91/15.72, secondary ve outline 4.73/7.63, destructive 4.76/6.84, success 4.94/11.15, warning 5.05/11.53, info 5.26/7.51. Renk metin olarak (`--arn-background` / `--arn-card`, koyu): destructive 6.84/6.19, success 11.15/10.09, warning 11.53/10.43, info 7.51/6.79 (açıkta dolguyla aynı). Halka ≥3:1. Devre dışı muaf (1.4.3).
- **Durum yalnız renkle anlatılmaz** (WCAG 1.4.1): rozet metni ya da dot `label`'ı durumu söyler (docs Variants ve Accessibility notu).

## 6. Form uyumu

Yok.

## 7. Kısıtlar ve kararlar

- **"Bitti" tanımından sapma:** tek boyut, density yok. Badge kontrol değil (hedef alanı yok, 24px tabanı gerekmez); `--arn-control-*` kullanılmaz.
- **shadcn sapmaları** (new-york-v4 `badge.tsx`, 2026-11-19): `ghost` / `link` varyantı yok (link = `a[arnBadge]`); hover formülleri (shadcn `/90` alfa ve outline `accent`); `success` / `warning` / `info` varyantları (shadcn'de yok); focus halkası tam renk (shadcn `ring/50`); sabit yükseklik 22px (shadcn yükseklik vermez, `py-0.5` + `text-xs` aynı 22px'i verir); count kipinde dar dolgu (6px; shadcn'de sayaç yok); dot, count, loading bizim eklerimiz; `aria-invalid` stili yok.
- **Başlangıç ikonu sınırı:** CSS metin düğümünü görmez; yalnız sonda ikonu olan rozette loading o ikonu gizler (spec kilitli, docs notu).
- **Sonda spinner yok:** `loading` yalnız başta spinner gösterir; sonda konum 0.1.0 sonrasına ertelendi (ROADMAP "Ertelenenler").
- **Uyarılar yalnız ilk render'da** (`afterNextRender` + `isPlatformBrowser`); sonradan geçersizleşen değer sessizce gizlenir.
- **İç içe etkileşim:** düğme içinde `a[arnBadge]` geçersiz HTML; yalnız docs notu.
- **Yönlü ikon:** RTL aynalama tüketicinin işi (`.arn-rtl-mirror`).

## 8. Testler

- `badge.spec.ts` (64): seçiciler, varyant renkleri (7), dört tonda koyu dolgu %60 ve hue korunur, dört tonun halkası, 22px / 8px / 12px / tam radius, tek hane daire, density etkisiz, token (host'ta tanım yok, container, eleman, tek sınıf), sayaç (0, `showZero`, max, 99+, statik öznitelik, geçersiz → uyarı), dot (8px, `:empty` değil, gizli label, uyarı, köşede uyarı yok), köşe `aria-hidden`, ikon (12px, gap, iki yan, RTL aynalama), loading (spinner, `aria-busy`, başlangıç ikonu, sonda ikon sınırı, reduced-motion 3s CDP `Emulation.setEmulatedMedia`, dot'ta yok sayma), link (hover yalnız `<a>`, outline `--arn-muted`, halka ve kenarlık, Tab elemanı atlar), devre dışı link (aria, tabindex, `(click)`, `RouterLink`, gerçek orta tık izlenmez, hover yok, elemanda uyarı), axe dört mod (7 varyant) + devre dışı link iki temada, SSR.
- `badge.variant-tokens.spec.ts` (91): token yokken 7 varyant × iki tema rozet, link, link hover ve dot kütüphane ifadesine eşit; `:root`'ta tek varyant; genel token varyantı ezer; link hover varyant ve genel bg'den türer, durum token'ı kazanır; outline türemez; dot kuralları; 28 token'ın her biri okunur. 8-bit piksel (`testing/pixel.ts`).
- `badge.contrast.spec.ts` (85): 7 varyant × 2 tema × (`--arn-background`, `--arn-card`) normal, link hover (CDP gerçek fare), dot ≥3:1, beş halka ≥3:1, dört ton metin olarak ≥4.5 (iki zemin), devre dışı muafiyet + opaklık.
- `button.spec.ts` sonundaki "ArnButton with an ArnBadge in the badge slot" (4): köşe yerleşimi + `aria-hidden` + axe, 0 gizli / dot görünür iki stil sırasında, rozet iconOnly adı sayılmaz, köşe dot'u uyarmaz.
- `badge.defaults.spec.ts` (8): `defaults.badge.variant` kökte, bölümde, `setDefaults`, durum varyantı; bölüm `size`'ı badge'i değiştirmez (kontrol); bölüm varsayılanı `provideArn`'ı yener.
- Not: Tab testleri önce `window.focus()` + `document.body.focus()` ister (test çerçevesi odakta değilse Tab dışarı gider).
- Boşluk: Firefox / WebKit, gerçek ekran okuyucu.

## 9. Bağlantılar

- Kod: `projects/ui/badge/src/`, `projects/ui/core/src/a11y/disabled-link.ts`
- Doküman sayfası: `/badge` (`projects/docs/src/app/pages/badge/`)
