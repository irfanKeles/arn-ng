# button (`ArnButton`)

<!-- En fazla 150 satır. Kurallar: ../rules/component-files.md. Karar: ../decisions/2026-11.md "ArnButton uygulaması". -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | `button[arnButton]`, `a[arnButton]` (element yüzü yok, ROADMAP "Ertelenenler") |
| Entry point | `@arn-ng/ui/button` (`ArnButton`, tipler `ArnSeverity`, `ArnButtonVariant`) |
| Görünüm | `severity`: `primary` (varsayılan), `secondary`, `success`, `info`, `warning`, `destructive`; `variant`: `solid` (varsayılan), `outline`, `ghost`, `link` |
| Tür | directive (attribute seçicili `@Component`) |
| Sınıf adları | `ArnButton`; CSS `.arn-button`, öznitelikler `data-severity`, `data-variant`, `data-size`, `data-icon-only`, `data-round`; yuva `[arnButtonBadge]` |
| Dosya yolları | `projects/ui/button/src/button.ts`, `button.css`, `button.types.ts`, `button.spec.ts`, `button.color-tokens.spec.ts`, `button.contrast.spec.ts`, `button.defaults.spec.ts`; test yardımcısı `projects/ui/testing/pointer.ts` |

## 2. Mimari ve CDK

- **Neden `@Component`:** stil (`styleUrl`, `ViewEncapsulation.None`) ve `<ng-content>` (rozet yuvası) directive'de olmaz. Seçici attribute: native eleman kalır, `type` / `form` / `href` / `aria-*` kendiliğinden çalışır (Material'ın attribute bileşen kalıbı). ESLint `component-selector` ui'de element (kebab) + attribute (camel) kabul eder.
- Şablon `<ng-content /><ng-content select="[arnButtonBadge]" />`: sarmalayıcı eleman yok, rozet her zaman sonda.
- **`hostDirectives`:** `ArnRippleDirective`, girdiler `arnRipple: ripple`, `arnRippleColor: rippleColor`, `arnRippleCentered: rippleCentered`. Host `position: relative` (ripple ister).
- **Config:** `ɵinjectArnDefault('button', 'size', this.size)` → `data-size`; aynı çağrı `'severity'` → `data-severity` ve `'variant'` → `data-variant`. Öncelik: girdi > `defaults.button.*` > global `size` > `md` / `'primary'` / `'solid'` ([config-defaults.md](config-defaults.md)). `severity` ve `variant` girdileri varsayılansız, verilmezse `undefined` döner. `round` için config yok, `--arn-button-radius` token'ı. Density yalnız CSS (`--arn-density`). `messages` alt başlığı yok (sabit metin yok).
- CDK parçası yok: native eleman klavyeyi, odağı ve rolü kendisi taşır.
- **`ɵdevWarn`**, **`ɵdisabledLink`**, **`ɵinjectArnDefault`** (`@arn-ng/ui/core`'dan iç export'lar, [config.md](config.md) §7): adsız iconOnly uyarısı; devre dışı `<a>` davranışı (ArnBadge ile ortak); `size` / `severity` / `variant` için bileşen varsayılanı ([config-defaults.md](config-defaults.md)).

## 3. Token'lar

Bileşen token'ları HOST'TA TANIMLANMAZ, yalnız yedekli okunur (`border-radius: var(--arn-button-radius, …)`). Gerekçe ve kuralı güncellediği yer: §7. Hepsi `@layer arn.components` içinde ve `:where()`'li (özgüllük 0). Host'ta yalnız `--_arn-button-*` iç değişkenleri tanımlanır (API değil).

