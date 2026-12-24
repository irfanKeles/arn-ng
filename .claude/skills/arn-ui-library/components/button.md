# button (`ArnButton`)

<!-- En fazla 150 satır. Kurallar: ../rules/component-files.md. Karar: ../decisions/2026-11.md "ArnButton uygulaması". -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | `button[arnButton]`, `a[arnButton]` (element yüzü yok, ROADMAP "Ertelenenler") |
| Entry point | `@arn-ng/ui/button` (`ArnButton`, tip `ArnButtonVariant`) |
| Tür | directive (attribute seçicili `@Component`) |
| Sınıf adları | `ArnButton`; CSS `.arn-button`, öznitelikler `data-variant`, `data-size`, `data-icon-only`, `data-round`; yuva `[arnButtonBadge]` |
| Dosya yolları | `projects/ui/button/src/button.ts`, `button.css`, `button.types.ts`, `button.spec.ts`, `button.contrast.spec.ts`; test yardımcısı `projects/ui/testing/pointer.ts` |

## 2. Mimari ve CDK

- **Neden `@Component`:** stil (`styleUrl`, `ViewEncapsulation.None`) ve `<ng-content>` (rozet yuvası) directive'de olmaz. Seçici attribute: native eleman kalır, `type` / `form` / `href` / `aria-*` kendiliğinden çalışır (Material'ın attribute bileşen kalıbı). ESLint `component-selector` ui'de element (kebab) + attribute (camel) kabul eder.
- Şablon `<ng-content /><ng-content select="[arnButtonBadge]" />`: sarmalayıcı eleman yok, rozet her zaman sonda.
- **`hostDirectives`:** `ArnRippleDirective`, girdiler `arnRipple: ripple`, `arnRippleColor: rippleColor`, `arnRippleCentered: rippleCentered`. Host `position: relative` (ripple ister).
- **Config:** `ɵinjectArnDefault('button', 'size', this.size)` → `data-size`, `ɵinjectArnDefault('button', 'variant', this.variant)` → `data-variant`. Öncelik: girdi > `defaults.button.*` > global `size` > `md` / `'default'` ([config-defaults.md](config-defaults.md)). `variant` girdisi varsayılansız, verilmezse `variant()` `undefined` döner. `round` için config yok, `--arn-button-radius` token'ı. Density yalnız CSS (`--arn-density`). `messages` alt başlığı yok (sabit metin yok).
- CDK parçası yok: native eleman klavyeyi, odağı ve rolü kendisi taşır.
- **`ɵdevWarn`**, **`ɵdisabledLink`**, **`ɵinjectArnDefault`** (`@arn-ng/ui/core`'dan iç export'lar, [config.md](config.md) §7): adsız iconOnly uyarısı; devre dışı `<a>` davranışı (ArnBadge ile ortak); `size` / `variant` için bileşen varsayılanı ([config-defaults.md](config-defaults.md)).

## 3. Token'lar

Bileşen token'ları HOST'TA TANIMLANMAZ, yalnız yedekli okunur (`background: var(--arn-button-bg, var(--arn-button-secondary-bg, var(--arn-secondary)))`). Gerekçe ve kuralı güncellediği yer: §7. Hepsi `@layer arn.components` içinde ve `:where()`'li (özgüllük 0). Renkte öncelik: genel > varyant > kütüphane değeri (decisions 2026-12 "Varyant token'ları").

