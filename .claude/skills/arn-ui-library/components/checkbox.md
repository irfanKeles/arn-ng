# checkbox (`ArnCheckbox`)

<!-- En fazla 150 satır. Kurallar: ../rules/component-files.md. Karar: ../decisions/2026-12.md "ArnCheckbox uygulaması". -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | `arn-checkbox` (element; içinde native `input[type=checkbox]`) |
| Entry point | `@arn-ng/ui/checkbox` (yalnız `ArnCheckbox`; `public-api.spec.ts`'te kilitli) |
| Tür | element |
| Sınıf adları | CSS `.arn-checkbox` (host), `.arn-checkbox-input` (native, kutunun kendisi), `.arn-checkbox-indicator` (SVG); host'ta `data-checked`, `data-indeterminate`, `data-disabled`, `data-readonly`; field içinde `data-field-control="inline"` |
| Kapsam | Tek kutu, formlu ve formsuz (`[checked]`, `[(checked)]`, `[(indeterminate)]`), field içinde. Kapsam dışı: içerik projeksiyonu (etiket), boyut varyantı, `value` / `name`, switch, checkbox grubu |
| Dosya yolları | `projects/ui/checkbox/src/checkbox.ts`, `checkbox.html`, `checkbox.css`, `checkbox.spec.ts`, `checkbox.forms.spec.ts`, `checkbox.contrast.spec.ts`, `public-api.spec.ts` |

## 2. Mimari

- **`FormCheckboxControl`** (`import type` `@angular/forms/signals`), CVA yok. FESM yalnız `@angular/core` ve `@arn-ng/ui/core` import eder; `.d.ts` `@angular/forms/signals`'a başvurur. Core `_debug_node-chunk.mjs:8823-8831`: önce `value`, sonra `checked` model'i aranır; `value` input'u yok → FCC.
- **Element + içte native input:** OnPush, `ViewEncapsulation.None`, `templateUrl`. `[checked]="checked() === true"` (klasik reset `null` verir; modele geri yazılmaz), `[indeterminate]` native property, `[disabled]`, `[required]`, `[attr.aria-readonly]`, aria-label / labelledby. Host `[attr.aria-label]` / `[attr.aria-labelledby]` = `null` (statik öznitelik host'ta da render edilir).
- **Field kaydı:** `ɵARN_FIELD` (yeni export yok, ɵ 4/4). Native input bileşenin kendi view'ında: constructor ve `ngOnInit`'te yok, `ngAfterViewInit`'te `registerControl(input, { orientation: 'horizontal' })` (field yan yana dizer), host `data-field-control="inline"` (field varken), `DestroyRef`'te `unregisterControl`. NG0100 yok (`provideCheckNoChangesConfig({exhaustive: true})` testi). Field id / `for` / `aria-describedby` / `aria-invalid`'i native input'a yazar; `required` ve `disabled`'ı oradan okur. `FieldHost` JSDoc'u güncellendi.
- **Yok:** `touched` / `dirty` / `invalid` / `errors` input'u (durum form direktifinden field'a), `value`, `name`, `reset()`, boyut.

## 3. Token'lar

Tanımlanmaz, yedekle okunur; `@layer arn.components`, `:where()`. Yeni global token yok.

| Ad | Yedek |
|---|---|
| `--arn-checkbox-border-color` | `var(--arn-input)` |
| `--arn-checkbox-radius` | `calc(var(--arn-radius) * 0.4)` (4px) |
| `--arn-checkbox-checked-bg` | `var(--arn-primary)` (dolgu ve kenarlık) |
| `--arn-checkbox-checked-fg` | `var(--arn-primary-foreground)` (SVG stroke) |
| `--arn-checkbox-ring-color` | `var(--arn-ring)` |
| `--arn-checkbox-border-color-invalid` | `var(--arn-destructive)` |

Token'sız: host `inline-grid` 1rem kare, input `appearance: none`, indicator 0.875rem, stroke 2, `pointer-events: none`; focus-visible 3px %50 hale + saydam outline; disabled host `opacity: .5` (`:has(> :disabled)`, fieldset dahil) + `not-allowed`; readonly `cursor: default`; forced-colors: indicator `CanvasText`, işaretli kenarlık `Highlight`.

## 4. Override rehberi

- Container: `.danger-zone { --arn-checkbox-checked-bg: var(--arn-destructive); }`; tek sınıf katmansız kazanır.
- Field içinde yan yana dizilim varsayılan (field.css, [field.md](field.md) §7): kutu 1. sütun, etiket / hint / error ve yabancı öğeler 2. sütun, etiketin ilk satırı kutuya ortalı, RTL'de ayna. Kutu field'ın doğrudan çocuğu olmalı. Alt alta: `.stacked { grid-template-columns: minmax(0, 1fr); }`. Docs field örneğinde dizilim CSS'i yok.

## 5. Davranış ve a11y

| Tuş | Davranış |
|---|---|
| Tab / Shift+Tab | Native; readonly odaklanır, disabled atlanır |
| Space | Değiştirir, mixed'i siler; readonly'de hiçbir şey |

- **Ad:** sarmalayan `<label>`, field etiketi, `aria-label` / `aria-labelledby` (native input'a). Host labelable değil: `<label for>` + host id çalışmaz (docs).
- **Tüketici lint'i:** angular-eslint `label-has-associated-control` varsayılan ayarla `<label><arn-checkbox /> …</label>`'ı hata sayar (angular-eslint 22.7.0, ayrı flat config ile ölçüldü). `{ controlComponents: ['arn-checkbox'] }` hatayı kaldırır; liste varsayılanlarla birleşir (`input`, `select`, `textarea` hâlâ kontrol), kontrolsüz label hâlâ hata. Repo `eslint.config.mjs` aynı ayarı taşır; docs Accessibility bölümünde kod bloğu (`LINT_CODE`, spec'te kilitli).
- **indeterminate:** kullanıcı değiştirince `indeterminate.set(false)`, sonra `checked.set(...)`. Form değerine girmez.
- **readonly:** `(click)` `preventDefault` (fare, Space, label; tarayıcı checked ve indeterminate'i geri alır), `aria-readonly="true"` (axe dört modda temiz), soluk değil.
- **touch** (karar 6, `FormUiControl.touch` dokümanındaki "blur'da emit" kuralından bilinçli sapma): blur'da; ayrıca `change` anında `getRootNode().activeElement !== input` ise, `checked` yazıldıktan SONRA (`forms.mjs:2229-2255`: `checkedChange` bekleyen değeri yazar, `touch` `updateOn: 'blur'`'da onu forma geçirir). Odaklıyken değişiklik touch üretmez.
- **Olay sırası** (Playwright, 22.3.3, ölçüldü): Chromium / Firefox odaksız kutu `pointerdown > mousedown > focus > … > change(odakta)`; label `focus > click > change(odakta)`; odaklı kutu blur yok. WebKit odaksız kutu ve label: focus yok, `change(odakta değil)`; odaklı kutu `focus > pointerdown > mousedown > blur > mouseup > click > change(odakta değil)` (blur change'ten önce).
- **Hata görünümü:** `[aria-invalid=true], :user-invalid:not([aria-invalid=false])` (input.css). §6 sınırları.
- **Kontrast** (`checkbox.contrast.spec.ts`, `--arn-background` / `--arn-card`): kenarlık açık 3.23 / 3.23, koyu 3.77 / 3.82; işaretli dolgu 17.91 / 17.91, 15.72 / 14.22; işaret dolguda 17.16, 14.22; odak 4.73, 4.18 / 3.79; hata 4.76, 6.84 / 6.19. Disabled muaf.

## 6. Form uyumu

- Dört yol (`checkbox.forms.spec.ts`): değer gidiş-dönüş, reset (klasik `null` → kutu boş, `data-checked` yok; `[formField]` model), formdan disabled, field içinde `aria-invalid` form durumundan (dört yol; ROADMAP "checkbox reaktifliği" doğrulandı).
- `updateOn: 'blur'` (`formControl`, `formControlName`, `ngModelOptions`) ve `[formField]` + `debounce('blur')`: odaksız fare, label ve odaklı fare tıklaması → değer forma ulaşır, touched. Yalnız-blur sürümünde WebKit'te 12/12 kırmızıydı (durma noktası), Chromium / Firefox yeşil.
- **#70723 (kurulu kaynak, 22.3.3):** host'ta `type` yok → `RequiredValidator` eşleşir (`forms.mjs:1800`; `CheckboxRequiredValidator` yalnız `input[type=checkbox]`): şablon `required` = `Validators.required` (`false` geçerli). `RequiredValidator` host'a `required=""` yazar (anlamsız, testte kilitli). `required` input'u `validator._enabled || control._hasRequired()` (`:2317-2333`); `_hasRequired` = `hasValidator(Validators.required)` (`:1312`) → `requiredTrue` açmaz. Host native değil → forms native input'a yazmaz (`:2340`, `signals.mjs:971`): native `required` yalnız bizim binding'imizden, field `*` / `data-required` oradan.
- **Kilitli tablo** (gerçek bileşen, üç motor): şablon `required` (false geçerli, null değil, `*`); `[required]="false"` + `Validators.required` (input `true`, `*`); `requiredTrue` tek (false geçersiz, `*` yok, native `required` yok); `[Validators.required, requiredTrue]` ve `requiredTrue` + şablon `required` (false geçersiz, `*`); `ngModel` + `required` (false geçerli); signal `required()` (false geçersiz, `*`).
- **Referans bulgusu:** `(c) => Validators.required(c)` doğrular ama `required` input'u `false`, `*` yok (`hasValidator` referans karşılaştırır; testte kilitli). Spec'te referans `eslint-disable` ile verilir; docs "Validators.required'ı kendisi olarak verin" der.
- **Sınırlar (kullanıcı kararı: input.css mantığı kalır; testle kilitli, docs):** field'sız şablon `required` → kullanıcı işareti kaldırınca form geçerli ama `:user-invalid` kırmızı (native `required` = işaretli olmalı). Field + form direktifi `'false'` yazar, kırmızı değil. Field'sız `[formControl]` + `requiredTrue`, şablonda `required` yok → hatalı ama kırmızı değil (native `required` yok, `aria-invalid` yok).
- `ngModel`'de `requiredTrue`'nun şablon yolu yok (docs; dev uyarısı yok).

## 7. Kısıtlar ve kararlar

- **shadcn sapması — boyut yok** (karar 12): tek boyut 1rem; "5 boyut + density" Bitti maddesinden sapma. Gerekçe: shadcn checkbox tek boyut (size-4); kutu metin satırına hizalanır, kontrol yüksekliği taşımaz; density dokunma hedefini değil satır aralığını değiştirir. Sonradan `size` eklemek kırıcı değil.
- İçerik projeksiyonu yok (etiket dışarıda); `value` / `name` yok (FCC `value`'yu yasaklar).
- Field'da iki kontrol (ROADMAP): ilk kaydolan id / aria'yı alır, field durumu ise ilk form direktifinden okur.

## 8. Testler

- `checkbox.spec.ts` (30): API / DOM, `focus()`, formsuz (`[checked]` tek yön, `[(checked)]`, `[(indeterminate)]`, toplu seçim, disabled), readonly, touch (blur, odaklı değişiklik, odaksız sıra), erişilebilir ad (üç yol, host'ta öznitelik yok, field), field kaydı + NG0100, görünüm (1rem, dolgu, focus, disabled + fieldset, invalid, `:user-invalid`, forced-colors kuralı, RTL, 320px), axe dört mod, SSR.
- `checkbox.forms.spec.ts` (40): touch matrisi (12), dört yol × 3, field invalid × 4, validator kilitleri (9), görünüm sınırları (3). `checkbox.contrast.spec.ts` (20), `public-api.spec.ts` (1).
- `checkbox.field-layout.spec.ts` (15): field içinde yan yana dizilim ([field.md](field.md) §7-8); 7 mutasyon kırmızı (işaret, `dense`, `-2`, yön kaydı, `1lh`, kurala ek özellik, `:where`).
- Kırmızı-önce: durma noktası (WebKit 12 kırmızı) ve 8 mutasyon, sha256 ile geri: odaksız touch (Chromium 1, WebKit 14), touch sırası (1 / 13), `=== true` → `!== false` (3; düz truthy mutasyonu eşdeğer: `null` zaten boş), indeterminate sıfırlama (1), readonly `preventDefault` (1), aria null'lama (1), field kaydı (19), `focus()` (1).
- Tüketici: Verdaccio on altıncı çalıştırma (`../local-package-test.md`): Angular 22.3.3'te `[formControl]` + `[formField]` ile production build ve çalışma zamanı üç motorda geçti.
- Boşluk: ekran okuyucu elle, gerçek Safari / iOS (Playwright WebKit yerine geçmez), gerçek SSR.

## 9. Bağlantılar

- Kod: `projects/ui/checkbox/src/`; token `projects/ui/core/src/forms/field-host.ts`
- Doküman sayfası: `/checkbox` (`projects/docs/src/app/pages/checkbox/`, beş örnek)
- İlgili: [field.md](field.md), [input.md](input.md), [rules/forms-a11y.md](../rules/forms-a11y.md)
