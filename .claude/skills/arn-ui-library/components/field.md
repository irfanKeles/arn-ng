# field (`ArnField`)

<!-- En fazla 150 satır. Kurallar: ../rules/component-files.md. Karar: ../decisions/2026-12.md "ArnField uygulaması". -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | `arn-field` (element), parçalar `label[arnFieldLabel]`, `[arnFieldHint]`, `[arnFieldError]` |
| Entry point | `@arn-ng/ui/field` (`ArnField`, `ArnFieldLabel`, `ArnFieldHint`, `ArnFieldError`; export listesi `public-api.spec.ts`'te kilitli) |
| Tür | element + directive (`ArnField` ve `ArnFieldLabel` `@Component`, hint ve error `@Directive`) |
| Sınıf adları | CSS `.arn-field`, `.arn-field-label`, `.arn-field-required`, `.arn-field-hint`, `.arn-field-error`; durum `data-invalid`, `data-disabled`, `data-required`, `data-orientation="horizontal"` (field host'unda); satır içi kontrol işareti `data-field-control="inline"` (kontrolün host'unda, kontrol yazar) |
| Kapsam | Tek kontrol (`input[arnInput]`, `textarea[arnInput]`, `arn-input-group` içindeki input, `arn-checkbox`'ın native input'u, [checkbox.md](checkbox.md); `arn-select`'in tetikleyicisi, [select.md](select.md)) + etiket + ipucu + hata. Etiket modu yalnız A (üstte sabit); B / C / D ve autofill ROADMAP'te |
| Dosya yolları | `projects/ui/field/src/field.ts`, `field-registry.ts`, `field.css`, `field.spec.ts`, `field.forms.spec.ts`, `field.form-state.spec.ts`, `field.contrast.spec.ts`, `public-api.spec.ts`; token `projects/ui/core/src/forms/field-host.ts`; kayıt `projects/ui/input/src/input.ts` |

## 2. Mimari

- **Kayıt DI ile:** core'da `ɵARN_FIELD` (`InjectionToken<ɵArnFieldHost>`, ɵ allowlist 4 / tavan 4). `ArnInput` constructor'da `inject(ɵARN_FIELD, { optional: true })` alır, `registerControl(element)` çağırır, `DestroyRef`'te `unregisterControl`. Field DOM'da kontrol aramaz (`querySelector` yok; tek content query form durumu için, §6). Parçalar da DI ile kaydolur (`addPart` / `removePart`). input-group'un içindeki input aynı yoldan kaydolur (projeksiyonda element injector zinciri; ölçüldü). Field ve input birbirini import etmez.
- **`FieldRegistry`:** `ArnField`'ın `providers`'ında, token'a `useExisting`. Signal'ler: kontrol, hint ve error listeleri (belge sırası), `required`, `disabled`, `id`, `invalid`.
- **Yazım Renderer + `effect` ile:** host binding değil; `[attr.x]` `null` verince tüketicinin statik özniteliğini siler (input.md §7). `write()` yalnız kendi yazdığını kaldırır; `null` iken hiç yazmadığı özniteliğe dokunmaz.
- **Durum okuma:** `required` (öznitelik ya da `aria-required="true"`: select'in tetikleyicisi düğmedir, native `required` taşımaz) ve `disabled` (`:disabled`, fieldset dahil) kayıtta, `afterNextRender`'da (projeksiyondaki kontrol kayıtta belgeye bağlı değil) ve MutationObserver ile (`required`, `aria-required`, `disabled`, `id`, sahip olunan iki öznitelik). Observer production'da da çalışır (durum için); uyarılar yalnız dev modda. Sunucuda observer yok.
- **id:** kontrolün statik id'si varsa o; yoksa kayıtta bir kez `arn-field-control-<n>` üretilir ve yazılır. Hint / error: kendi statik id'si (`HostAttributeToken('id')`) ya da `arn-field-hint-<n>` / `arn-field-error-<n>`. Sayaç modül düzeyinde (§7).
- **`ArnFieldLabel`:** şablon `<ng-content />` + `required` iken `<span class="arn-field-required" aria-hidden="true">*</span>`; host `[attr.for]` = kontrol id'si.
- **FESM:** `@angular/core`, `@arn-ng/ui/core` ve `@angular/forms` (yalnız `NgControl`, değer import'u: `contentChild` predicate'i; kütüphanede forms'tan değer import'u yalnız field'da, checkbox'ınki type-only). Peer `@angular/forms ^22.3.0` zorunlu kalır (`check:peers`). `.d.ts`'te forms yok; `rxjs` yalnız type-only.

## 3. Token'lar

Hiçbiri tanımlanmaz, yedekle okunur; tamamı `@layer arn.components`, seçiciler `:where()`. Yeni global token yok.

| Ad | Yedek |
|---|---|
| `--arn-field-gap` | `calc(var(--arn-spacing) * 2)` (density çarpanı yok: dikey ritim, kontrol yüksekliği değil) |
| `--arn-field-label-color` | `var(--arn-foreground)` |
| `--arn-field-label-font-size` | `var(--arn-text-sm)` (satır yüksekliği `--arn-text-sm-line-height`) |
| `--arn-field-label-font-weight` | `var(--arn-font-weight-medium)` |
| `--arn-field-required-color` | `var(--arn-destructive)` |
| `--arn-field-hint-font-size` | `var(--arn-text-sm)` (hint ve error) |
| `--arn-field-hint-color` | `var(--arn-muted-foreground)` |
| `--arn-field-error-color` | `var(--arn-destructive)` |

Token'sız: `display: grid`, `grid-template-columns: minmax(0, 1fr)`, `min-inline-size: 0`; parçalarda `overflow-wrap: anywhere` (320px); label `justify-self: start`; `*` `margin-inline-start: calc(var(--arn-spacing) * 0.5)`; hint / error `margin: 0`; disabled label `opacity: .5` + `not-allowed`.

## 4. Override rehberi

- **Global / container:** `.form-dense { --arn-field-gap: var(--arn-spacing); }`.
- **Parça sınıfları** (parça sözleşmesi v1, [rules/component-css.md](../rules/component-css.md)): `.checkout .arn-field-error { … }`; katmansız tek sınıf kazanır.
- Field başka bileşenin elemanını biçimlemez; (0,1,0) istisnası yok. **Tek dar istisna** (decisions 2026-12 "Field'da satır içi kontrol"): `data-orientation="horizontal"` iken işaretsiz doğrudan çocuklara YALNIZ `grid-column: -2`, seçici tamamı `:where()` (0,0,0); başka özellik yazılmaz (spec kuralın bildirimlerini `grid-column-start` / `-end` olarak kilitler). Tüketicinin tek sınıfı (katmansız) kazanır.
- Alt alta geri dönmek: `.stacked { grid-template-columns: minmax(0, 1fr); }` (tek sütunda `-2` = 1. sütun, şablon sırası).

## 5. Davranış ve a11y

| Tuş | Davranış |
|---|---|
| Tab / Shift + Tab | Kontrole ve gruptaki düğmelere (native); field durak eklemez |

**Tek sahip** (field içinde; field'sız input bugünkü gibi, hiçbir şey yazılmaz):

| Öznitelik | Sahip | Kural |
|---|---|---|
| Kontrol `id` | Tüketici verdiyse tüketici, yoksa field | Kayıtta bir kez okunur; sonradan değişirse dev uyarısı, label eski id'de kalır |
| Label `for` | Field | Statik `for` dev uyarısı |
| `aria-describedby` | Field | Kayıtlı error varsa error id'leri, yoksa hint id'leri; ikisi de yoksa yazılmaz. `[invalid]=true` + error yok → hint'ler |
| `aria-invalid` | Field: `[invalid]`, yoksa form direktifi (§6) | `[invalid]` boolean → `'true'` / `'false'` (kazanır); `undefined` + form direktifi → türetilen; `undefined` + direktif yok → yazmaz (native `:user-invalid` çalışır) |
| `required`, `disabled`, `readonly` | Tüketici / form direktifi | Field yalnız okur (`*`, `data-required`, `data-disabled`) |

- **Dev uyarıları** (`ɵdevWarn`, öznitelik başına bir kez): statik ya da bağlı `aria-describedby` / `aria-invalid`, statik `for`, sonradan değişen id, ikinci kontrol (ilk kayıt kalır), field dışında kullanılan parça. Production'da son yazan kazanır.
- **Field hiçbir şeyi gizlemez:** hatanın ne zaman orada olduğuna şablon karar verir (`@if`). `data-invalid` ve `aria-invalid` aynı değerden gelir (`[invalid]` ya da form direktifi).
- **Kodla reset çözüldü:** `[invalid]` verildiğinde ya da form direktifi olduğunda reset sonrası `'false'` yazılır; birleşim kuralı `:user-invalid:not([aria-invalid=false])` tarayıcının kalıcı `:user-invalid`'ini nötrler (dört yol, `field.forms.spec.ts`). Form direktifsiz ve `[invalid]`'siz field ile field'sız input'ta sorun sürer (kontrol grubu).
- **Duyuru:** error'a `role="alert"` verilmez (her tuşta gürültü); hata describedby ile odakta okunur.
- **`*`:** dekoratif, `aria-hidden`; zorunluluğu native `required` bildirir (ARIA snapshot `textbox "Email"`).
- **input-group addon'u** (Karar 5-A): otomatik bağ yok; anlamı etikete ya da ipucuna yazılır. Grup `role` / `aria-*` almaz.
- **Kontrast** (`field.contrast.spec.ts`, `--arn-background` / `--arn-card`): label açık 19.79, koyu 18.96 / 17.16; hint 4.73, 7.63 / 6.91; error ve `*` 4.76, 6.84 / 6.19.

## 6. Form uyumu

- **Form durumundan `invalid`** (decisions 2026-12 "ArnField form durumu"): `[invalid]` `undefined` iken `contentChild(NgControl, {descendants: true})` okunur; türetilen = `control.invalid &&` tetikleyici (`injectArnConfig().forms().showErrorsOn`: `touched` → `control.touched`, `dirty` → `control.dirty`). NgControl yoksa `undefined`. Pending / disabled kontrolü yok: klasikte `invalid` tek status enum'ından gelir (PENDING ve DISABLED'da `false`); Signal Forms'ta disabled'da `invalid()` `false`, ama başka bir validator beklerken bilinen hata varsa `invalid()` `true` kalır (`FieldState.invalid` dokümanı) ve field `'true'` yazar (iki-async ölçümü, testte). Değer `registry.connectInvalid`'e verilen kaynaktan geçer (`aria-invalid`, `data-invalid` aynı yol).
- **Reaktiflik:** klasik getter'lar `untracked`; `control.events` aboneliği bir `tick` signal'ini artırır, `computed` onu ve getter'ları okur. `NgControlStatus` getter'ları ve `_touched` gibi iç alanlar kullanılmaz. `[formField]`'da `InteropNgControl` kendi kontrolüdür, `events`'i yok (tipte var, runtime'da `undefined`: `?.` koruması); getter'ları signal okur.
- **Takip `ngAfterContentChecked`'te:** sorgu yenilendikten sonra, field'ın host binding'lerinden önce çalışır. Direktif ya da `.control` kimliği değişince (`@if`, `[formControl]` başka kontrole, başka `[formGroup]`) eski abonelikten çıkılır, yenisine abone olunur, tick artar; `DestroyRef`'te çıkılır. `ngDoCheck` sorgudan önce çalıştığı için ilk render'da abone olamıyordu (mutasyonla ölçüldü). **Sınır:** bu boşluk davranış testlerinde görünmez; klasik yolda `NgControlStatus` host binding'i `_touched` / `_status` signal'leriyle aynı görünümü yeniler ve geç aboneliği maskeler. Mekanizma abone sayısıyla kilitli (ilk render'dan hemen sonra `activeSubscribers === 1`).
- **`updateOn: 'blur'`** (ölçüldü, üç motor): yazarken touched / dirty değişmez; blur'da ikisi birlikte `true` olur, iki tetikleyici de blur'da açılır. Testte satır satır kilitli; `'submit'` ölçülmedi (ROADMAP).
- Dört yol × input/textarea `field.forms.spec.ts`'te; form durumu `field.form-state.spec.ts`'te.
- `[formField]`: şemadaki `required()` native `required`'ı yazar, `*` görünür (`afterNextRender` okuması).
- `ngModel`: `#m="ngModel"` (exportAs) NgModel'i verir, `ArnInput`'u değil; `[invalid]="!!m.invalid && !!m.touched"`. Değer kodla boşaltılırsa (reset yok) touched kalır, field "invalid" der (doğru davranış, spec'te).
- **OnPush ve kodla değişiklik:** docs Errors örneği (OnPush, `[invalid]` yok) `setTimeout` içinden `markAsTouched()` / `reset()` sonrası yenileniyor. `aria-invalid`'i field'ın `events` aboneliği yeniler. Hata öğesinin `@if (showError())`'ı ise şu yolla yenilenir: `NgControlStatus` host binding'leri `AbstractControlStatus` üzerinden kontrolün `_touched()`, `_pristine()`, `_status()` signal'lerini ve form direktifinin `_submitted()` signal'ini okur (dahili; `@angular/forms` 22.2.6 `forms.mjs:2367`, 22.3.3 `forms.mjs:2401`, okundu). `field-examples.spec.ts`'te kilitli.

## 7. Kısıtlar ve kararlar

- **shadcn sapması:** hata durumunda etiket rengi değişmez (shadcn'de destructive olur). Gerekçe: renk tek başına bilgi taşımasın; hata kontrolün kenarlığı ve hata metniyle görünür.
- `size` yok: etiket `--arn-text-sm`; `data-size` DI ile aktarılmaz kuralı (2026-12). Sonradan eklenebilir, kırıcı değil.
- **Modül düzeyi id sayacı:** sunucuda istekler arası büyür, istemci 1'den başlar; hydration sonrası id'ler değişir (istemci yeniden yazar, kendi içinde tutarlı).
- **SSR:** `[formField]` kaynaklı `required`'ın sunucu çıktısında olmayabileceği [Tahmin] (sunucuda observer yok). Testler `PLATFORM_ID` server ile tarayıcıda; gerçek `@angular/ssr` smoke ölçülmedi (ROADMAP).
- Sonradan disabled yapılan `fieldset` izlenmez (observer yalnız kontrolün öznitelikleri); kayıt ve ilk render'da okunur.
- Reddedilen: girdi tabanlı API (`label="…"`; içerik override'ı yok), tüketici `aria-describedby`'sini listeye eklemek, grup addon'larını taramak (DOM araması), hata durumunda etiketi boyamak.
- `effect` gerekçesi: Renderer yazımı DOM'a yan etki; host binding kullanılamaz (yukarı).
- **Satır içi kontrol yerleşimi** (checkbox; ileride radio / switch): kontrol `registerControl(element, { orientation: 'horizontal' })` ile kaydolur (tip `FieldHost` içinde satır içi, yeni ɵ export yok); registry `orientation` signal'i → host `data-orientation="horizontal"` (kayıt kalkınca `null`). Kontrol kendi host'una `data-field-control="inline"` yazar (yalnız field içinde). `field.css`: `grid-template-columns: auto minmax(0, 1fr)`, `grid-auto-flow: dense` (kontrol şablonda nerede olursa 1. satır 1. sütun), `align-items: start`; işaretsiz doğrudan çocuklar `grid-column: -2` (etiket, hint, error, yabancı `<p>` / `<div>` / `arn-badge`); etiket `margin-block-start: calc((1rem - 1lh) / 2)` (ilk satır kutuya ortalı; `--arn-text-sm-line-height` oran olduğu için `calc`'ta bildirimi düşürür, ölçüldü: margin 0). Davranış işarete bağlı değil (yön DI'dan).
- **Sınırlar:** kontrol field'ın doğrudan çocuğu olmalı; `<div>` ile sarılırsa sarıcı işaretsiz çocuktur, metin sütununa, etiketin altına düşer ve 1. sütun boş kalır, metin `column-gap` kadar içeri kayar (ölçüldü, docs'ta). Tüketicinin yabancı öğesindeki bölünmez tek kelime tüketicinindir (field ona `overflow-wrap` yazmaz).

## 8. Testler

- `field.spec.ts` (48): API; id / for (statik id, textarea, iki field, grup DI, çıplak input, `@if` kontrolü, ikinci kontrol); describedby (sıra, geçiş, error önce, `invalid=true` + yalnız hint, gizleme yok, parça yok); aria-invalid (undefined + `:user-invalid`, true / false / undefined, grup); `*` + ARIA snapshot; disabled + fieldset; dev uyarıları; Bitti (a) ve (c); görünüm (gap, label, renk, RTL, 320px); token'lar; axe dört mod; SSR.
- `field.forms.spec.ts` (24): dört yol × iki eleman; formdan disabled; `[formField]` zamanlaması; kodla reset (üç yol × grup / yalın × field / field yok) + FormControl tam döngü + ngModel kodla boşaltma.
- `field.form-state.spec.ts` (26): dört yol + iki grup içi yol (kullanıcı); timer'da kodla değişiklik (başka CD yok); ngModel gecikmeli `[required]`; render öncesi touched+invalid (tek `detectChanges`); klasik PENDING (kontrollü Promise, `invalid` `false`); Signal Forms iki async (biri hatayla çözüldü, öbürü bekliyor → `'true'`); disabled; `[invalid]` override; direktif yok; `touched` / `dirty` (çalışırken değişen); swap / form grubu / `@if` / destroy + abonelik sayacı (public `events` sarılır) + NG0100 yok (`provideCheckNoChangesConfig({exhaustive: true})`, test-only, `@developerPreview`; NG0100 loglanmaz, fırlatılır ve `whenStable`'ı reddeder: kontrol testi bilerek NG0100 üreten bileşenle `render`'ın reddedildiğini gösterir); `[formField]` `events` yok; `updateOn: 'blur'`.
- `field.contrast.spec.ts` (4), `public-api.spec.ts` (1). Core `public-api.spec.ts` ɵ listesi.
- Satır içi yerleşim `checkbox.field-layout.spec.ts`'te (15, üç motor; [checkbox.md](checkbox.md) §8): sıra iki yön, RTL, yabancı öğe, ilk satır hizası (tek / çok satır), tek sınıf override, tüketici `grid-column`, kural yalnız `grid-column`, etiketsiz, sarılmış kontrol, yalnız field'da işaret, input'ta öznitelik yok, NG0100 + kaldırma, 320px, SSR. Mutasyonlar 7 / 7 kırmızı.
- Kırmızı-önce: 16 mekanizma (kayıt, id, for, describedby dalları, `'false'`, observer, `required` gözlemi, grup DI, …), her biri sha256 ile geri yüklendi.
- Docs: sayfa spec'i, örnek spec'leri (OnPush kodla değişiklik dahil), `forms-code.spec.ts` (Forms kod bloğunun üç snippet'i aynen render edilir).
- Bitti (b) uygulanmaz: açılma / kapanma yolu ve olayı yok.
- Boşluk: ekran okuyucu (NVDA / VoiceOver / TalkBack) elle, gerçek autofill, gerçek Safari / iOS, gerçek SSR.

## 9. Bağlantılar

- Kod: `projects/ui/field/src/`, `projects/ui/core/src/forms/field-host.ts`
- Doküman sayfası: `/field` (`projects/docs/src/app/pages/field/`, beş örnek)
- İlgili: [input.md](input.md), [input-group.md](input-group.md), [rules/forms-a11y.md](../rules/forms-a11y.md)
