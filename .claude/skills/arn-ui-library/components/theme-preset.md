# theme-preset (`defineArnPreset`, `provideArnTheme`)

<!-- En fazla 150 satır. Token kataloğu tokens.md / tokens-sizes.md'de; bu dosya TS'den yazmayı anlatır. -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | Yok. DOM: `<style data-arn-theme>` (head'in sonunda) |
| Entry point | `@arn-ng/ui/theme` (JS; `theme.css`'ten ayrı, onun yerine geçmez) |
| Tür | ortak yapı (fonksiyon + environment provider) |
| Sınıf adları | Fonksiyonlar `defineArnPreset`, `provideArnTheme`; tipler `ArnPreset`, `ArnPresetColor`, `ArnPresetSemantic`, `ArnPresetControl`, `ArnPresetComponents`, `ArnPresetButton`, `ArnPresetButtonSeverity` / `Outline` / `Ghost`, `ArnPresetBadge`, `ArnPresetBadgeSeverity` / `Outline` / `Soft`, `ArnPresetInput`, `ArnPresetInputFilled`, `ArnPresetInputGroup`, `ArnPresetCheckbox`, `ArnPresetField`, `ArnPresetZIndex`, `ArnPresetExtend` |
| Dosya yolları | `projects/ui/theme/src/` (`preset.tokens.ts` tek doğruluk kaynağı, `preset.types.ts`, `preset.merge.ts`, `preset.css.ts`, `preset.validate.ts`, `provide-arn-theme.ts`) |

```ts
export const appConfig: ApplicationConfig = {
  providers: [provideArnTheme(defineArnPreset(brand, { zIndex: { overlay: 1200 } }))],
};
```

`ArnConfig` / `provideArn` değişmez: görsel ayar yine CSS token'ıdır, preset yalnız token yazar ([../rules/config-i18n-overlay.md](../rules/config-i18n-overlay.md)). Karar: decisions 2026-12 "TypeScript tema preset".

## 2. Mimari

- **Eşlemeler** (`preset.tokens.ts`): her anahtar ve değer türü (`color` = string ya da `{ light, dark }`, `value` = string, `weight` = string | number). CSS adı anahtardan türer (camelCase → kebab). Tipler bu eşlemelerden türer; severity ve boyut listeleri `satisfies Record<ArnSeverity | ArnSize, true>` ile tamdır. Bileşenler tek tabloda (`COMPONENTS`): düz anahtarlar (`props`) ve severity / variant grupları (`groups`), grup başına kendi özellik listesiyle.
- **Alan → token:**

| Alan | CSS adı |
|---|---|
| `semantic.<renk>` (25, theme.css'teki her `light-dark()` token'ı; `success`, `warning`, `info` ve `-Foreground`'ları dahil), `radius`, `spacing`, `fontSans`, `fontMono` | `--arn-<ad>` |
| `control.<height \| paddingInline \| fontSize \| iconSize \| gap>.<xs-xl>` | `--arn-control-<özellik>-<boyut>` |
| `components.button.<severity>.<color \| bg \| fg \| bgHover \| bgActive>`, `.radius` | `--arn-button-<severity>-<özellik>`, `--arn-button-radius` |
| `components.button.outline.<bg \| borderColor \| bgHover \| bgActive>`, `.ghost.<bg \| bgHover \| bgActive>` | `--arn-button-outline-<özellik>`, `--arn-button-ghost-<özellik>` |
| `components.badge.<severity>.<color \| bg \| fg \| bgHover>`, `.outline.<bg \| borderColor \| bgHover>`, `.soft.borderColor`, `.radius` | `--arn-badge-…` |
| `components.input` / `inputGroup` / `checkbox` / `select` / `field` (boyut dışı token'lar; select'te panel, seçenek ve grup dahil) | `--arn-<bileşen>-<özellik>` |
| `components.input.filled.bg` (input-group ve select de okur) | `--arn-input-filled-bg` |
| `components.select.filled.bg` | `--arn-select-filled-bg` |
| `zIndex.<overlay \| dropdown \| popover \| modal \| toast \| tooltip>` (tam sayı) | `--arn-z-<ad>` |
| `extend` (serbest ağaç) | `--app-<yol>` |

- **Bilerek dışarıda:** genel bileşen token'ları (`--arn-button-color`, `-bg`, `-height` …: bütün severity, variant ya da boyları eşitler), `--arn-button-ring-color` / `--arn-badge-ring-color` (severity basamağı yok; `semantic.ring`), boyuta bağlı token'lar (input `font-size`, input-group `gap` …), ham palet, yazı ölçeği, gölge.
- **Birleştirme** (`defineArnPreset`): soldan sağa, sağdaki kazanır; düz objeler derin birleşir. `{ light, dark }` yalnız tam bu iki anahtar ve iki string ise renktir, bölünmez; değilse alt ağaçtır (extend'de `light` / `dark` dalları bozulmaz). `undefined` atlanır, girdi değişmez, `__proto__` / `constructor` / `prototype` atlanır.
- **CSS üretimi** (`presetToCss`, provide anında bir kez): `@layer arn.preset { :root { … } }`. Renk çifti `light-dark(L, D)`; kullanıldığı elemanda çözülür, iç içe `.dark` / `.light` çalışır.

### Değer çözümü ve denetimi

1. Referans `{ad}`: önce semantic (`{primary}` → `var(--arn-primary)`), sonra extend yaprağı (`{sidebar}`, `{brand.accent}` → `var(--app-…)`). Bilinmeyen referans: token düşer. Extend'in üst adı semantic adıyla aynıysa uyarı (referansta semantic kazanır).
2. Çözümden SONRA reddedilir: `;` `{` `}` `<` `>` `!` `\` `/*`, satır sonu, kapanmamış `'` / `"`, dengesiz `(` / `[` (tırnak içi sayılmaz), boş değer. zIndex tam sayı, extend sayısı sonlu olmalı. Extend adı segmenti `/^[A-Za-z][A-Za-z0-9-]*$/`, sonda `-` yok.
3. Bağımlılık grafiği: `{…}` ve düz `var(--…)` (yedekli biçim dahil) kenardır, yalnız hedef bu preset'in yazdığı bir token'sa; preset'te olmayan ad (`var(--my-brand)`) serbesttir.
4. Döngü (Tarjan SCC; kendine başvuru dahil, renk ya da değil): üyelerin hiçbiri yazılmaz, uyarı zinciri gösterir (`--arn-primary → --arn-ring → --arn-primary`). Kütüphane değeri kalır. theme.css'in türeyen token'ları da düğümdür (`LIBRARY_DERIVED`, `preset.tokens.ts`: `--arn-radius-*` → `--arn-radius`; `VAR()` de kenardır), bu yüzden `semantic.radius: 'var(--arn-radius-lg)'` döngüdür ve yalnız preset'in token'ı düşer; `button.radius: 'var(--arn-radius-lg)'` geçerlidir.
5. Düşen `--app-*` token'ına başvuran da düşer (geçişli). Düşen `--arn-*`'e başvuran kalır: kütüphane değeri var.
6. Her ret yalnız kendi token'ını düşürür; uyarı `ɵdevWarn` ile (geliştirmede), atma her modda.

### Sunucu / tarayıcı akışı

- `provideArnTheme` → `makeEnvironmentProviders([provideEnvironmentInitializer(…)])`; platforma göre dal yok.
- `inject(DOCUMENT)`, `inject(CSP_NONCE, { optional: true })`; `style[data-arn-theme]` aranır. Yoksa oluşturulur, nonce varsa yazılır, **head'in sonuna** eklenir: başta olsaydı `@layer arn.preset`, `arn`'ı tüketicinin `@layer cdk-overlay, arn` / Tailwind sırasından önce bildirirdi (spec gösterir).
- Varsa (SSR çıktısı) aynı eleman kullanılır, metin farklıysa güncellenir; ikinci eleman eklenmez.
- `DestroyRef.onDestroy` → eleman kaldırılır. Kök içindir, belgede tek preset.

## 3. Token'lar

Yeni token yok; `--arn-z-overlay` overlay ile geldi ([overlay.md](overlay.md), [tokens.md](tokens.md)). Yazılan adlar §2 tablosunda.

## 4. Override rehberi

- Öncelik: kütüphane (`arn.theme`) < preset (`arn.preset`) < tüketicinin katmansız CSS'i (sıradan bağımsız) ve `arn`'dan sonra gelen katmanları (Tailwind `utilities`).
- Container ya da tek eleman: CSS ile, preset'in üstüne ([tokens.md](tokens.md) §4).

## 5. Davranış ve a11y

Renk seçimi tüketicinindir; kontrast denetimi yok (palet üretme kapsam dışı). Docs örneği kontrastı axe ile dört modda sınar.

## 6. Form uyumu

Yok.

## 7. Kısıtlar ve kararlar

- **Kapsam dışı:** çalışırken tema değiştirme, palet üretme, hazır temalar.
- **Paket boyutu** (2026-12-23, `build:ui` sonrası esbuild minify): fesm 14.9 KB ham, 8.7 KB minify, 3.6 KB gzip (uyarı metinleri dahil; import edilmezse 0).
- **SSR:** `@angular/platform-server` kurulu değil; sunucu ayrı bir `Document` + `PLATFORM_ID: 'server'` ile, hydration da serileşen HTML'in yeni belgeye parse edilmesiyle taklit edildi. Gerçek SSR koşusu ROADMAP 0.1.0 SSR maddesinde.
- Karar maddeleri: decisions 2026-12 "TypeScript tema preset", "Renk token'ları iki eksende", "Input variant", "Overlay container z-index".

## 8. Testler

| Spec | Kapsam |
|---|---|
| `preset.types.spec.ts` | `@ts-expect-error`: yazım hatası, eski varyant adı, severity'siz `button.color`, `button.link`, `outline.fg`, `soft.bg`, `badge.bgActive`, ring-color, boyut token'ı, string zIndex, bilinmeyen boyut, radius çifti |
| `preset.coverage.spec.ts` | Tam preset uyarısız; her ad `theme.css` `:root`'ta tanımlı ya da bileşen CSS'inde okunuyor (`testing/sources.ts`, `?source`); CSS'in okuduğu her severity / variant token'ı preset'te var; semantic renkler = theme.css'in `light-dark()` token'ları, control ve `--arn-z-*` iki yönlü |
| `preset.merge.spec.ts` | Derin birleşme, çift bölünmez, light / dark alt ağacı, `undefined`, mutasyon yok, `__proto__` |
| `preset.validate.spec.ts` | Her kural için bir red + bir kabul; yalnız o token düşer; ad, çakışma, zIndex, bilinmeyen anahtar; `ɵdevWarn` |
| `preset.references.spec.ts` | Arama sırası, çift ayrımı, döngüler (`{…}`, düz `var()`, karışık, yedekli, radius), serbest `var()`, düşen token'a bağımlılık |
| `provide-arn-theme.spec.ts` | Head'in sonu, kaldırma, açık / koyu ve iç içe, çoklu parça, extend, `</style>`, nonce, düşen token'da kütüphane rengi / dolgu / radius; iframe'de katman önceliği, Tailwind v4 sırası, "neden sonda" |
| `provide-arn-theme.server.spec.ts` | Sahte sunucu çıktısı (nonce, `</style>` yok), hydration'da aynı eleman, kaldırma |
| `public-api.spec.ts` | Çalışma zamanı export'ları |

Overlay'e karşı sayfa: `core/src/overlay/overlay.page.spec.ts` ([overlay.md](overlay.md) §8). Docs örneği: `pages/theming/examples/preset.example.spec.ts`.

## 9. Bağlantılar

- Kod: `projects/ui/theme/`, `projects/ui/theme.css` (`arn.preset` katmanı)
- İlgili: [tokens-severity.md](tokens-severity.md), [tokens.md](tokens.md), [tokens-sizes.md](tokens-sizes.md), [overlay.md](overlay.md), [../rules/styling.md](../rules/styling.md), [../rules/component-css.md](../rules/component-css.md)
- Doküman sayfası: `/theming` "TypeScript preset", `/installation` CSP notu ([docs-site-pages-guides.md](../../arn-docs-site/components/docs-site-pages-guides.md))
