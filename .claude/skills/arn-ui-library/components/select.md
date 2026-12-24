# select (`ArnSelect`)

<!-- En fazla 150 satır. Kurallar: ../rules/component-files.md. Karar: ../decisions/2026-12.md "ArnSelect API", "ArnSelect davranışı", "Select yükleme göstergesi". -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | `arn-select` (element; içinde native `button[role=combobox]`); şablonlar `ng-template[arnSelectOption]`, `ng-template[arnSelectValue]` |
| Entry point | `@arn-ng/ui/select`: `ArnSelect`, `ArnSelectOptionTemplate`, `ArnSelectValueTemplate` ve tipler `ArnOptionAccessor`, `ArnOptionField`, `ArnSelectValue`, `ArnSelectOptionContext`, `ArnSelectValueContext` (`public-api.spec.ts`) |
| Tür | element (+ iki şablon directive'i) |
| Sınıf adları | `.arn-select`, `-trigger`, `-value`, `-icon`, `-clear`, `-loading` (gizli metin); panelde `-panel`, `-list`, `-group`, `-group-label`, `-option`, `-option-label`, `-check`, `-status`; ikisinde `-spinner` |
| Durum öznitelikleri | host `data-size`, `data-variant`, `data-placeholder`, `data-clearable`, `data-disabled`, `data-readonly`; panel `data-size`; seçenek `data-active`, `data-focus-visible` (`data-index` iç) |
| Kapsam (1a) | Tek seçim, grup, kapalı seçenek, iki şablon, yer tutucu, temizleme, yükleniyor / boş. Kapsam dışı: `arn-input-group` içinde kullanım (1b), çoklu seçim, panelde arama, sanal kaydırma |
| Dosya yolları | `projects/ui/select/src/`: `select.ts/.html/.css`, `select-panel.ts/.html` (iç), `select-keys.ts`, `select-core.ts`, `select-templates.ts`, `select.types.ts` |

## 2. Mimari ve CDK

- **`FormValueControl`** (`import type`), CVA yok. FESM `@angular/core`, `common`, `@angular/cdk/a11y` ve core'u import eder; yeni ɵ export yok (`ɵARN_FIELD`, `ɵinjectArnDefault`, `ɵdevWarn` yetti).
- **Seçenek = veri.** `groupOptions` (`select-core.ts`) seçenekleri okur, gösterim sırasına dizer, `SelectItem` üretir. `groups` computed'ı yalnız panel açıkken okunur; kapalı select yalnız kendi değerinin etiketini arar.
- **Panel ayrı iç bileşen** (`ArnSelectPanel`): dinleyiciler ve effect'ler yalnız açıkken var. 200 kapalı select'te maliyet yok (§7 ölçüm). Tıklama ve `pointermove` listede tek dinleyici, `Renderer2` ile: şablonda olsaydı her fare hareketi view'ı kirletirdi.
- **`SelectKeys`:** CDK `ListKeyManager` (ok, Home / End, PageUp / PageDown) düz veri üzerinde. `ActiveDescendantKeyManager` kullanılmadı: öğelerde `setActiveStyles` ister, bizde öğe veridir. Harfle arama CDK'nın değil: o duraklama bekler (harf + Enter eskiyi seçer) ve dile bakmadan `toLocaleUpperCase()` ile karşılaştırır.
- **Overlay:** `ArnOverlayService`, preset `dropdown`, origin tetikleyici, odak tetikleyicide kalır (`aria-activedescendant`). z-index, Escape, dışa tıklama, kaydırma izleme serviste.
- **Config:** `defaults.input.size` / `.variant` (select'in ayrı alanı yok: metin alanı gibi duran her kontrol aynı varsayılanı alır), `messages.select`, `locale` (arama), `forms.showErrorsOn`.
- **Tipler** (`select.types.ts`): `ArnSelect<T, const K, R>`; `K` = `optionValue` alan adı, `R` = fonksiyonun dönüşü, değer tipi `ArnSelectValue<T, K, R>`. `NoInfer` tipi yalnız `options`'tan çıkarır. `npm run check:select-types` (CI, `build:ui`'den sonra) 19 doğru şablonun derlendiğini, 17 yanlışın hata verdiğini `ngc` ile denetler.

## 3. Token'lar

Tanımlanmaz, yedekle okunur; `@layer arn.components`, `:where()`. Tetikleyicinin token'ları önce `--arn-input-*`'e düşer: input teması select'e de ulaşır.

| Ad (`--arn-select-…`) | Yedek |
|---|---|
| `height`, `padding-inline`, `font-size` | `--arn-input-<aynı>`, sonra boyut formülü ([tokens-sizes.md](tokens-sizes.md)) |
| `icon-size` | `--arn-control-icon-size-<boyut>` |
| `radius`, `bg`, `fg`, `filled-bg`, `placeholder-color` | `--arn-input-<aynı>`, sonra input'un yedeği |
| `border-color`, `-hover`, `-invalid`, `ring-color` | `--arn-input-<aynı>`, sonra input'un yedeği |
| `icon-color`, `group-color` | `--arn-muted-foreground` |
| `spinner-duration` | `1s`; reduced-motion'da × 3 (preset `spinnerDuration`) |
| `panel-bg`, `panel-fg`, `panel-border-color` | `--arn-popover`, `--arn-popover-foreground`, `--arn-border` |
| `panel-radius`, `panel-shadow` | taban × 0.8, `--arn-shadow-md` (yeni global token) |
| `panel-max-inline-size`, `panel-max-block-size` | `24rem`, `20rem` (yer azsa daha kısa) |
| `option-active-bg`, `option-active-fg`, `option-radius` | `--arn-accent`, `--arn-accent-foreground`, taban × 0.6 |

İç değişkenler `--_arn-select-*`; `--_arn-select-available` = tetikleyicinin üstündeki ya da altındaki büyük boşluk (panel yazar).

## 4. Override rehberi

- **Tetikleyici:** container ya da host'ta token veya sınıf.
- **Panel `<body>` sonundadır:** container'daki panel token'ı ULAŞMAZ. `:root`, preset (`components.select`) ya da `panelClass` ile verilen sınıf. Yön, renk şeması ve density ulaşır.
- **Preset:** boyut dışı token'lar; `filled.bg` ayrı ([theme-preset.md](theme-preset.md)).

## 5. Davranış ve a11y

| Tuş | Kapalı | Açık |
|---|---|---|
| Enter, Space | Açar | Aktif seçeneği seçer; arama sürerken boşluk aramaya girer ("New York") |
| ArrowDown / ArrowUp | Açar | Sonraki / önceki (kapalı seçenek atlanır, sarmaz) |
| Home / End, PageUp / PageDown | – | İlk / son, on seçenek |
| Harf | Açar ve eşleşene gider | Eşleşene gider (500 ms; aynı harf eşleşenler arasında döner) |
| Escape / Tab | – | Kapatır, değer kalır / kapatır ve odak ilerler, seçmez |
| Delete / Backspace | `clearable` ise temizler | – |

- **Açılış:** seçili, yoksa ilk seçilebilir seçenekte. Seçiliyi yeniden seçmek yalnız kapatır.
- **Aktif seçenek:** dolgu her zaman, `--arn-ring` çerçevesi yalnız klavyede (≥3:1; dolgu tek başına yetmez). Fare altındaki listenin kayması aktifi değiştirmez (`movementX/Y` 0).
- **Arama dile göre:** `Intl.Collator(locale, { sensitivity: 'base' })`. tr'de `i` → İstanbul, `ı` → Isparta, ç ğ ö ş ü ayrı harf; en'de `i` → Isparta, `c` → Çorum da bulunur.
- **Enter render'dan sonra seçer** (`afterNextRender`): aynı anda listeden kalkan seçenek seçilmez.
- **Kullanıcı seçimi sırası:** `value` → host'tan `input`, `change` (bubbles, composed; popover kaydırmada kapanmasın diye, [overlay-scroll.md](overlay-scroll.md)) → `optionSelect` (seçenek ya da `null`). Kodla değişiklik hiçbirini üretmez.
- **Listede olmayan değer** silinmez. Bütün nesne kendi etiketini gösterir; anahtar (`optionValue`) yer tutucu + dev'de tek uyarı, seçenekler boşken ya da `loading`'de uyarı yok.
- **Etiket tıklaması** native select gibi odaklar, açmaz: tarayıcının ürettiği tıklama tetikleyicinin dışındaki noktayı taşır (`isFromLabel`); (0, 0) script / ekran okuyucudur, açar.
- **`mousedown` engellenir ve odak elle verilir:** WebKit düğmeye tıklamada odak vermez, odaklıyı blur eder.
- **ARIA:** `aria-controls` yalnız açıkken; durum metni `role="status"` listbox'ın DIŞINDA; gruplar `role="group"` + `aria-labelledby`. Temizle düğmesi `tabindex="-1"`.
- **Yükleme:** `loading` iken okun yerinde aynı ölçüde spinner (kutu, metin ve temizle düğmesi kaymaz), panelde "Loading…" yazısının başında aynısı; "No options"ta yok. Çizim ve hareket badge / input-group'unki. Açma, değer, klavye değişmez. Disabled ve readonly'de de görünür.
- **Yükleme, ekran okuyucu:** düğmenin içinde görünmeyen `.arn-select-loading` metni (`messages.select.loading`), değerle birlikte okunur; spinner'lar `aria-hidden`. Düğmede `aria-busy` YOK: desteği kısmi, çoğu okuyucu yok sayar, JAWS'ın içeriği gizlediği bildirilmiş. `aria-describedby` de yok: sahibi `arn-field`. Live region yok: sayfadaki her select aynı anda duyururdu.
- **Spinner kontrastı** (açık / koyu): outline 4.74 / 7.66, filled ve readonly 4.35 / 5.86, panel 4.74 / 6.94. Disabled 1.96 / 2.68: okla aynı soluklaşma, WCAG'de muaf.
- **Dokunmatik:** `pointer: coarse`'ta seçenek ≥ 2.75rem, yazı 1rem.

## 6. Form uyumu

- Dört yol: ilk değer, seçim, `null`, disabled, reset, required, `updateOn: 'blur'`, field içinde `aria-invalid` (`select.forms.spec.ts`).
- **`touch`** yalnız odak select'ten çıkınca. Panel açılması, seçim, pencerenin odağı kaybetmesi üretmez.
- **`touched` / `dirty` varsayılanı `true`:** `FormValueControl` `boolean` ister (`undefined` olamaz). Formsuz `invalid` böylece hemen görünür; form direktifi ikisini de yazar.
- **Field:** `aria-invalid`'i field yazar, select kendi hatasını field dışında gösterir. `*` için registry `aria-required="true"`'yu da okur ([field.md](field.md) §2).
- `Validators.required` referansla verilir (sarılmış hali `required`'ı açmaz, [checkbox.md](checkbox.md) §6).
- **Tip denetimi:** `[(value)]` ve `[formField]` denetlenir; `[formControl]`, `formControlName`, `ngModel` denetlenmez (docs). Şablon içi ok fonksiyonu `[optionValue]`'da değer bağlıyken yanlış hata verir: fonksiyon sınıfta durur.

## 7. Kısıtlar ve kararlar

- **shadcn'den sapma:** kutu bizim input'umuzun kutusu (variant, `xl`, density); seçenek çerçevesi (shadcn'de yalnız dolgu, 3:1 sağlamaz); seçili işareti sağda aynı. Üst / alt kaydırma okları yok: native kaydırma çubuğu.
- **`effect()` gerekçeleri** (`select-panel.ts`, hepsi yalnız açıkken): (1) seçenekler değişince aktif seçeneği eşitler, `ListKeyManager` imperatiftir ve şablon kaybolan aktifi görmemelidir; (2) disabled / readonly olunca overlay'i kapatır; (3) tetikleyiciyi ölçer (DOM). `afterRenderEffect`: panelin konumu ve aktifi görünür kaydırma (render sonrası DOM).
- **Genişlik:** en az tetikleyici, en çok görünüm − 16px. Kenardan kenara tetikleyicide panel 16px dardır: CDK görünüm kadar geniş paneli iterek tetikleyicinin üstüne taşıyordu.
- **Yer 128px'ten azsa** panel tetikleyiciyi örter (tek satırlık liste işe yaramaz).
- **`clearable` null'suz alanda** (`f.strict: number`) derlenir ve `null` yazar: docs uyarır, tip yakalamaz.
- **Çoklu seçim ve arama yolu açık:** değer tipi tek yerde (`ArnSelectValue`), `SelectKeys` odağın nerede olduğunu bilmez, panel ayrı bileşen.
- **Ölçüm** (lab, production, 2026-12-25; tıklamadan sonraki kareye, ortanca ms; Chromium / Firefox / WebKit (Playwright)):

| 200 satır, satırda bir kapalı select | `arn-select` | native `<select>` |
|---|---|---|
| 8 seçenek | 22 / 35 / 23 | 31 / 24 / 20 |
| 200 seçenek | 18 / 32 / 26 | 317 / 282 / 166 |

  200 seçenekli paneli açmak 6 / 10 / 12 ms. Boyut: overlay zaten kullanılıyorsa +46.3 kB min / 12.2 kB gzip, hiç yoksa +120.7 / 32.5 kB.

## 8. Testler

- 155 test, üç motorda: `select.keyboard`, `.locale`, `.aria`, `.mouse`, `.content`, `.forms`, `.overlay`, `.style`, `.loading`, `select.spec`, `public-api.spec`; ortak kurulum `select.testing.ts`.
- Kırmızı-önce: lab'da hiç düşmemiş 47 testin kapsamdaki 35'i ayrı bir bozmayla kırmızı görüldü; 12'si kapsam dışı ([backlog](../backlog-notes.md#not-select)).
- Material dialog: gerçek `MatDialog` içinde lab'da üç motorda geçti (üstte, fareyle seçim, Escape yalnız paneli kapatır, odak tetikleyicide); repo testi yok.
- Yükleme göstergesi: 12 test önce kırmızı; yükleme yokken görünüm önceki hâliyle piksel aynı (docs örnekleri kapalı / açık, iki tema, LTR / RTL, üç motor).
- Boşluk: ekran okuyucu, gerçek Safari / iOS / Android, gerçek SSR ve hydration elle denenmedi.

## 9. Bağlantılar

- Kod: `projects/ui/select/src/`; tip denetimi `scripts/check-select-types.mjs`
- Doküman sayfası: `/select` (`projects/docs/src/app/pages/select/`, altı örnek)
- İlgili: [input.md](input.md), [field.md](field.md), [overlay.md](overlay.md), [config-messages.md](config-messages.md)
