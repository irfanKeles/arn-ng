# input (`ArnInput`)

<!-- En fazla 150 satır. Kurallar: ../rules/component-files.md. Karar: ../decisions/2026-11.md "arnInput ölçüm spike'ı" ve "ArnInput uygulaması", ../decisions/2026-12.md "Input variant". -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | `input[arnInput]`, `textarea[arnInput]` (element yüzü yok) |
| Entry point | `@arn-ng/ui/input` (`ArnInput`, tip `ArnInputVariant`) |
| Görünüm | `variant`: `outline` (varsayılan), `filled`; `severity` yok |
| Tür | directive (attribute seçicili `@Component`) |
| Sınıf adları | `ArnInput`; CSS `.arn-input`, öznitelikler `data-size`, `data-variant` |
| Kapsam | Şimdilik: `type` text, email, password, search ve `<textarea>`. number / date / file aynı `arnInput`'ta `type`'a özel CSS ile genişleyecek; biçimli sayı / para / step `arn-number-input` adlı ayrı bileşen olacak; telefon / maske ertelendi (ROADMAP). Kapsam dışı: ikon / prefix / suffix (ayrı bileşen `arn-input-group`, [input-group.md](input-group.md); grup içteki input'u çıplak yapar ve boyutunu verir, `inputSize` orada etkisiz), etiket / ipucu / hata (`arn-field`) |
| Dosya yolları | `projects/ui/input/src/input.ts`, `input.css`, `input.types.ts`, `input.spec.ts`, `input.variant.spec.ts`, `input.forms.spec.ts`, `input.contrast.spec.ts`; peer kilidi `scripts/check-dist-peers.mjs` |

## 2. Mimari ve CDK

- **Neden `@Component`:** stil `styleUrl` + `ViewEncapsulation.None` ile taşınır (ArnButton deseni). `@Directive` `styleUrl` almaz (`TS2353`, ölçüldü). Native eleman kalır: `type`, `name`, `autocomplete`, `required`, `aria-*` ve form direktifleri kendiliğinden çalışır.
- **Şablon `<ng-content />`:** boş şablonlu `@Component` `<textarea>` statik içeriğini siler (ölçüldü, üç motor). `<ng-content />` korur; üç motorda ölçüldü ve kilitli: statik içerik, çok satırlı içerik, `[value]` bağlaması, açılış etiketinden hemen sonraki satır sonu (yalın `<textarea>` gibi atılır), `{{ }}` interpolasyonu (yalın `<textarea>` gibi görünür ve sinyali izler; `value` ve `defaultValue` ikisinde aynı). `<input>` çocuk düğüm almaz.
- **Config:** `ɵinjectArnDefault('input', 'size', this.inputSize)` → `data-size`; girdi > `defaults.input.size` > global `size` > `md` ([config-defaults.md](config-defaults.md)). Girdi adı `inputSize`: `size` yerel özniteliği gölgeler (`size="20"` `TS2322`, `size="xs"` DOM'da geçersiz öznitelik bırakır). `inputSize` yerel `size`'ı bozmaz (spec: `input.size === 20`).
- **Variant:** `ɵinjectArnDefault('input', 'variant', this.variant)` → `data-variant`; girdi > `defaults.input.variant` > `'outline'`. `filled`, `solid` değildir: `solid` severity rengiyle boyar, `filled` nötr alan dolgusudur ([tokens-severity.md](tokens-severity.md) §1). select ve autocomplete aynı tipi ve aynı `defaults` mantığını izler ([../rules/forms-a11y.md](../rules/forms-a11y.md)).
- **Field kaydı:** constructor'da `inject(ɵARN_FIELD, { optional: true })`; field varsa elemanını kaydeder (`DestroyRef`'te çıkar). id, `aria-describedby` ve `aria-invalid`'i field yazar ([field.md](field.md)); field yoksa hiçbir şey yazılmaz.
- **Yok:** `required` input'u (bağlamayı yutar, native öznitelik düşmez); `NgControl` enjeksiyonu; kendi `aria-invalid` yazımı; CDK parçası; `hostDirectives`. Girdi listesi yalnız `inputSize` ve `variant` (spec `reflectComponentType`).
- **FESM:** `@angular/core` ve `@arn-ng/ui/core` import eder; `@angular/forms` import'u YOK. Peer `@angular/forms ^22.3.0` zorunlu (form direktifleriyle kullanım için tasarlandı; karar). Forms'tan değer import'u yalnız field'da; checkbox type-only (`FormCheckboxControl`).

## 3. Token'lar

Bileşen token'ı tanımlanmaz, yedekle okunur; seçiciler `@layer arn.components` içinde ve `:where()`'li ([button.md](button.md) §3). Kural sırası önemli (katman içinde hepsi özgüllük 0): readonly → filled → hover → focus → hata → disabled.

| Ad | Yedek (okunan değer) | Bağlı anlamlı token |
|---|---|---|
| `--arn-input-height` | `max(var(--arn-control-min-size), calc(var(--arn-control-height-<boyut>) * var(--arn-density)))`; textarea'da kullanılmaz (`block-size: auto`) | `--arn-control-*`, `--arn-density` |
| `--arn-input-padding-inline` | `calc(var(--arn-control-padding-inline-<boyut>) * var(--arn-density))` | aynı |
| `--arn-input-font-size` | `var(--arn-control-font-size-<boyut>)`; `@media (pointer: coarse)`'ta tek kural `:where(.arn-input[data-size])` → `1rem` | aynı |
| `--arn-input-radius` | `calc(var(--arn-radius) * 0.8)` | `--arn-radius` |
| `--arn-input-bg` | `transparent`; `[readonly]` `--arn-muted` (`:read-only` değil: disabled input da eşleşir); her variant ve durumda kazanır | `--arn-muted` |
| `--arn-input-filled-bg` | `--arn-muted`; yalnız `filled` (readonly dahil), `--arn-input-bg`'den sonra okunur | `--arn-muted` |
| `--arn-input-fg` | `--arn-foreground` | |
| `--arn-input-border-color` | `--arn-input` | `--arn-input` |
| `--arn-input-border-color-hover` | `color-mix(in oklab, var(--arn-input) 70%, var(--arn-foreground))`; yalnız `@media (hover: hover)`, `:not(:disabled, [readonly])` | `--arn-input`, `--arn-foreground` |
| `--arn-input-placeholder-color` | `--arn-muted-foreground`, `opacity: 1` (Firefox varsayılanı 0.54); `filled` ve `[readonly]`'de `color-mix(in oklab, var(--arn-muted-foreground) 90%, var(--arn-foreground))` | `--arn-muted-foreground`, `--arn-foreground` |
| `--arn-input-ring-color` | odakta kenarlık `--arn-ring`, hale `color-mix(in oklab, … 50%, transparent)`; hata halesini etkilemez | `--arn-ring` |
| `--arn-input-border-color-invalid` | `--arn-destructive`; hata + odakta hale de bundan türer (`color-mix(in oklab, … 30%, transparent)`), kenarlıkla aynı renk | `--arn-destructive` |
| `--arn-input-min-block-size` | `4rem` (yalnız `<textarea>`) | |

Token'sız sabitler: `box-sizing: border-box`, `inline-size: 100%`, `min-inline-size: 0`, `margin: 0`, `font: inherit`, `padding-block: 0` (textarea `calc(var(--arn-spacing) * 2)`), textarea `field-sizing: content` + `resize: vertical`, `[type='search']` `appearance: none`, disabled `opacity: 0.5` + `cursor: not-allowed`, odakta `outline: 3px solid transparent` (forced-colors). Yeni global token yok.

## 4. Override rehberi

- **Global:** `:root { --arn-input-radius: …; }` ya da anlamlı token (`--arn-input`, `--arn-ring`).
- **Container:** `.form-dense { --arn-input-height: 2rem; }` (host'ta tanım olmadığı için içteki girdiler izler; spec).
- **Tek örnek:** tek sınıf yeter (genişlik dahil: tam genişlik varsayılan); katmansız olduğu için kütüphane kuralını yener (spec).
- **Tuzak:** tüketicinin global `input {}` / `textarea {}` reset'i de kazanır. Docs'un global `:focus-visible` kuralı `:not(.arn-button, .arn-badge, .arn-input)` oldu.

## 5. Durumlar ve a11y

| Tuş | Davranış |
|---|---|
| Tab / Shift+Tab | Odak (native); disabled atlanır |

- **Odak:** `:focus-visible` kenarlık `--arn-ring` + 3px %50 hale + saydam outline. Metin input'unda `:focus-visible` fareyle ve `focus()` ile de eşleşir (üç motorda ölçüldü).
- **Hata görünümü:** `[aria-invalid=true], :user-invalid:not([aria-invalid=false])`. Birleşim üç motorda ölçüldü (spec): `aria-invalid="true"` → kırmızı; `required` + yaz+sil+blur → kırmızı; aynısı `aria-invalid="false"` ile → normal; yalnız focus+blur → `:user-invalid` yok, normal; hata + odak → kırmızı kenarlık + %30 kırmızı hale; hata + hover → kırmızı kalır. `ng-*` sınıflarına dayanmaz. `aria-invalid`'i arnInput yazmaz; tüketicinin statik ve bağlı değeri korunur (spec). Field içinde sahibi field (`[invalid]`, [field.md](field.md)).
- **Kodla reset sonrası `:user-invalid`** (input-group PR'ında üç motorda ölçüldü, `input-group.spec.ts`, yalın input dahil): kullanıcı düzenledikten sonra `FormControl.reset()`, signal form modeli `''` ya da `ngModel` `''` → `:user-invalid` açık kalır, alan kırmızı kalır (`reset()` pristine/untouched yapsa da); yalnız native `<form>.reset()` temizler. Docs `[attr.aria-invalid]`'i `'true'` / `'false'` bağlar (`null` değil, forms örneği); bedeli tarayıcının kendi hata görünümünden vazgeçmek. Field içinde çözüldü: `[invalid]` verilince reset sonrası `'false'` yazılır ([field.md](field.md) §5); yalın input'ta sınır sürer.
- **filled:** zemin `--arn-muted`, kenarlık `outline` ile aynı (dolgu sayfadan ayırt edilmez, sınırı kenarlık verir). Hover, odak, hata yalnız kenarlığı değiştirir. `filled` + `[readonly]`: dolgu zaten var, durumu kesikli kenarlık (`border-style: dashed`) gösterir; `outline` + `[readonly]` değişmedi.
- **disabled / readonly:** native öznitelikler; `fieldset[disabled]` içinde de disabled stili; formdan gelen disabled native `disabled` yazar (dört yolda, spec).
- **Placeholder ve yüzen etiket:** "boş mu" yalnız CSS ile (`:placeholder-shown`, `placeholder=" "`); `input` olayı programatik yazımı kaçırır (ölçüldü).
- **Autofill:** `:autofill` / `:-webkit-autofill` kuralı bu PR'da YOK (`arn-field` yüzen etiketiyle gelir). Gerçek autofill davranışı ÖLÇÜLMEDİ.
- **Mobil:** coarse'ta beş boyut 16px. Testte yalnız kural metni doğrulanır (`(pointer: coarse)` altında tek kural, `1rem`; üç motorda). Hesaplanan 16px hiçbir motorda ÖLÇÜLMÜYOR: Chromium'daki CDP `Emulation.setTouchEmulationEnabled` testi kaldırıldı, çünkü `finally` içinde await ile kapatılmasına rağmen Linux CI'da (Chromium) `(hover: hover)` sonraki testlerde false kaldı ve aynı sayfadaki dosyalara sızdı (input hover testi + badge.contrast'ın dokuz hover testi); Windows'ta üretilemedi. Gerçek ölçüm ROADMAP'teki Safari / iOS kontrol maddesinde. xs yüksekliği 24px, coarse'ta gözle kontrol edilecek.
- **search:** `appearance: none` docs aramasından taşındı. Kuralsız ölçümde de üç motorda search, text ile aynı çıktı (radius, kenarlık, yükseklik, dolgu, zemin: kütüphanenin kenarlık/zemin tanımı yerel görünümü zaten kapatıyor); kural yine de kalır (karar).
- **textarea:** boş 64px, içerikle büyür (üç motor; spike'taki 200px değeri bu spec'te sabitlenmedi, yalnız "büyür"); boyut yazı ve dolguyu verir, yüksekliği vermez. `field-sizing: content` yüzünden `rows` özniteliği yüksekliği belirlemez; başlangıç yüksekliği `--arn-input-min-block-size` (ya da `min-block-size`) ile verilir.
- **Kontrast** (`input.contrast.spec.ts`, `--arn-background` / `--arn-card`, açık / koyu): yazı 19.79/19.79, 18.96/17.16; placeholder 4.73/4.73, 7.63/6.91; kenarlık 3.23/3.23, 3.77/3.82; hover 6.01/6.01, 6.69/6.45 (canvas, WebKit kartta 6.53); odak 4.73/4.73, 4.18/3.79; hata 4.76/4.76, 6.84/6.19; salt okunur yazı `--arn-muted` üstünde 18.15 / 14.48. Eşiksiz rapor: salt okunur kenarlık kendi `--arn-muted` dolgusuna açıkta 2.97, koyuda 3.66 (kabul: kenarlık sayfaya karşı `--arn-input` değerinde, dolgu bileşenin içi); odak halesi 1.96/1.96, 1.88/1.87 (değişmez: odağı kenarlığın `--arn-ring`'e geçmesi gösterir). `color-mix(in oklab)` `oklab()` döndürür, paylaşımlı helper okumaz: hover ve hale 8-bit canvas pikseliyle ölçülür (±0.1). Koyu yarı saydam `--arn-input` helper'la ölçülebildi. Disabled muaf.
- **Kontrast, `filled`** (`input.variant.spec.ts`, açık / koyu): placeholder dolgu üstünde 5.16/6.45 (readonly'de de; önce 4.34/5.83); kenarlık sayfaya karşı 3.23/4.80, koyu kartta 4.34; odak 4.73/4.18 (kart 3.79), dolguya 4.34/3.19; hata 4.76/6.84 (kart 6.19), dolguya 4.37/5.23. Kenarlık kendi dolgusuna 2.97/3.66: salt okunurdaki kabulle aynı.

## 6. Form uyumu

Yerel eleman: CVA / FVC uygulanmaz, Angular'ın `DefaultValueAccessor`'ı kullanılır. Dört yol × input/textarea `input.forms.spec.ts`'te ([rules/forms-a11y.md](../rules/forms-a11y.md) "Yerel input/textarea direktifi"): değer gidiş-dönüş, formdan disabled, blur'da touched, `ng-*` (formField'da yok), boş zorunlu alan `invalid` + native `required` + `:user-invalid`, `aria-invalid` yazılmaz. `[required]` bağlaması `[formControl]`, `formControlName`, `[(ngModel)]`'da doğrulama üretir ve bağlamayı izler (ölçüldü). `Validators.required` DOM'a `required` yazmaz (ölçüldü). `NG8022` derleme zamanıdır, spec'te sınanmaz (spike ölçümü).

## 7. Kısıtlar ve kararlar

- `aria-invalid` host bağlaması reddedildi: tüketicinin statik değerini ve bağlamasını ilk render'da ezer, `null` statik özniteliği siler (ölçüldü).
- `required` input'u reddedildi: `[required]` bağlaması native özniteliğe ulaşmaz (ölçüldü).
- `NgControl` enjekte edilmez: FESM'e `@angular/forms` import'u koyar (ölçüldü). Dört yolda okunabildiği ölçüldü. Form durumunu `arn-field` okur (`contentChild(NgControl)`; decisions 2026-12 "ArnField form durumu"); input değişmedi.
- Tam genişlik (`inline-size: 100%`) karar; daraltmak tüketicinin sınıfı.
- Docs aramasında `#ref` bileşen örneğine çözülür: `viewChild(..., { read: ElementRef })` gerekir (bulundu).
- Reddedilen: `<arn-input>` elemanı (ArnButton ile aynı gerekçe).

## 8. Testler

- `input.spec.ts` (43): seçici ve yerel öznitelikler, yalnız `inputSize` ve `variant` girdisi; `<ng-content />` kilitleri (statik, çok satır, `[value]`, satır sonu, interpolasyon, void input); beş boyut + tam genişlik; radius; search = text; density + 24px + iç içe; config önceliği ve canlı değişim; coarse (kural metni); textarea; token'lar (tanım yok, container, eleman, anlamlı token, tek sınıf); görünüm, hover (gerçek fare), focus-visible, readonly, disabled (+ fieldset); hata birleşimi (6); yazılmayan öznitelikler; RTL; axe dört mod; SSR.
- `input.variant.spec.ts` (21): `data-variant` ve öncelik; dolgu, aynı ölçü, readonly (kesikli / düz), hover, odak, hata, disabled, field içinde; token önceliği; kontrast; axe.
- `input.defaults.spec.ts` (7): `defaults.input.size` önceliği (kök, bölüm, iç içe, `setDefaults`), kontrol iddiaları.
- `input.forms.spec.ts` (42): dört yol × iki eleman × beş hücre + `[required]` bağlaması + `Validators.required`.
- `input.contrast.spec.ts` (40): 2 tema × 2 yüzey × 10 çift.
- Peer kilidi: `npm run check:peers` (CI'da `build:ui`'den sonra); negatif deneme (CDK'sız kopya) çıkış 1 verdi.
- Boşluk: coarse'ta hesaplanan 16px (emülasyon testi kaldırıldı, bkz. Mobil), iOS, gerçek dokunmatik, gerçek autofill.

## 9. Bağlantılar

- Kod: `projects/ui/input/src/`, `projects/ui/theme.css`, `scripts/check-dist-peers.mjs`
- Doküman sayfası: `/input` (`projects/docs/src/app/pages/input/`); docs araması `shell/sidebar/`
- İlgili: [input-group.md](input-group.md) (`/input-group`), [field.md](field.md) (`/field`)