| Ad | Yedek (okunan değer) | Bağlı anlamlı token |
|---|---|---|
| `--arn-button-height` | `max(var(--arn-control-min-size), calc(var(--arn-control-height-<boyut>) * var(--arn-density)))` | `--arn-control-*`, `--arn-density` |
| `--arn-button-padding-inline` | `calc(var(--arn-control-padding-inline-<boyut>) * var(--arn-density))`; iconOnly'de 0 | aynı |
| `--arn-button-font-size` / `-icon-size` / `-gap` | `var(--arn-control-<özellik>-<boyut>)` (density yok) | aynı |
| `--arn-button-radius` | `calc(var(--arn-radius) * 0.8)`; round `--arn-radius-full` (token'sız) | `--arn-radius` |
| `--arn-button-color` | elemanın tek rengi: her variant'ı boyar, solid'de olduğu gibi dolgu olur; `-fg` ayrıca verilir | |
| `--arn-button-bg` / `-fg` / `-border-color` / `-bg-hover` / `-bg-active` | genel, her severity ve variant'ı ezer | |
| `--arn-button-<severity>-<color \| bg \| fg \| bg-hover \| bg-active>` (30) | [tokens-severity.md](tokens-severity.md) | `--arn-<severity>` ve `-foreground`'u |
| `--arn-button-outline-<bg \| border-color \| bg-hover \| bg-active>`, `--arn-button-ghost-<bg \| bg-hover \| bg-active>` (7) | [tokens-severity.md](tokens-severity.md) | |
| `--arn-button-ring-color` | `--arn-ring`; success, info, warning, destructive kendi rengi (severity basamağı yok, `-color`'ı izlemez) | |

Severity × variant'ın renkleri, öncelik tablosu, türetme formülleri ve `--_arn-button-*` iç değişkenleri: [tokens-severity.md](tokens-severity.md).

- Solid'de durum token'ı yoksa hover / active etkin dolgudan türer. Outline ve ghost'ta genel `-bg` hover'ı değiştirmez: `bg-hover` / `bg-active` de verilir.
- Destructive koyu: taban zaten %60 karışım; 0.6 × %83.3333 = %50, 0.6 × %66.6667 = %40. success, info ve warning aynı kalıbı izler.
- Varsayılan görünüm (primary + solid) ve eski varyantların karşılıkları main ile piksel aynı (üç motor, 2026-12-24).

Global token'lar (bu PR, `theme.css`): `--arn-black`, `--arn-destructive-foreground`, `--arn-shadow-xs` (outline), `--arn-radius-full` ([tokens.md](tokens.md)).

## 4. Override rehberi

- **Global:** `:root { --arn-button-radius: …; }` ya da anlamlı token (`--arn-primary`).
- **Yalnız bir severity:** `:root { --arn-button-success-color: …; }` (bütün variant'lar) ya da `--arn-button-secondary-bg` / `-fg` (yalnız solid). Genel token severity token'ını ezer.
- **Yalnız bir variant:** `:root { --arn-button-outline-border-color: …; }`. Tek birleşim: `[data-severity='…'][data-variant='…']` seçicisinde genel token.
- **Container:** `.toolbar { --arn-button-height: 2rem; }`: içteki her button izler (host'ta tanım olmadığı için).
- **Tek örnek:** tek sınıf yeter (`.brand { --arn-button-color: light-dark(…, …); }`, solid için `-fg` de; ya da doğrudan `background`); kütüphane `arn.components` katmanında olduğu için katmansız kural sıra ve özgüllükten bağımsız yener. Hover / active verilen renkten türer (docs "Custom colors").
- **Tuzak:** tüketicinin global reset'i (`button { … }`, `a { color: inherit }`) de kazanır. Docs bunu yaşadı: `.docs-page a` ve global `:focus-visible` `:not(.arn-button)` ile daraltıldı.

## 5. Davranış ve a11y

| Tuş | Davranış |
|---|---|
| Enter | `<button>` etkinleşir, `<a>` gider (native) |
| Space | Yalnız `<button>` (native; link tepki vermez) |
| Tab | Odak; devre dışı `<button>` ve `<a>` atlanır |

- **Odak:** `:focus-visible`'da 3px tam renk `box-shadow` (dört tonda severity rengi), kenarlık değişmez; `outline: 3px solid transparent` forced-colors içindir. %50 halo reddedildi (1.96:1 / 1.87:1).
- **Hover** yalnız `@media (hover: hover)`; **active** token tabanlı; `-webkit-tap-highlight-color: transparent`. Geçiş (`transition`) YOK (0.1.0, ertelendi).
- **Disabled `<button>`:** native `disabled` (`[attr.disabled]`); `fieldset[disabled]` içinde de `:disabled` stili.
- **Disabled `<a>`:** `aria-disabled="true"`; `ɵdisabledLink` (core): `tabindex` `effect()` + `Renderer2` ile `-1` (tüketicinin değeri saklanır, etkinleşince geri yazılır, yoksa öznitelik silinir); tıklama capture fazında `preventDefault` + `stopImmediatePropagation` (host listener şablon `(click)` ve `RouterLink`'ten SONRA kaydolduğu için geç kalıyordu). Orta tık `click` değil `auxclick` (button 1) üretir: o da capture fazında aynı şekilde iptal edilir (yeni sekme açılmaz). Sağ tık (`auxclick` button 2, `contextmenu`) dokunulmadan geçer. `href` kalır.
- **Sınır:** tarayıcının sağ tık menüsündeki "Yeni sekmede aç" engellenemez (sayfa olayı yok). WebKit (Playwright) orta tıkta sekme açmaz, linki `target`'ında izler; `auxclick` iptali onu da durdurur (decisions 2026-12 "Devre dışı linkte orta tık").
- Opaklık 0.5, `pointer-events` açık (karar).
- **iconOnly adı:** `afterNextRender` + `isPlatformBrowser`; `aria-label` / `aria-labelledby` / `title` / görünür metin (rozet ve `aria-hidden` hariç) yoksa `ɵdevWarn`. Yalnız ilk render'da bakar.
- **Kontrast** (kütüphane renkleri, `--arn-background` üstünde, açık / koyu; spec gerçek boyamayı CDP ile ölçer): solid tablosu ve en düşük değerler [tokens-severity.md](tokens-severity.md) §7'de; en düşük metin 4.76 (destructive, açık). Halka bg'ye karşı ≥3:1.
- Rozet: `inset-inline-end` + `translate: 35% -35%`, `:dir(rtl)` `-35% -35%`; hale `box-shadow 0 0 0 calc(--arn-border-width * 2) --arn-background`; `:empty` gizli (boşluk içeren eleman `:empty` değildir). Gerçek rozet `ArnBadge`'tir (`<arn-badge arnButtonBadge [count]>`, [badge.md](badge.md)): kendi `aria-hidden`'ını yazar, gizliliğini (0 sayısı) kendi kuralıyla yapar, dot iç span'iyle `:empty` olmaz; buton CSS'i değişmedi.

## 6. Form uyumu

Yok (form kontrolü değil). `type` / `form` / `name` / `value` native; varsayılan `type` YAZILMAZ (`<button>` formda submit eder, docs örnekleri `type="button"` yazar).

## 7. Kısıtlar ve kararlar

- **Token modeli sapması:** `rules/component-css.md`'nin "bileşen token'ı host'ta hesaplanır" kuralı button için güncellendi (decisions 2026-11 "ArnButton uygulaması"): host'ta tanım, container'dan gelen değeri ezerdi; yedekli okumada anlamlı token'lar yine host'ta çözülür (tokens.md §4 tuzağı oluşmaz).
- **`effect()` gerekçesi** (2026-11 sonrası `ɵdisabledLink` içinde, davranış aynı) (`rules/angular.md`): `tabindex` host binding'le yazılsaydı tüketicinin değerini siler ya da ezerdi; sakla / geri yükle için bir yan etki gerekir. Bilinen sınır: devre dışıyken tüketici `tabindex`'i değiştirirse saklanan değer bayatlar.
- **Ripple kısıtı:** `pointer-events` açık; Chromium devre dışı `<button>`'a da `pointerdown` gönderir. Ripple açıksa devre dışı button ve link basışta dalga çizer (spec kilitli). Başka bir şey olmaz.
- **`stopImmediatePropagation` sınırı:** üst elemanlardaki capture dinleyicileri yine çalışır.
- **Destructive oranları:** karışımlar `in oklab`; oklch'te nötrlerin 0° hue'su kırmızıyı kaydırıyordu (koyu normal 6.94 → 6.92). Karar ölçülen değerdir ([karar](../decisions/2026-12.md) "Renk karışımı oklab").
- **Eski varyant adları yok:** takma ad da yok; şablonda derleme hatası, config'te uyarı ve düşme. `default` → `primary` + `solid`, eski `outline` / `ghost` → `severity="secondary"` ile ([karar](../decisions/2026-12.md) "Severity ve variant").
- **Sınıf girdisi yok:** `styleClass` / `customClass` eklenmez, host class'ı yeter ([karar](../decisions/2026-12.md) "Sınıf girdisi yok").
- **shadcn sapmaları:** tek `variant` yerine `severity` ve `variant`; `success` / `info` / `warning` rengi; nötr outline / ghost için `severity="secondary"`; focus'ta kenarlık `--arn-ring`'e dönmez ve halka %50 değil tam renk; destructive koyu dolgu alfa değil `--arn-background` ile karışım, açık hover `/90` değil %92 siyah; active durumları (shadcn'de yok); `disabled:pointer-events-none` yok; outline koyuda `input/30` dolgu yerine `--arn-background`; `xl` boyutu; `destructive-foreground` token'ı.
- **`color-mix()` içinde `light-dark()`:** anlamlı renkler (`--arn-primary`, `--arn-secondary`, `--arn-accent`, `--arn-destructive`, `--arn-background`) `light-dark()` ile tanımlı; `var()` açılınca bütün `color-mix()`'li renklerde iç içe kullanım var (main'de de; tüketicinin `light-dark()` token'ı da aynı yoldan girer). css-color-5 #9555'te geçerli sayıldı; güncel üç motorda çalışıyor, Chrome 123 / Firefox 121 / Safari 17.5 tabanında ölçülmedi ([backlog-notes.md](../backlog-notes.md#doğrulama-bekleyenler), 0.1.0 öncesi zorunlu).
- Reddedilen: `<arn-button>` (ertelendi), `[ripple]`'ı disabled'da kapatmak (host directive girdisi içeriden ezilemez; `pointerdown`'ı durdurmak tüketicinin dinleyicilerini bozardı).

## 8. Testler

- `button.spec.ts` (70, son 4'ü rozet): seçici, severity, variant, 1px kenarlık ve eşit yükseklik, beş boyut (px), density (compact, 24px tabanı, iç içe), config önceliği ve canlı değişim, token override (container, eleman, tek sınıf `:where`), host'ta token tanımı yok, iconOnly / round, ad uyarısı, disabled `<button>` (static, `fieldset`, gerçek basışta `:active` yok), disabled `<a>` (aria, tabindex döngüsü, `(click)` / ata / `RouterLink` durur, gerçek orta tık izlenmez: `testing/pointer.ts` `middleClickLink`), ripple alias'ları ve kısıt, rozet (LTR / RTL / boş), RTL, odak halkası (`userEvent.tab`), tap highlight, axe dört mod + disabled linkler iki temada, SSR.
- `button.spec.ts` sonu (ayrı describe): gerçek `ArnBadge` köşede (yerleşim, `aria-hidden`, iki stil sırasında 0 gizli / dot görünür, ad sayılmaz).
- `button.color-tokens.spec.ts` (243): token yokken 6 × 4 × iki tema kütüphane ifadesine eşit; `-color` tek başına her birleşimi boyar, `-bg` ile hover dolgudan türer; `-X-color` anlamlı rengin yerine geçer (koyuda %60), genel `-color` onu yener; öncelik tablosunun her satırı; secondary nötr kalır; 37 token'ın her biri okunur ve yalnız kendi eksenini değiştirir. 8-bit piksel (`testing/pixel.ts`).
- `button.contrast.spec.ts` (157): 6 severity × 4 variant × normal / hover / active × iki tema, `(hover: hover)`, halka ≥3:1. Hover ve active gerçek fare girdisiyle (`testing/pointer.ts`, CDP `Input.dispatchMouseEvent`).
- `button.defaults.spec.ts` (14): `defaults.button` önceliği (kök, bölüm, iç içe, `setDefaults`), kontrol iddiaları, geçersiz değer → global size; `round` girdisi ile `--arn-button-radius: var(--arn-radius-full)` hesaplanan stil eşitliği (`iconOnly` ile de).
- Boşluk: Firefox / WebKit (ROADMAP), gerçek dokunmatik cihaz.

## 9. Bağlantılar

- Kod: `projects/ui/button/src/`, `projects/ui/theme.css`
- Doküman sayfası: `/button` (`projects/docs/src/app/pages/button/`)