| Ad | Yedek (okunan değer) | Bağlı anlamlı token |
|---|---|---|
| `--arn-button-height` | `max(var(--arn-control-min-size), calc(var(--arn-control-height-<boyut>) * var(--arn-density)))` | `--arn-control-*`, `--arn-density` |
| `--arn-button-padding-inline` | `calc(var(--arn-control-padding-inline-<boyut>) * var(--arn-density))`; iconOnly'de 0 | aynı |
| `--arn-button-font-size` / `-icon-size` / `-gap` | `var(--arn-control-<özellik>-<boyut>)` (density yok) | aynı |
| `--arn-button-radius` | `calc(var(--arn-radius) * 0.8)`; round `--arn-radius-full` (token'sız) | `--arn-radius` |
| `--arn-button-bg` / `-fg` / `-border-color` / `-bg-hover` / `-bg-active` | genel, her varyantı ezer; yedek `--arn-button-<varyant>-<özellik>` | |
| `--arn-button-<varyant>-<özellik>` (30: 6 varyant × aynı beş özellik) | kütüphane değeri, aşağıdaki tablo | |
| `--arn-button-ring-color` | `--arn-ring`; destructive `--arn-destructive` (varyant basamağı yok) | |

Varyant token'larının yedekleri (`FILL` = etkin dolgu `var(--arn-button-bg, var(--arn-button-<v>-bg, <bg>))`):

| Varyant | bg | fg | border-color | bg-hover | bg-active |
|---|---|---|---|---|---|
| default | `--arn-primary` | `--arn-primary-foreground` | `transparent` | `mix(FILL 90%, transparent)` | `mix(FILL 80%, transparent)` |
| secondary | `--arn-secondary` | `--arn-secondary-foreground` | `transparent` | `mix(FILL 80%, transparent)` | `mix(FILL, secondary-fg 10%)` |
| destructive | `light-dark(destructive, mix(destructive 60%, background))` | `--arn-destructive-foreground` | `transparent` | `light-dark(mix(FILL 92%, black), mix(FILL 83.3333%, background))` | aynı, %84 / %66.6667 |
| outline | `--arn-background` | `--arn-foreground` (hover / active `--arn-accent-foreground`) | `--arn-border` | `--arn-accent` | `mix(accent, accent-fg 10%)` |
| ghost | `transparent` | outline gibi | `transparent` | `--arn-accent` | outline gibi |
| link | `transparent` | `--arn-primary` | `transparent` | `transparent` | `transparent` |

- Dolgulu varyantta (default, secondary, destructive) durum token'ı yoksa hover / active etkin dolgudan türer; karışım ortağı ve yüzde kütüphanenin. outline, ghost, link türemez: dolguyu değiştiren `bg-hover` / `bg-active`'i de verir.
- Destructive koyu: taban zaten %60 karışım; 0.6 × %83.3333 = %50, 0.6 × %66.6667 = %40. Token yokken 8-bit piksel main ile aynı (üç motor, 204 değer, 2026-12).
- Destructive `FILL`'i her temada o temanın kütüphane değeriyle ayrı yazılır. `color-mix()` içindeki `light-dark()` için §7.

Global token'lar (bu PR, `theme.css`): `--arn-black`, `--arn-destructive-foreground`, `--arn-shadow-xs` (outline), `--arn-radius-full` ([tokens.md](tokens.md)).

## 4. Override rehberi

- **Global:** `:root { --arn-button-radius: …; }` ya da anlamlı token (`--arn-primary`).
- **Yalnız bir varyant:** `:root { --arn-button-secondary-bg: …; --arn-button-secondary-fg: …; }`; genel token (`--arn-button-bg`) varyant token'ını ezer.
- **Container:** `.toolbar { --arn-button-height: 2rem; }`: içteki her button izler (host'ta tanım olmadığı için).
- **Tek örnek:** tek sınıf yeter (`.brand { --arn-button-bg: …; }` ya da doğrudan `background`); kütüphane `arn.components` katmanında olduğu için katmansız kural sıra ve özgüllükten bağımsız yener. Dolgulu varyantta hover / active verilen dolgudan türer (docs "Custom colors").
- **Tuzak:** tüketicinin global reset'i (`button { … }`, `a { color: inherit }`) de kazanır. Docs bunu yaşadı: `.docs-page a` ve global `:focus-visible` `:not(.arn-button)` ile daraltıldı.

## 5. Davranış ve a11y

| Tuş | Davranış |
|---|---|
| Enter | `<button>` etkinleşir, `<a>` gider (native) |
| Space | Yalnız `<button>` (native; link tepki vermez) |
| Tab | Odak; devre dışı `<button>` ve `<a>` atlanır |

- **Odak:** `:focus-visible`'da 3px tam renk `box-shadow` (destructive `--arn-destructive`), kenarlık değişmez; `outline: 3px solid transparent` forced-colors içindir. %50 halo reddedildi (1.96:1 / 1.87:1).
- **Hover** yalnız `@media (hover: hover)`; **active** token tabanlı; `-webkit-tap-highlight-color: transparent`. Geçiş (`transition`) YOK (0.1.0, ertelendi).
- **Disabled `<button>`:** native `disabled` (`[attr.disabled]`); `fieldset[disabled]` içinde de `:disabled` stili.
- **Disabled `<a>`:** `aria-disabled="true"`; `ɵdisabledLink` (core): `tabindex` `effect()` + `Renderer2` ile `-1` (tüketicinin değeri saklanır, etkinleşince geri yazılır, yoksa öznitelik silinir); tıklama capture fazında `preventDefault` + `stopImmediatePropagation` (host listener şablon `(click)` ve `RouterLink`'ten SONRA kaydolduğu için geç kalıyordu). Orta tık `click` değil `auxclick` (button 1) üretir: o da capture fazında aynı şekilde iptal edilir (yeni sekme açılmaz). Sağ tık (`auxclick` button 2, `contextmenu`) dokunulmadan geçer. `href` kalır.
- **Sınır:** tarayıcının sağ tık menüsündeki "Yeni sekmede aç" engellenemez (sayfa olayı yok). WebKit (Playwright) orta tıkta sekme açmaz, linki `target`'ında izler; `auxclick` iptali onu da durdurur (decisions 2026-12 "Devre dışı linkte orta tık").
- Opaklık 0.5, `pointer-events` açık (karar).
- **iconOnly adı:** `afterNextRender` + `isPlatformBrowser`; `aria-label` / `aria-labelledby` / `title` / görünür metin (rozet ve `aria-hidden` hariç) yoksa `ɵdevWarn`. Yalnız ilk render'da bakar.
- **Kontrast** (kütüphane renkleri, `--arn-background` üstünde, açık / koyu; spec gerçek boyamayı CDP ile ölçer): default 17.16/14.22, hover 12.96/11.51, active 9.12/9.15; secondary 16.42/14.48, 16.72/15.52, 13.02/11.23; destructive 4.76/6.92, 5.75/8.71, 6.95/10.88; outline ve ghost 19.79/18.96, 16.42/14.48, 13.02/11.23; link 17.91/15.72 (üç durumda). Halka bg'ye karşı ≥3:1.
- Rozet: `inset-inline-end` + `translate: 35% -35%`, `:dir(rtl)` `-35% -35%`; hale `box-shadow 0 0 0 calc(--arn-border-width * 2) --arn-background`; `:empty` gizli (boşluk içeren eleman `:empty` değildir). Gerçek rozet `ArnBadge`'tir (`<arn-badge arnButtonBadge [count]>`, [badge.md](badge.md)): kendi `aria-hidden`'ını yazar, gizliliğini (0 sayısı) kendi kuralıyla yapar, dot iç span'iyle `:empty` olmaz; buton CSS'i değişmedi.

## 6. Form uyumu

Yok (form kontrolü değil). `type` / `form` / `name` / `value` native; varsayılan `type` YAZILMAZ (`<button>` formda submit eder, docs örnekleri `type="button"` yazar).

## 7. Kısıtlar ve kararlar

- **Token modeli sapması:** `rules/styling.md`'nin "bileşen token'ı host'ta hesaplanır" kuralı button için güncellendi (decisions 2026-11 "ArnButton uygulaması"): host'ta tanım, container'dan gelen değeri ezerdi; yedekli okumada anlamlı token'lar yine host'ta çözülür (tokens.md §4 tuzağı oluşmaz).
- **`effect()` gerekçesi** (2026-11 sonrası `ɵdisabledLink` içinde, davranış aynı) (`rules/angular.md`): `tabindex` host binding'le yazılsaydı tüketicinin değerini siler ya da ezerdi; sakla / geri yükle için bir yan etki gerekir. Bilinen sınır: devre dışıyken tüketici `tabindex`'i değiştirirse saklanan değer bayatlar.
- **Ripple kısıtı:** `pointer-events` açık; Chromium devre dışı `<button>`'a da `pointerdown` gönderir. Ripple açıksa devre dışı button ve link basışta dalga çizer (spec kilitli). Başka bir şey olmaz.
- **`stopImmediatePropagation` sınırı:** üst elemanlardaki capture dinleyicileri yine çalışır.
- **Destructive oranları:** karışımlar `in oklab`; oklch'te nötrlerin 0° hue'su kırmızıyı kaydırıyordu (koyu normal 6.94 → 6.92). Karar ölçülen değerdir ([karar](../decisions/2026-12.md) "Renk karışımı oklab").
- **Durum varyantı yok:** `success` / `warning` / `info` yalnız badge'de; button'a eklenmedi ([karar](../decisions/2026-12.md) "Durum renkleri").
- **shadcn sapmaları:** focus'ta kenarlık `--arn-ring`'e dönmez ve halka %50 değil tam renk; destructive koyu dolgu alfa değil `--arn-background` ile karışım, açık hover `/90` değil %92 siyah; active durumları (shadcn'de yok); `disabled:pointer-events-none` yok; outline koyuda `input/30` dolgu yerine `--arn-background`; `xl` boyutu; `destructive-foreground` token'ı.
- **`color-mix()` içinde `light-dark()`:** anlamlı renkler (`--arn-primary`, `--arn-secondary`, `--arn-accent`, `--arn-destructive`, `--arn-background`) `light-dark()` ile tanımlı; `var()` açılınca bütün `color-mix()`'li renklerde iç içe kullanım var (main'de de; tüketicinin `light-dark()` token'ı da aynı yoldan girer). css-color-5 #9555'te geçerli sayıldı; güncel üç motorda çalışıyor, Chrome 123 / Firefox 121 / Safari 17.5 tabanında ölçülmedi ([backlog-notes.md](../backlog-notes.md#doğrulama-bekleyenler), 0.1.0 öncesi zorunlu).
- Reddedilen: `<arn-button>` (ertelendi), `[ripple]`'ı disabled'da kapatmak (host directive girdisi içeriden ezilemez; `pointerdown`'ı durdurmak tüketicinin dinleyicilerini bozardı).

## 8. Testler

- `button.spec.ts` (60): seçici, varyant, 1px kenarlık ve eşit yükseklik, beş boyut (px), density (compact, 24px tabanı, iç içe), config önceliği ve canlı değişim, token override (container, eleman, tek sınıf `:where`), host'ta token tanımı yok, iconOnly / round, ad uyarısı, disabled `<button>` (static, `fieldset`, gerçek basışta `:active` yok), disabled `<a>` (aria, tabindex döngüsü, `(click)` / ata / `RouterLink` durur, gerçek orta tık izlenmez: `testing/pointer.ts` `middleClickLink`), ripple alias'ları ve kısıt, rozet (LTR / RTL / boş), RTL, odak halkası (`userEvent.tab`), tap highlight, axe dört mod + disabled linkler iki temada, SSR.
- `button.spec.ts` sonu (4, ayrı describe): gerçek `ArnBadge` köşede (yerleşim, `aria-hidden`, iki stil sırasında 0 gizli / dot görünür, ad sayılmaz).
- `button.variant-tokens.spec.ts` (70): token yokken 6 varyant × normal / hover / active × iki tema kütüphane ifadesine eşit; `:root`'ta tek varyant token'ı yalnız o varyantı değiştirir; genel token varyantı ezer (container, eleman, durum token'ı); dolgulu varyantta hover / active varyant ve genel bg'den türer, durum token'ı kazanır; outline / ghost / link türemez; 30 token'ın her biri okunur. Renkler 8-bit piksel olarak karşılaştırılır (`testing/pixel.ts`: beklenen ifade spec'te yazılı, probe'da çözülür).
- `button.contrast.spec.ts` (41): 6 varyant × normal / hover / active × iki tema, `(hover: hover)`, halka ≥3:1. Hover ve active gerçek fare girdisiyle (`testing/pointer.ts`, CDP `Input.dispatchMouseEvent`).
- `button.defaults.spec.ts` (13): `defaults.button` önceliği (kök, bölüm, iç içe, `setDefaults`), kontrol iddiaları, geçersiz değer → global size; `round` girdisi ile `--arn-button-radius: var(--arn-radius-full)` hesaplanan stil eşitliği (`iconOnly` ile de).
- Boşluk: Firefox / WebKit (ROADMAP), gerçek dokunmatik cihaz.

## 9. Bağlantılar

- Kod: `projects/ui/button/src/`, `projects/ui/theme.css`
- Doküman sayfası: `/button` (`projects/docs/src/app/pages/button/`)
