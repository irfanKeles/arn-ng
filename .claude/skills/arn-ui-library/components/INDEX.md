# Bileşen referans dosyaları — İndeks

Her bileşen, directive, servis veya ortak yapının "nasıl yapıldı ve neden" dosyası burada listelenir. Kurallar için [../rules/component-files.md](../rules/component-files.md)'ye bak; yeni dosyayı `_TEMPLATE.md`'den kopyala ve aynı değişiklikte bu tabloya ekle. Doküman sitesinin (`projects/docs`) dosyaları ayrı skill'dedir: [arn-docs-site/components/INDEX.md](../../arn-docs-site/components/INDEX.md).

| Bileşen | Tür | Entry point | Dosya |
|---|---|---|---|
| tokens (tema, global token'lar) | ortak yapı | `@arn-ng/ui/theme.css` | [tokens.md](tokens.md) |
| tokens-sizes (boyut xs-xl, density) | ortak yapı | `@arn-ng/ui/theme.css` | [tokens-sizes.md](tokens-sizes.md) |
| tokens-severity (`severity` × `variant`, renk token'ları, öncelik, türetme formülleri, `--_arn-*` iç değişkenleri) | ortak yapı | `@arn-ng/ui/button`, `@arn-ng/ui/badge` | [tokens-severity.md](tokens-severity.md) |
| config (`provideArn`, `[arnConfig]`, `ArnConfigService`, `injectArnConfig`) | ortak yapı | `@arn-ng/ui/core` | [config.md](config.md) |
| config-defaults (`ArnConfig.defaults`, bileşen başına varsayılan, `ɵinjectArnDefault`, öncelik) | ortak yapı | `@arn-ng/ui/core` | [config-defaults.md](config-defaults.md) |
| config-messages (mesaj şeması, Intl gün/ay adları, `locale` zinciri) | ortak yapı | `@arn-ng/ui/core` | [config-messages.md](config-messages.md) |
| config-direction (yön, RTL, `Directionality`, `.arn-rtl-mirror`) | ortak yapı | `@arn-ng/ui/core`, `@arn-ng/ui/theme.css` | [config-direction.md](config-direction.md) |
| locales (çeviri paketleri, `ARN_MESSAGES_TR`, yeni dil ekleme rehberi) | ortak yapı | `@arn-ng/ui/locales/<dil>` | [locales.md](locales.md) |
| overlay (`ArnOverlayService`, `ArnOverlayRef`, katmanlar, preset'ler, ayar mirası, `data-state` sözleşmesi) | servis + ortak yapı | `@arn-ng/ui/core`, `@arn-ng/ui/theme.css` | [overlay.md](overlay.md) |
| overlay-close (kapanış nedeni: `ArnOverlayClosed`, `ArnOverlayCloseReason`, yollar, ilk gelen kazanır, iç içe overlay kuralları) | ortak yapı | `@arn-ng/ui/core` | [overlay-close.md](overlay-close.md) |
| overlay-scroll (bağlı panel her kaydırmada origin'i izler, `origin-hidden`, sticky, açık kalma istisnaları ve donma) | ortak yapı | `@arn-ng/ui/core` | [overlay-scroll.md](overlay-scroll.md) |
| overlay-top-layer (Material dialog, native `<dialog>` içinden açılan overlay) | ortak yapı | `@arn-ng/ui/core`, `@arn-ng/ui/theme.css` | [overlay-top-layer.md](overlay-top-layer.md) |
| theme-preset (`defineArnPreset`, `provideArnTheme`, `ArnPreset*` tipleri, `@layer arn.preset`, denetim, döngü, SSR ve nonce) | ortak yapı | `@arn-ng/ui/theme` | [theme-preset.md](theme-preset.md) |
| ripple (`arnRipple`, `ArnRippleDirective`, ripple token'ları) | directive | `@arn-ng/ui/ripple`, `@arn-ng/ui/theme.css` | [ripple.md](ripple.md) |
| button (`button[arnButton]`, `a[arnButton]`, `ArnButton`, `severity`, `variant`, `--arn-button-*`, rozet yuvası) | directive | `@arn-ng/ui/button` | [button.md](button.md) |
| badge (`arn-badge`, `a[arnBadge]`, `ArnBadge`, `severity`, `variant`, `--arn-badge-*`, sayaç, dot, indicator, loading) | element + directive | `@arn-ng/ui/badge` | [badge.md](badge.md) |
| input (`input[arnInput]`, `textarea[arnInput]`, `inputSize`, `variant`, `--arn-input-*`) | directive | `@arn-ng/ui/input` | [input.md](input.md) |
| input-group (`arn-input-group`, `ArnInputGroup`, `variant`, `--arn-input-group-*`, ikon / addon / düğme / spinner) | element | `@arn-ng/ui/input-group` | [input-group.md](input-group.md) |
| field (`arn-field`, `ArnField`, `arnFieldLabel` / `arnFieldHint` / `arnFieldError`, `--arn-field-*`, tek sahip: id / for / describedby / aria-invalid, `ɵARN_FIELD`) | element + directive | `@arn-ng/ui/field` (token `@arn-ng/ui/core`) | [field.md](field.md) |
| checkbox (`arn-checkbox`, `ArnCheckbox`, FCC, `indeterminate`, `readonly`, touch sözleşmesi, `--arn-checkbox-*`) | element | `@arn-ng/ui/checkbox` | [checkbox.md](checkbox.md) |
| select (`arn-select`, `ArnSelect`, tek seçim, FVC, `optionLabel` / `optionValue`, grup, şablonlar, dile göre harfle arama, `--arn-select-*`) | element + directive | `@arn-ng/ui/select` | [select.md](select.md) |

Tür: `element`, `directive`, `element + directive`, `servis`, `ortak yapı`.

## Notlar

- `@arn-ng/ui/core` ayar sistemini ve overlay altyapısını içerir. Ripple core'da değil, kendi entry point'indedir (`@arn-ng/ui/ripple`) ve core'a bağımlıdır. Dil paketleri core'da değil, dil başına ayrı entry point'tedir (`@arn-ng/ui/locales/tr`). İlk bileşen `@arn-ng/ui/button` (core'a ve ripple'a bağımlı). Tema paket kökündeki CSS dosyasıdır; TS'den preset ayrı JS entry point'tedir (`@arn-ng/ui/theme`, core'a bağımlı) ve CSS'in yerine geçmez.
- Bu dosya en fazla 150 satır. Aşarsa kategori indekslerine (Form, Button, Overlay, Data...) bölünür ve buradan bağlanır.
