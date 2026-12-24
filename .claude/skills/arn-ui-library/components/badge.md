# badge (`ArnBadge`)

<!-- En fazla 150 satır. Kurallar: ../rules/component-files.md. Karar: ../decisions/2026-11.md "ArnBadge uygulaması", ../decisions/2026-12.md "Badge indicator". -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | `arn-badge` (statik), `a[arnBadge]` (link) |
| Entry point | `@arn-ng/ui/badge` (`ArnBadge`, tipler `ArnSeverity`, `ArnBadgeVariant`) |
| Görünüm | `severity`: `primary` (varsayılan), `secondary`, `success`, `info`, `warning`, `destructive`; `variant`: `solid` (varsayılan), `soft`, `outline` |
| Tür | element + attribute, tek `@Component` (iki seçici, tek sınıf; sarmalayıcı yok) |
| Sınıf adları | `ArnBadge`; CSS `.arn-badge`, öznitelikler `data-severity`, `data-variant`, `data-count`, `data-dot`, `data-indicator`, `data-hidden`, `data-loading`; iç sınıflar `.arn-badge-count`, `.arn-badge-dot`, `.arn-badge-label`, `.arn-badge-spinner` |
| Dosya yolları | `projects/ui/badge/src/badge.ts`, `badge.html`, `badge.css`, `badge.types.ts`, `badge.spec.ts`, `badge.indicator.spec.ts`, `badge.color-tokens.spec.ts`, `badge.contrast.spec.ts`, `badge.defaults.spec.ts` |

## 2. Mimari ve CDK

- **Neden tek sınıf, iki seçici:** iki yüz de aynı host'u boyar; `<a>` gerçek link kalır (`href`, `routerLink`, orta tık native). `rules/architecture.md`'deki "directive `Arn<Ad>Directive` + element `Arn<Ad>`" adlandırması sarmalayıcılı iki yüz içindir; badge'de sarmalayıcı yok (karar).
- **Şablon** (`badge.html`): `loading` ise spinner svg; sonra kipe göre biri: dot (`.arn-badge-dot` + `label` varsa gizli `.arn-badge-label`), count (`.arn-badge-count` span'inde `text()`: boşluksuz metin düğümü), içerik (`<ng-content />`). Kip önceliği: `dot` > `count` > içerik.
- **Indicator:** `indicator` girdisi `data-indicator` yazar; nokta host'un `::before`'udur (`content: ''`), şablona düğüm eklenmez, `:empty` gizlemesi bozulmaz. Öznitelik yalnız içerik kipinde ve `loading` değilken yazılır (§5 tablosu). `defaults`'ta yok.
- **Config:** `ɵinjectArnDefault('badge', 'severity', this.severity)` → `data-severity`, `'variant'` → `data-variant`; girdi > `defaults.badge.*` > `'primary'` / `'solid'` ([config-defaults.md](config-defaults.md)). İki girdi de varsayılansız, verilmezse `undefined` döner. `size` / `density` yok, global `size` badge'i etkilemez; sabit metin yok, `messages` alt başlığı yok.
- **Core iç export'ları:** `ɵdevWarn`, `ɵdisabledLink` (devre dışı link; ArnButton ile ortak, [config.md](config.md) §7), `ɵinjectArnDefault` (`severity` / `variant` için bileşen varsayılanı; [config-defaults.md](config-defaults.md)).
- **Köşe rozeti:** host `arnButtonBadge` özniteliğini taşıyorsa constructor'da `Renderer2` ile `aria-hidden="true"` yazılır (bağlama değil: bağlama tüketicinin kendi `aria-hidden`'ını da silerdi). Badge button'u import etmez; yerleşim ArnButton'ın `[arnButtonBadge]` CSS'idir.
- CDK parçası yok (etkileşimsiz; link native).

## 3. Token'lar

Hiçbir `--arn-badge-*` tanımlanmaz, yedekle okunur ([../rules/component-css.md](../rules/component-css.md)); seçiciler `@layer arn.components` içinde ve `:where()`'li. Yeni global token yok.

