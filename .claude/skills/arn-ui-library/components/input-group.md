# input-group (`ArnInputGroup`)

<!-- En fazla 150 satır. Kurallar: ../rules/component-files.md. Karar: ../decisions/2026-12.md "ArnInputGroup uygulaması", "Firefox 121" ve "Input variant". -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | `arn-input-group` (yalnız element; sarmalayıcı, native eleman tüketicinin `input[arnInput]`'u) |
| Entry point | `@arn-ng/ui/input-group` (`ArnInputGroup`, tip `ArnInputVariant`) |
| Tür | element |
| Sınıf adları | `ArnInputGroup`; CSS `.arn-input-group`, öznitelikler `data-size`, `data-variant`; tüketici sınıfı `.arn-input-group-spinner` |
| Kapsam | Bir `input[arnInput]` + başında/sonunda `<svg>` ikon, metin addon'u, `button[arnButton]`, spinner. Kapsam dışı: `<textarea>`, birden çok input, `number` / `date` / `file` |
| Dosya yolları | `projects/ui/input-group/src/input-group.ts`, `input-group.css`, `input-group.spec.ts`, `input-group.variant.spec.ts`, `input-group.contrast.spec.ts` |

## 2. Mimari ve CDK

- `@Component`, şablon `<ng-content />`, `ViewEncapsulation.None`, OnPush. Girdiler `size` ve `variant`; `size` (`ɵinjectArnDefault('input', 'size', this.size)` → `data-size`; girdi > `defaults.input.size` > global `size` > `md`; ayrı `defaults` anahtarı yok, [config-defaults.md](config-defaults.md)). İçteki input kendi config'inden okur: grup `size='sm'` iken `defaults.input.size: 'xl'` içteki input'u `xl` yapar. `role` / `aria-*` / klavye davranışı yok; grup sekme durağı değil.
- **`variant`** (`outline` varsayılan, `filled`): `defaults.input.variant`'ı okur, içteki input'a geçirilmez. Kutuyu grup çizdiği için ikisi farklıysa görünüme grubunki karar verir: dolgu, addon ve placeholder rengi, `filled` + readonly'nin kesikli kenarlığı. İçteki input yine çıplak kalır (group × input × readonly matrisi spec'te).
- **Taraf DOM sırasından:** input'tan önce = baş, sonra = son. Taraf girdisi yok.
- **Görünüm grupta:** kenarlık, radius, zemin, hover, odak halkası, hata, readonly, disabled gruba taşınır; içteki input çıplak. Durumlar `:has(> .arn-input…)` ile input'tan okunur (doğrudan çocuk).
- **TS import'u yok:** `@arn-ng/ui/input` ve `@arn-ng/ui/button` import edilmez; FESM yalnız `@angular/core` + `@arn-ng/ui/core` (`check:peers`).
- **Tıklayınca odak (`(click)`):** dolgu, ikon, metin addon'u → `input.focus()`. Yapmaz: `button, a, input, select, textarea, label, [tabindex]` (ve içleri), disabled input, `defaultPrevented`, grubun içinde seçili metin varken (sayfanın başka yerindeki seçim engellemez).
- **Odağı koruma (`(mousedown)`):** input odaktayken dolgu/ikon/addon'a sol tık `preventDefault` → blur yok, `touched` olmaz, `:user-invalid` değişmez. Bedeli: input odaktayken addon metni fareyle seçilemez (odak yokken seçilebilir). Sınama: odaktayken sentetik `mousedown`'ın `defaultPrevented` olması (üç motor); gerçek fare sürüklemesiyle odak yokken seçim Chromium ve WebKit'te (Firefox'ta skip: başka worker sayfasının fare olayı sürükleme seçimini düşürüyor, `rules/quality.md`), odaktayken seçimsiz kalma üç motorda (Firefox'ta zayıf kanıt).
- **İmleç (CP2b/c):** `focus()`'tan sonra hedef input'tan sonraysa ve seçim 0/0 ise imleç sona. "Sonra": çocukta DOM sırası; hedef grubun kendisiyse (dolgu/boşluk) grubun hesaplanan `direction`'ında input'un inline-end tarafı (LTR `clientX > input.right`, RTL `clientX < input.left`; input `dir="ltr"` olsa da). `selectionStart === null` (email) → hiçbir şey. WebKit `focus()`'ta tüm değeri seçer (0/4): dokunulmaz.
- Yalnız olayda DOM okur → SSR güvenli.

## 3. Token'lar

Hiçbiri tanımlanmaz, yedekle okunur. Input'un aynı iş için token'ı varsa önce o okunur (container'daki `--arn-input-*` grupları da değiştirir; grup token'ı kazanır). `<s>` boyut, `<n>` xs/sm 2, md/lg 3, xl 4.

| Ad | Yedek | Zincir |
|---|---|---|
| `--arn-input-group-height` | `var(--arn-input-height, max(var(--arn-control-min-size), calc(var(--arn-control-height-<s>) * var(--arn-density))))` | input |
| `--arn-input-group-padding-inline` | `calc(var(--arn-spacing) * <n> * var(--arn-density))` | — |
| `--arn-input-group-gap` | `var(--arn-control-gap-<s>)` | — |
| `--arn-input-group-font-size` | host'ta `var(--arn-input-font-size, var(--arn-control-font-size-<s>))`, input `inherit`; coarse'ta input `var(--arn-input-group-font-size, var(--arn-input-font-size, 1rem))` | input |
| `--arn-input-group-icon-size` | `var(--arn-control-icon-size-<s>)` (yalnız doğrudan çocuk `<svg>`) | — |
| `--arn-input-group-radius` | `var(--arn-input-radius, calc(var(--arn-radius) * 0.8))` | input |
| `--arn-input-group-bg` | `var(--arn-input-bg, transparent)`; readonly `var(--arn-input-bg, var(--arn-muted))`; `filled` (readonly dahil) `var(--arn-input-bg, var(--arn-input-filled-bg, var(--arn-muted)))` | input |
| `--arn-input-group-border-color` / `-hover` / `-invalid` | input'un aynı adlı token'ı, sonra `--arn-input` / `color-mix(in oklab, --arn-input 70%, --arn-foreground)` / `--arn-destructive` | input |
| `--arn-input-group-ring-color` | `var(--arn-input-ring-color, var(--arn-ring))`, hale %50; hata halesi %30 destructive | input |
| `--arn-input-group-addon-color` | `--arn-muted-foreground`; `filled`'da `color-mix(in oklab, var(--arn-muted-foreground) 90%, var(--arn-foreground))`; readonly'de `--arn-foreground` (açıkta muted <4.5) | — |
| `--arn-input-group-spinner-duration` | `1s`; reduced-motion × 3 | — |

Grubun ayrı bir `filled` token'ı yoktur; `--arn-input-filled-bg` ikisini de boyar. Placeholder: `--arn-input-placeholder-color`, yedeği dolgusuz grupta `--arn-muted-foreground`, `filled` ya da readonly'de addon karışımı.

Docs Styling iki tablo kümesini `componentTokenMismatches` ile ayrı doğrular (`--arn-input-group-*` ve grubun okuduğu `--arn-input-*`).

## 4. Override rehberi

- **Global / container:** token'ı container'a ver; grup ve içteki input izler.
- **Tek örnek:** grubun kuralları `@layer arn.components` içinde: katmansız tek sınıf kazanır, içteki input'ta da, iki yükleme sırasında (cascade.spec C2).
- **İçteki input:** grubun ona yazdığı kurallar (0,1,0): tek sınıf berabere, sonra yüklenen stil kazanır. Docs production derlemesinde ölçüldü (üç motor): global stylesheet önce yüklenir → kaybeder; bileşen stylesheet'i `[_ngcontent-…]` ile (0,2,0) → kazanır. Güvenli yol: `.your-group > .arn-input`.
- **Font token'ı** grupta ya da container'da; içteki input'a verilirse masaüstünde etkisiz (inherit).
- **Gap / padding token'la verilir:** input kutusu ve uçtaki düğme margin'i token'ları okur; grupta sınıfla verilen `padding-inline` / `gap`'i izlemez.

## 5. Davranış ve a11y

| Tuş | Davranış |
|---|---|
| Tab / Shift + Tab | Input'a, sonra gruptaki düğmelere (native) |
| Enter / Space | Odaktaki düğmeyi çalıştırır (native) |

- **Odak halkası:** `:has(> .arn-input:focus-visible)` → kenarlık `--arn-ring` + 3px %50 hale + saydam outline (forced-colors). Düğmeye odak grubun halkasını açmaz; düğme kendi halkasını çizer (xs'te grubun dışına 3px taşar).
- **Hata:** input.css ile aynı birleşim `[aria-invalid='true'], :user-invalid:not([aria-invalid='false'])`; hata + odak %30 destructive hale; hata hover'ı yener.
- **Kodla reset:** kullanıcı düzenledikten sonra `FormControl.reset()`, signal form modeli `''`, `ngModel` `''` → `:user-invalid` açık kalır, grup kırmızı kalır (üç motor, grup ve yalın input); yalnız native `<form>.reset()` temizler. Docs: `[attr.aria-invalid]` her zaman `'true'` / `'false'` bağlanır; bedeli tarayıcının kendi hata görünümünden vazgeçmek. `arn-field` içinde çözüldü: `[invalid]` ile field `'false'` yazar ([field.md](field.md) §5).
- **disabled:** grup `opacity: .5` + `not-allowed`; içteki input ve disabled düğme ikinci kez soluklaşmaz. Grup düğmeleri kapatmaz (tüketici). `fieldset[disabled]` izlenir.
- **readonly:** zemin `--arn-muted`, addon `--arn-foreground`; `filled` grupta ayrıca kesikli kenarlık. Hover yok (disabled/readonly).
- **Loading sözleşmesi:** girdi yok. Input `aria-busy="true"` (disabled değil), `<svg class="arn-input-group-spinner" aria-hidden="true">`, sonuç her zaman DOM'da duran `role="status"` ile.
- **Cursor:** grup ve addon `text`; düğme `default` (üç motor); link Chromium/Firefox `pointer`, WebKit `auto` (Playwright; WebKit'in gösterdiği imleç ölçülmedi).
- **Kontrast** (`input-group.contrast.spec.ts`, 2 tema × `--arn-background` / `--arn-card` × 8 çift): kenarlık, hover, odak, hata 3:1; addon 4.5:1; ikon 3:1; readonly addon `--arn-muted` üstünde. Disabled muaf.
- **Hedef boyut:** xs compact 24px; içindeki 24×24 düğme grubu büyütmez.

## 6. Form uyumu

Grup form kontrolü değil; içteki native input dört yolda çalışır (spec'te kısa smoke: değer gidiş-dönüş + disabled). Kodla reset sınırı §5.

**`arn-field` içinde:** içteki input field'a DI ile kaydolur (grup kodu değişmedi); `label for` içteki input'u gösterir. Grup `role` / `aria-*` almaz; ikon `aria-hidden`, düğme kendi adıyla ayrı Tab durağı, açıklamaya girmez. Metin addon'u hiçbir şeye bağlanmaz: anlamı etikete ya da ipucuna yazılır ([field.md](field.md) §5).

## 7. Kısıtlar ve kararlar

- **(0,1,0) sapması:** içteki input ve xs düğme kuralları `.arn-input-group > :where(…)`; aynı katmandaki input.css / button.css (0) her yükleme sırasında yenilir (iki stil sırası spec'te). component-css.md "seçiciler `:where()` içinde" kuralından bilinçli sapma; katmansız tüketici kuralına karşı koruma değildir (eleman reset'i ezer: cascade.spec F1).
- **Input kutusu (autofill için):** komşu ikon/metin/spinner tarafında `margin-inline: -gap` + `padding-inline: gap`; `:first-child` başta, `:last-child` sonda grubun padding'i; kenar köşeleri `grup radius - --arn-border-width`, diğerleri 0. Metin 1px bile kaymaz (100 düzen × 3 motor önce/sonra). Boyut başına kural: iç değişken (`--_…`) stylelint `custom-property-pattern`'e, `--arn-input-group-…` adı "token tanımlanmaz" kuralına takılır.
- **Uçtaki düğme:** `:first-child` / `:last-child` `.arn-button` kenar tarafında `margin = gap - padding` (boyut başına) → iki yanında gap; komşu input o tarafta margin/padding 0. Uçta olmayan düğme ve iki düğmeden ilki: input boşluğu kaplar. `display: none` son düğme hâlâ `:last-child`: metin kaymaz, önündeki görünür düğmenin arkasında padding kalır → düğme `@if` ile kaldırılır (docs).
- **xs düğme zemini:** `background-clip: padding-box` (yalnız xs, doğrudan çocuk `.arn-button`); button.css'in `background` kısaltması clip'i sıfırladığı için (0,1,0). Ghost/secondary'de grup kenarlığı düğme boyunca görünür (piksel, üç motor, açık/koyu, rest/hover/active). **Outline sınırı:** xs'te kendi kenarlığını grubunkinin üstüne çizer (açıkta belirgin); kod yok, docs ghost önerir.
- **Autofill:** `:autofill` kuralı / box-shadow hilesi yok, tarayıcı rengi ezilmez. Elle (kullanıcı): uçtaki input'ta zemin grup kenarlığına kadar; sonda düğme varken düğmeden önce biter (kabul). Yeni yerleşimle elle (kullanıcı, Windows): Chrome autofill koyu ve açık temada sorunsuz; Firefox parola autofill'i koyu ve açık temada sorunsuz (zemin input'un baştaki kenarlığına kadar, uçtaki düğme alanından önce biter). Edge autofill, macOS Safari ve iOS ÖLÇÜLMEDİ.
- **Edge yerel parola gözü:** kendi göz düğmesi olan parola alanında Edge kendi düğmesini de gösterir (kullanıcı gördü). Kütüphane kural eklemez; docs örneği ve docs metni tüketiciye ayrı bir `.arn-input-group > .arn-input::-ms-reveal { display: none }` kuralı verir (seçici listesine konmaz). Kuralla elle bakıldı (kullanıcı, Edge, Windows): yerel göz görünmüyor, yalnız örneğin düğmesi var.
- **Tam genişlik:** `inline-size: 100%`, `min-inline-size: 0` (flex satırında yanındaki düğmeye kadar).
- **Firefox 121:** `:has()` tabanı yükseltti (karar).
- Reddedilen: taraf girdisi, `loading` girdisi, grubun düğmeleri kapatması, `:autofill` renk kuralı.

## 8. Testler

- `input-group.spec.ts` (88): seçici, girdiler; 5 boyut × 2 density px; config önceliği; DOM sırası LTR/RTL; çıplak input + iki stil sırası; input kutusu geometrisi (boyut × density × yön), köşeler, gizli kardeş, token'lar; uçtaki düğme (eşit boşluk, iki düğme, uçta olmayan, `display: none`); genişlik; odak (Tab, fare, dolgu/ikon/addon, interaktif hedefler, disabled, seçim, gerçek sürükleme (odak yokken Firefox'ta skip), odağı koruma (sentetik `mousedown` dahil)); imleç (addon, dolgu/boşluk LTR/RTL, `dir="ltr"` input, email); xs düğme clip (gerçek hover/press); görünüm ve durumlar; hata birleşimi; kodla reset (12); font; token'lar; spinner + reduced motion; forms smoke; axe dört mod; SSR.
- `input-group.variant.spec.ts` (18): `data-variant`, config, içteki input'a geçmez; group × input × readonly matrisi; durumlar; token zinciri; kontrast + axe.
- `input-group.defaults.spec.ts` (6): grup ve içteki input `defaults.input.size`'ı okur; grup `size`'ı içteki input'a geçmez; bölüm, `setDefaults`, kontrol iddiaları.
- `input-group.contrast.spec.ts` (32).
- Sabotajla doğrulanan: `inline-size: 100%`, negatif margin'ler, imleç dalı, yön kaynağı.
- Otomatik testte yok, elle bakıldı (Windows): Chrome autofill ve Firefox parola autofill'i (koyu, açık), Edge `::-ms-reveal` kuralı.
- Boşluk: Edge autofill, macOS Safari ve iOS autofill, gerçek Safari/iOS coarse.

## 9. Bağlantılar

- Kod: `projects/ui/input-group/src/`
- Doküman sayfası: `/input-group` (`projects/docs/src/app/pages/input-group/`, 11 örnek)
- İlgili: [input.md](input.md), [button.md](button.md), [field.md](field.md)
