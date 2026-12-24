# tokens (tema ve global token'lar)

<!-- En fazla 150 satır. Boyut (xs-xl) ve density token'ları ayrı dosyada: tokens-sizes.md -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | Yok (CSS dosyası) |
| Entry point | `@arn-ng/ui/theme.css` (JS entry point değil; `exports`'ta `style` + `default` koşulu) |
| Tür | ortak yapı |
| Sınıf adları | CSS: `.dark`, `.light`, `.arn-rtl-mirror`, `.arn-overlay-host(-<katman>)`, `.arn-overlay-backdrop(-<katman>)`, `.arn-ripple-container`, `.arn-ripple-wave` |
| Dosya yolları | `projects/ui/theme.css`, `projects/ui/testing/theme.spec.ts` |

Tüketici bir kez ekler: `@import '@arn-ng/ui/theme.css';` (veya `angular.json` `styles`). Dosya token, `color-scheme` ve üç token dışı kural grubu içerir: ripple sınıfları ([ripple.md](ripple.md)), isteğe bağlı yardımcı sınıf `.arn-rtl-mirror:dir(rtl) { scale: -1 1; }` (yön bildiren ikonları RTL'de aynalar: [config-direction.md](config-direction.md)) ve overlay katmanlarının z-index kuralları ([overlay.md](overlay.md)); `body` dahil hiçbir elemanı boyamaz.

## 2. Mimari

- **Katmanlar:** ham (palet) → anlamlı, ikisi de `:root`'ta. Bileşen katmanı (`--arn-<bileşen>-<özellik>`) burada DEĞİL, bileşenin kendi stil dosyasında durur ve anlamlı token'a bağlanır.
- **Paketleme:** `projects/ui/ng-package.json` `assets` → `dist/ui/theme.css`; `projects/ui/package.json` `exports["./theme.css"]`. Kaynak proje kökünde durur çünkü `node_modules/@arn-ng/ui` workspace symlink'i kaynağı gösterir; aynı göreli yol kaynakta da `dist`'te de geçerli olur.
- **Dark mode:** her anlamlı renk `light-dark(açık, koyu)`. `:root { color-scheme: light dark }` sistem tercihini izler; `.dark { color-scheme: dark }`, `.light { color-scheme: light }` zorlar. `light-dark()` kullanıldığı elemanda çözülür, bu yüzden sınıflar iç içe çalışır ve native kontroller/scrollbar da uyar.
- **Öncelik:** en yakın `.dark` / `.light` sınıfı > sistem tercihi.

## 3. Token'lar

### Ham (palet)

Kaynak: Tailwind neutral / red / green / amber / blue. Yazım Stylelint'e göre (`oklch(L% C Hdeg)`); shadcn `oklch(0.985 0 0)` yazar, değer aynıdır.

| Ad | L | Ad | L |
|---|---|---|---|
| `--arn-white` | 100% | `--arn-neutral-500` | 55.6% |
| `--arn-black` | 0% | | |
| `--arn-neutral-50` | 98.5% | `--arn-neutral-600` | 43.9% |
| `--arn-neutral-100` | 97% | `--arn-neutral-700` | 37.1% |
| `--arn-neutral-200` | 92.2% | `--arn-neutral-800` | 26.9% |
| `--arn-neutral-300` | 87% | `--arn-neutral-900` | 20.5% |
| `--arn-neutral-400` | 70.8% | `--arn-neutral-950` | 14.5% |

`--arn-red-400`: `oklch(70.4% 0.191 22.216deg)`, `--arn-red-600`: `oklch(57.7% 0.245 27.325deg)`. Durum renkleri: `--arn-green-400` `oklch(79.2% 0.209 151.711deg)`, `-700` `oklch(52.7% 0.154 150.069deg)`; `--arn-amber-400` `oklch(82.8% 0.189 84.429deg)`, `-700` `oklch(55.5% 0.163 48.998deg)`; `--arn-blue-400` `oklch(70.7% 0.165 254.624deg)`, `-600` `oklch(54.6% 0.245 262.881deg)`. Neutral'da C ve H sıfırdır.

### Anlamlı: renk

shadcn karşılığı: aynı ad, `--arn-` öneksiz (`--arn-primary` ↔ `--primary`).

| Ad | Açık | Koyu |
|---|---|---|
| `--arn-background` | white | neutral-950 |
| `--arn-foreground` | neutral-950 | neutral-50 |
| `--arn-card`, `--arn-popover` | white | neutral-900 |
| `--arn-card-foreground`, `--arn-popover-foreground` | neutral-950 | neutral-50 |
| `--arn-primary` | neutral-900 | neutral-200 |
| `--arn-primary-foreground` | neutral-50 | neutral-900 |
| `--arn-secondary`, `--arn-muted`, `--arn-accent` | neutral-100 | neutral-800 |
| `--arn-secondary-foreground`, `--arn-accent-foreground` | neutral-900 | neutral-50 |
| `--arn-muted-foreground` | neutral-500 | neutral-400 |
| `--arn-destructive` | red-600 | red-400 |
| `--arn-destructive-foreground` | white | white (güncel shadcn'de yok, §7) |
| `--arn-success` / `--arn-warning` / `--arn-info` | green-700 / amber-700 / blue-600 | green-400 / amber-400 / blue-400 (shadcn'de yok, §7) |
| `--arn-success-foreground`, `-warning-`, `-info-` | white | white |
| `--arn-border` | neutral-200 | `oklch(100% 0 0deg / 10%)` |
| `--arn-input` | `oklch(65% 0 0deg)` (shadcn neutral-200'den sapma, §7) | `oklch(100% 0 0deg / 40%)` |
| `--arn-ring` | neutral-500 (shadcn neutral-400'den sapma, §7) | neutral-500 |

### Anlamlı: ölçek

| Ad | Varsayılan | Not |
|---|---|---|
| `--arn-radius` | `0.625rem` | Taban |
| `--arn-radius-sm` / `-md` / `-lg` | taban × 0.6 / 0.8 / 1 | shadcn çarpanları |
| `--arn-radius-xl` / `-2xl` / `-3xl` / `-4xl` | taban × 1.4 / 1.8 / 2.2 / 2.6 | Adımlar yalnızca global (`:root`) değişir; tüketici CSS'i için yardımcı, bileşenler kullanmaz |
| `--arn-radius-full` | `9999px` | Sabit (türetilmez): bileşende ve container'da güvenli; button `round` |
| `--arn-shadow-xs` | `0 1px 2px 0` + `--arn-black` %5 | shadcn `shadow-xs`; button `outline` |
| `--arn-shadow-md` | `0 4px 6px -1px` ve `0 2px 4px -2px` + `--arn-black` %10 | shadcn `shadow-md`; select paneli. Koyuda gölge zayıftır, paneli kenarlığı (`--arn-border`) ayırır |
| `--arn-font-sans` | `ui-sans-serif, system-ui, sans-serif` + emoji fontları | shadcn font dayatmaz |
| `--arn-font-mono` | `ui-monospace, 'SFMono-Regular', 'Menlo'…` | |
| `--arn-text-xs` / `-sm` / `-base` / `-lg` / `-xl` | 0.75 / 0.875 / 1 / 1.125 / 1.25rem | Her biri için `--arn-text-<adım>-line-height` var |
| `--arn-font-weight-normal` / `-medium` / `-semibold` | 400 / 500 / 600 | |
| `--arn-spacing` | `0.25rem` | Bileşen `calc(var(--arn-spacing) * n)` yazar |
| `--arn-border-width` | `1px` | |
| `--arn-ring-width` | `3px` | shadcn focus ring kalınlığı |

### Anlamlı: overlay katmanları

| Ad | Varsayılan | Not |
|---|---|---|
| `--arn-z-dropdown` / `-popover` / `-modal` / `-toast` / `-tooltip` | 1000 / 1100 / 1200 / 1300 / 1400 | Sabit tamsayı. Overlay'lerin kendi aralarındaki sıra; `ArnOverlayService` katman sınıfını host ve backdrop'a yazar ([overlay.md](overlay.md)) |
| `--arn-z-overlay` | 1000 | Overlay container'ın sayfaya göre z-index'i (CDK değeri); katmansız `:where(.cdk-overlay-container)` okur, tüketicinin katmansız kuralı onu yener (decisions 2026-12 "Overlay container z-index") |

### Ripple

Bileşen token'ı olmalarına rağmen `:root`'tadır (directive'in stil dosyası yok); ayrıntı [ripple.md](ripple.md).

| Ad | Varsayılan | Not |
|---|---|---|
| `--arn-ripple-color` | `color-mix(in oklab, currentcolor 12%, transparent)` | `currentcolor` kullanıldığı elemanda çözülür: metin rengini izler, dark mode ayarı gerekmez |
| `--arn-ripple-duration` | `450ms` | Düz `ms` / `s` değeri olmalı |
| `--arn-ripple-easing` | `cubic-bezier(0, 0, 0.2, 1)` | |

`--arn-radius-sm` ve `--arn-text-sm` ölçeğin adımıdır; bileşen boyutu (`size="sm"`) DEĞİLDİR. Boyut (`--arn-control-*`) ve density (`--arn-density`) token'ları: [tokens-sizes.md](tokens-sizes.md).

## 4. Override rehberi

Tüketicinin kuralı `theme.css` import'undan SONRA gelmelidir (aynı özgüllük, sıra belirler).

- **Global:** `:root { --arn-primary: light-dark(oklch(…), oklch(…)); --arn-radius: 0.5rem; }`
- **Yalnızca koyu:** `.dark { --arn-primary: oklch(…); }` Bu yalnızca sınıfla zorlanan koyuyu etkiler; sistem tercihiyle gelen koyuyu da kapsamak için `light-dark()` kullan.
- **Container:** `.panel { --arn-primary: …; }` anlamlı token'ı o alt ağaçta değiştirir.
- **Tek örnek:** bileşen token'ı ile (bileşenin referans dosyasına bak).
- **TypeScript'ten:** `provideArnTheme(defineArnPreset(…))` (`@arn-ng/ui/theme`) aynı token'ları `@layer arn.preset`'te `:root`'a yazar: `arn.theme`'i yener, katmansız CSS'e yenilir ([theme-preset.md](theme-preset.md)).
- **Sayfayı boyamak:** `body { background: var(--arn-background); color: var(--arn-foreground); font-family: var(--arn-font-sans); }` (örnek: `projects/docs/src/styles.css`).

**Tuzak (türetilmiş token'lar):** `var()` tanımlandığı elemanda (`:root`) çözülür. Bu yüzden bir container'da `--arn-radius` veya `--arn-neutral-900` değiştirmek, ondan türeyen `--arn-radius-sm` veya `--arn-primary`'yi DEĞİŞTİRMEZ. Tabanı `:root`'ta değiştir ya da container'da türetilmiş token'ı doğrudan yaz. (`light-dark()` bu kuralın dışındadır; kullanıldığı elemanda çözülür.) Spec bu davranışı sabitler. Bileşenler bu tuzağa düşmez: bileşen token'ını tanımlamaz, özellik onu tabandan kurulan bir yedekle okur (`border-radius: var(--arn-button-radius, calc(var(--arn-radius) * 0.8))`) ve yedek bileşenin host'unda çözülür ([../rules/component-css.md](../rules/component-css.md), örüntü: [tokens-sizes.md](tokens-sizes.md) §2, [karar](../decisions/2026-11.md) "ArnButton uygulaması" (2)); container'da `--arn-radius` değiştirmek bileşenleri etkiler.

## 5. Davranış ve a11y

Kontrast: `foreground`/`background`, `primary-foreground`/`primary` ve `muted-foreground`/`background` çiftleri shadcn değerleridir. Durum renkleri (açık / koyu, beyaz yazı; koyuda dolgu %60 zemine karışır): success 4.94/4.91, warning 5.05/4.80, info 5.26/6.49; metin olarak `--arn-background` üstünde 4.94/11.15, 5.05/11.53, 5.26/7.51 ([badge.md](badge.md) §5). Odak halkası `--arn-ring` iki temada da arka plana karşı en az 3:1 (WCAG 1.4.11): açıkta beyaz üstünde ≈4.7:1, koyuda neutral-950 üstünde ≈4.2:1. Kontrol kenarlığı `--arn-input` iki temada `--arn-background` ve `--arn-card`'a karşı en az 3:1: açıkta ≈3.23:1, koyuda ≈3.77:1 (950) / ≈3.82:1 (900); koyu değer yarı saydam, spec zemine sRGB'de karıştırıp hesaplar. Oranları paylaşımlı test helper'ı hesaplar (`projects/ui/testing/contrast.ts`: kromatik ve alfalı oklch, gamut dışı kanal kırpılır; [karar](../decisions/2026-11.md)). `--arn-border` dekoratiftir, kapsam dışı; bileşen spec'lerindeki axe testi `theme.css` yüklüyken koşar (`angular.json` → ui `test-build.options.styles`).

## 6. Form uyumu

Yok.

## 7. Kısıtlar ve kararlar

- **shadcn'den sapmalar:** (1) dark mode `.dark` bloğunda yeniden tanımlama yerine `light-dark()`; gerekçe: değerler tek yerde, iç içe tema ve sistem tercihi bedava. (2) `.light` sınıfı eklendi. (3) oklch yazımı (yüzde ve `deg`); gerekçe: Stylelint kuralı kapatmamak. (4) `--arn-` öneki. (5) `--arn-ring` açık temada neutral-500 (shadcn neutral-400): neutral-400 beyaz üstünde ≈2.6:1, WCAG 1.4.11'in 3:1'inin altında; koyu tema shadcn'deki gibi neutral-500. (6) `--arn-input` açıkta `oklch(65% 0 0deg)`, koyuda beyaz %40 (shadcn neutral-200 / beyaz %15: ≈1.26:1 / ≈1.47:1); neutral-500 değil, odakta kenarlık rengi halkadan ayrı kalsın diye. (7) `--arn-destructive-foreground` (güncel shadcn'de yok; shadcn button `text-white` yazar): iki temada white; koyu button dolgusunu `--arn-background`'la karıştırarak koyulaştırır (red-400 üstünde beyaz 2.89:1). Button ile geldi, birlikte `--arn-black`, `--arn-shadow-xs`, `--arn-radius-full` ([button.md](button.md)). Karar: [decisions/2026-11.md](../decisions/2026-11.md). (8) `--arn-success` / `-warning` / `-info` ve beyaz `-foreground`'ları (shadcn'de yok): yalnız badge varyantları kullanır, button'da yok ([karar](../decisions/2026-12.md) "Durum renkleri").
- **Eklenmeyenler:** `chart-*`, `sidebar-*` (ilgili bileşen yok; iki resmi shadcn kaynağı chart için farklı değer veriyor). İhtiyaç duyan bileşenle ayrı karar.
- **Nötr hue'su ve karışım:** palet nötrleri `oklch(L 0 0deg)` yazılır; üç motor da bu hue'yu `color-mix(in oklch, …)`'te 0° olarak karıştırır, kromatik renk 0°'ye kayardı (koyu %60 yeşil kahverengiye, mavi mora). Bu yüzden kütüphanenin bütün karışımları `in oklab` (hue yok, nötrle karışımda renk tonunu korur); `in oklch` Stylelint'te yasak. Nötr hue'su artık sonucu etkilemez, `none` yazımı gerekmez ([karar](../decisions/2026-12.md) "Renk karışımı oklab").
- **Tarayıcı tabanı:** `light-dark()` → Chrome 123, Safari 17.5; Firefox tabanı 121, `:has()` (input-group, [../decisions/2026-12.md](../decisions/2026-12.md)). Fallback yok ([../SKILL.md](../SKILL.md) hedef tarayıcı).
- `sideEffects: false` kaldı; CSS, `styles` veya CSS `@import` ile eklenir, JS'ten import edilmez.
- Font adları büyük harf içeriyorsa tırnaklanır (Stylelint `value-keyword-case`); `-apple-system`/`BlinkMacSystemFont` yerine `system-ui`.
- Docs'ta `@import url('…')` yazımı Stylelint `import-notation` gereğidir.

## 8. Testler

`projects/ui/testing/theme.spec.ts`: tüm anlamlı token'lar tanımlı; `--arn-black`, `--arn-destructive-foreground` ve üç durum `-foreground`'u iki temada white, durum renkleri paletin doğru adımı, `color-mix(in oklab, …)` nötrle karışımda renkli primary ve dört tonun hue'sunu korur (oklch'te yeşil >30° kayar; üç motor), `--arn-radius-full` tabanı izlemez, `--arn-shadow-xs`; overlay katman token'ları artan tamsayı ve katman sınıfı tek başına etkisiz; `--arn-z-overlay` 1000 ve sağlayıcısız durumda preset elemanı yok; ripple token'ları ve iki ripple sınıfı; sınıfsız durumda sistem tercihi; `.dark` / `.light` zorlaması; odak halkası iki temada neutral-500 ve arka plana karşı ≥3:1; iç içe sınıflar; radius ölçeği ve türetilmiş token tuzağı; boyut ve density testleri [tokens-sizes.md](tokens-sizes.md) §8'de. Paketlenmiş hali `local-package-test.md` akışıyla sınandı (2026-10: tüketici `@import` + `ng build`). Boşluk: gerçek tarayıcıda otomatik görsel karşılaştırma yok (`/theming` sayfası elle bakmaya yarar: [docs-site-pages-guides.md](../../arn-docs-site/components/docs-site-pages-guides.md)).

## 9. Bağlantılar

- Kod: `projects/ui/theme.css`, `projects/ui/ng-package.json`, `projects/ui/package.json`
- Devamı: [tokens-sizes.md](tokens-sizes.md) (boyut ve density)
- Kaynaklar: https://ui.shadcn.com/docs/theming , https://ui.shadcn.com/r/colors/neutral.json , Tailwind `packages/tailwindcss/theme.css`
- Doküman sayfası: `/theming` ("The theme file", "Color tokens", "Dark mode", "Overriding tokens"; [docs-site-pages-guides.md](../../arn-docs-site/components/docs-site-pages-guides.md))