| Ad | Yedek | Not |
|---|---|---|
| `--arn-badge-height` | `calc(var(--arn-spacing) * 5 + var(--arn-border-width) * 2)` (22px) | `min-inline-size` de bu: tek hane daire |
| `--arn-badge-padding-inline` | `calc(var(--arn-spacing) * 2)`; count kipinde `* 1.5` | |
| `--arn-badge-font-size` | `var(--arn-text-xs)` | `font-weight-medium`, `line-height: 1` |
| `--arn-badge-icon-size` / `-gap` | `calc(var(--arn-spacing) * 3)` / `var(--arn-spacing)` | Yansıtılan `<svg>` ve spinner |
| `--arn-badge-radius` | `var(--arn-radius-full)` | |
| `--arn-badge-dot-size` | `calc(var(--arn-spacing) * 2)` | |
| `--arn-badge-indicator-size` | `calc(var(--arn-spacing) * 1.5)` (6px) | Hale 2px (`currentcolor` %25) ve 2px boşluk sabit |
| `--arn-badge-color` | elemanın tek rengi: her variant'ı ve dot'u boyar | Solid için `-fg` ayrıca verilir |
| `--arn-badge-bg` / `-fg` / `-border-color` / `-bg-hover` | genel, her severity ve variant'ı (dot dahil) ezer | `bg-hover` yalnız `a` |
| `--arn-badge-<severity>-<color \| bg \| fg \| bg-hover>` (24) | [tokens-severity.md](tokens-severity.md) | `color` dışındakiler yalnız solid |
| `--arn-badge-outline-<bg \| border-color \| bg-hover>`, `--arn-badge-soft-border-color` (4) | [tokens-severity.md](tokens-severity.md) | |
| `--arn-badge-ring-color` | `--arn-ring`; success, info, warning, destructive kendi rengi | Kenarlık da bu renge döner |
| `--arn-badge-spinner-duration` | `1s`; reduced-motion'da `× 3` | |

Renkler, öncelik tablosu, türetme formülleri, dot kuralı ve `--_arn-badge-*` iç değişkenleri: [tokens-severity.md](tokens-severity.md). `color-mix()` içinde `light-dark()` için [button.md](button.md) §7.

## 4. Override rehberi

- **Global:** `:root { --arn-badge-radius: …; }` ya da anlamlı token.
- **Yalnız bir severity:** `:root { --arn-badge-success-color: …; }` ya da yalnız solid için `--arn-badge-secondary-bg`; genel token onu ezer.
- **Yalnız bir variant:** `:root { --arn-badge-soft-border-color: transparent; }`. Tek birleşim: `[data-severity='…'][data-variant='…']`.
- **Container:** `.toolbar { --arn-badge-height: 1.25rem; }` (host'ta tanım yok, içteki her rozet izler).
- **Tek örnek:** tek sınıf (`.profile { --arn-badge-color: light-dark(…, …); --arn-badge-fg: light-dark(…, …); }`, docs "Your own class"); katmansız olduğu için kazanır (kütüphane `arn.components`'ta). Yazılmayan her şey (yükseklik, radius, hover) kütüphaneden kalır.

## 5. Davranış ve a11y

| Tuş | Davranış |
|---|---|
| Tab | `<arn-badge>` odak almaz; `a[arnBadge]` alır, devre dışıysa atlanır |
| Enter | Yalnız `a[arnBadge]`: gider (native) |

- **Sayaç:** `count` 0 → `data-hidden` (gizli), `showZero` "0" gösterir; `count > max` → `"{max}+"` (varsayılan 99). Geçersiz `count` (negatif, kesirli) gizli, `max < 1` → 99; ikisi de `ɵdevWarn`. Rakam düz `String`; RTL'de "99+" tarayıcıda "+99" görünür (kabul, karar).
- **Duyuru yok:** `aria-live` yok, girdi de yok. Köşe rozeti `aria-hidden` olduğu için içindeki live bölge zaten konuşmazdı; tüketici CDK `LiveAnnouncer` ile anlamlı cümleyi duyurur (docs Accessibility).
- **Dot:** metinsiz; adı `label` (görsel gizli span, yalnız dot kipinde). `label` yoksa ve köşe rozeti değilse `ɵdevWarn`. İç `.arn-badge-dot` span'i host'u `:empty` olmaktan çıkarır (ArnButton'ın `:empty` gizlemesi).
- **Indicator:** metnin başında (RTL'de sağda) 6px `currentcolor` nokta; her severity × variant'ta ve linkte, yükseklik değişmez. Süstür, erişilebilir ada girmez; durumu metin söyler.

| `indicator` ile birlikte | Sonuç |
|---|---|
| `dot` | yok sayılır, `ɵdevWarn` |
| `count` | yok sayılır, `ɵdevWarn` |
| `loading` | yerini spinner alır, bitince döner; uyarı yok |
| ikon | ikisi de çizilir (docs: birini seç) |
| boş içerik | rozet gizli kalır |

- **Gizlilik kendi kuralında:** `:where(.arn-badge[data-hidden])` ve `:where(.arn-badge:empty)` → `display: none`; ArnButton'ın `:empty` kuralıyla aynı özgüllükte olduğundan yükleme sırasına bırakılmadı. `hidden` özniteliği kullanılmaz (yazarın `display`'i ezer).
- **Yüklenme:** `loading` spinner'ı başa koyar, `.arn-badge-spinner + svg` gizlenir (başlangıç ikonu), yazı kalır, `aria-busy="true"`. Dot'ta yok sayılır ve uyarır.
- **Link:** hover yalnız `@media (hover: hover)`; `:focus-visible` 3px `box-shadow` halka + kenarlık halka rengi + forced-colors için saydam `outline`. `:active` yok, tap highlight açık kalır.
- **Devre dışı link:** `aria-disabled="true"`, `ɵdisabledLink` (tabindex −1 sakla / geri yükle, capture tıklama ve orta tık (`auxclick` button 1) iptali; sağ tık geçer), opaklık 0.5, hover yok. Sınır: sağ tık menüsündeki "Yeni sekmede aç" engellenemez ([button.md](button.md) §5). `<arn-badge disabled>` etkisiz, `ɵdevWarn`.
- **Kontrast:** en düşük değerler [tokens-severity.md](tokens-severity.md) §7'de, bütün tablo `badge.contrast.spec.ts`'te. Renk metin olarak (`--arn-background` / `--arn-card`, koyu): destructive 6.84/6.19, success 11.15/10.09, warning 11.53/10.43, info 7.51/6.79 (açıkta solid dolguyla aynı). Halka ≥3:1. Devre dışı muaf (1.4.3).
- **Kontrast, indicator** (`badge.indicator.spec.ts`, bütün birleşimler, link hover dahil): dolguya karşı en düşük 4.63 (koyu `--arn-card`, destructive soft hover), kendi halesine karşı en düşük 3.01 (açık, destructive outline) ve 3.04 (koyu, warning solid).
- **Durum yalnız renkle anlatılmaz** (WCAG 1.4.1): rozet metni ya da dot `label`'ı durumu söyler (docs Severity ve Accessibility notu).

## 6. Form uyumu

Yok.

## 7. Kısıtlar ve kararlar

- **"Bitti" tanımından sapma:** tek boyut, density yok. Badge kontrol değil (hedef alanı yok, 24px tabanı gerekmez); `--arn-control-*` kullanılmaz.
- **shadcn sapmaları** (new-york-v4 `badge.tsx`, 2026-11-19): tek `variant` yerine `severity` ve `variant`; `ghost` / `link` yok (link = `a[arnBadge]`); `soft` stili ve `success` / `info` / `warning` renkleri (shadcn'de yok); hover formülleri (shadcn `/90` alfa ve outline `accent`); focus halkası tam renk (shadcn `ring/50`); sabit yükseklik 22px (shadcn yükseklik vermez, `py-0.5` + `text-xs` aynı 22px'i verir); count kipinde dar dolgu (6px; shadcn'de sayaç yok); dot, indicator, count, loading bizim eklerimiz; `aria-invalid` stili yok.
- **Başlangıç ikonu sınırı:** CSS metin düğümünü görmez; yalnız sonda ikonu olan rozette loading o ikonu gizler (spec kilitli, docs notu).
- **Sonda spinner yok:** `loading` yalnız başta spinner gösterir; sonda konum 0.1.0 sonrasına ertelendi (ROADMAP "Ertelenenler").
- **Uyarılar yalnız ilk render'da** (`afterNextRender` + `isPlatformBrowser`); sonradan geçersizleşen değer sessizce gizlenir.
- **İç içe etkileşim:** düğme içinde `a[arnBadge]` geçersiz HTML; yalnız docs notu.
- **Yönlü ikon:** RTL aynalama tüketicinin işi (`.arn-rtl-mirror`).

## 8. Testler

- `badge.spec.ts` (64): seçiciler, severity ve variant renkleri, dört tonda koyu dolgu %60 ve hue korunur, dört tonun halkası, 22px / 8px / 12px / tam radius, tek hane daire, density etkisiz, token (host'ta tanım yok, container, eleman, tek sınıf), sayaç (0, `showZero`, max, 99+, statik öznitelik, geçersiz → uyarı), dot (8px, `:empty` değil, gizli label, uyarı, köşede uyarı yok), köşe `aria-hidden`, ikon (12px, gap, iki yan, RTL aynalama), loading (spinner, `aria-busy`, başlangıç ikonu, sonda ikon sınırı, reduced-motion 3s CDP `Emulation.setEmulatedMedia`, dot'ta yok sayma), link (hover yalnız `<a>`, outline `--arn-muted`, halka ve kenarlık, Tab elemanı atlar), devre dışı link (aria, tabindex, `(click)`, `RouterLink`, gerçek orta tık izlenmez, hover yok, elemanda uyarı), axe dört mod (bütün birleşimler) + devre dışı link iki temada, SSR.
- `badge.indicator.spec.ts` (17): görünüm, yükseklik (36 rozet), yer LTR/RTL, token, birleşim tablosu, ad, axe, kontrast ≥3:1.
- `badge.color-tokens.spec.ts` (185): [button.md](button.md) §8'deki kalıp, 28 token; ayrıca dot kuralları. Button içindeki rozete renk sızmadığını `button.spec.ts` sınar. 8-bit piksel (`testing/pixel.ts`).
- `badge.contrast.spec.ts` (247): 6 severity × 3 variant × iki tema × (`--arn-background`, `--arn-card`) normal ve link hover (CDP gerçek fare), dot ≥3:1, halkalar ≥3:1, dört ton metin olarak ≥4.5, devre dışı muafiyet + opaklık.
- `button.spec.ts` sonundaki "ArnButton with an ArnBadge in the badge slot" (4): köşe yerleşimi + `aria-hidden` + axe, 0 gizli / dot görünür iki stil sırasında, rozet iconOnly adı sayılmaz, köşe dot'u uyarmaz.
- `badge.defaults.spec.ts` (8): `defaults.badge` severity ve variant kökte, bölümde, `setDefaults`; bölüm `size`'ı badge'i değiştirmez (kontrol); bölüm varsayılanı `provideArn`'ı yener.
- Not: Tab testleri önce `window.focus()` + `document.body.focus()` ister (test çerçevesi odakta değilse Tab dışarı gider).
- Boşluk: Firefox / WebKit, gerçek ekran okuyucu.

## 9. Bağlantılar

- Kod: `projects/ui/badge/src/`, `projects/ui/core/src/a11y/disabled-link.ts`
- Doküman sayfası: `/badge` (`projects/docs/src/app/pages/badge/`)
