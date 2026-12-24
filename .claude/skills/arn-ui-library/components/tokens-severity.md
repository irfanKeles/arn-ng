# tokens-severity (renk ekseni `severity`, stil ekseni `variant`)

<!-- En fazla 150 satır. Karar: ../decisions/2026-12.md "Severity ve variant", "Renk token'ları iki eksende". -->

## 1. Özet

| Alan | Değer |
|---|---|
| Kullanan | button, badge; input ve input-group yalnız `variant`. Renk ve stil alan her yeni bileşen aynı modeli izler |
| Tipler | `projects/ui/core/src/look.types.ts`: `ArnSeverity` (public), `ArnVariant` (iç, export edilmez), `ArnButtonVariant` / `ArnBadgeVariant` / `ArnInputVariant` ondan `Extract` ile |
| `severity` | `primary` `secondary` `success` `info` `warning` `destructive`; varsayılan `primary` |
| `variant` | button `solid` `outline` `ghost` `link`; badge `solid` `soft` `outline`; varsayılan `solid`. Alanlarda (input, input-group) `outline` `filled`; varsayılan `outline` |
| Host | `data-severity`, `data-variant` (stil sözleşmesi) |

`severity` rengi (anlamı), `variant` rengin nasıl boyandığını söyler; her birleşim geçerlidir. Tek başına `variant="outline"` primary renklidir; nötr (shadcn) outline `severity="secondary" variant="outline"`'dır. Yeni bileşen `ArnSeverity`'yi aynen alır, stillerini `ArnVariant`'tan seçer; aynı görünüme ikinci ad verilmez.

`filled`, `solid`'in ikinci adı değildir: `solid` severity rengiyle dolar, `filled` severity'si olmayan bir alanın nötr dolgusudur (`--arn-muted`, [input.md](input.md)). Bu dosyanın öncelik ve formülleri alanlara uygulanmaz.

## 2. Token adları

`X` = altı severity. Boyut ve hareket token'ları bu dosyada değil ([button.md](button.md), [badge.md](badge.md)).

| Grup | button (`--arn-button-…`) | badge (`--arn-badge-…`) |
|---|---|---|
| Genel | `color` `bg` `fg` `border-color` `bg-hover` `bg-active` `ring-color` | aynı, `bg-active` yok |
| Severity | `X-color` `X-bg` `X-fg` `X-bg-hover` `X-bg-active` (30) | `X-color` `X-bg` `X-fg` `X-bg-hover` (24) |
| Variant | `outline-` `bg` `border-color` `bg-hover` `bg-active`; `ghost-` `bg` `bg-hover` `bg-active` (7) | `outline-` `bg` `border-color` `bg-hover`; `soft-border-color` (4) |

- `X-color`: outline, ghost, link ve soft'un rengi. `X-bg`, `X-fg`, `X-bg-hover`, `X-bg-active` yalnız solid'de.
- Bilerek yok: `X-border-color` (solid'in kenarlığı saydam); `outline-fg`, `ghost-fg`, `link-*`, `soft-bg` (bütün severity'leri tek renge indirirdi). Eklemek kırıcı değil, çıkarmak kırıcı.
- Birleşim başına token yok. Tek birleşim: `[data-severity='destructive'][data-variant='outline'] { --arn-button-bg-hover: …; }` (genel token, sözleşme olan kancalarla).

## 3. Öncelik (soldaki kazanır)

| Ne | Sıra |
|---|---|
| solid dolgu | `-bg` > `-color` (olduğu gibi) > `-X-bg` > `-X-color` (dört tonda koyuda %60 karışım) > anlamlı renk (aynı karışım) |
| solid yazı | `-fg` > `-X-fg` > kütüphane (`-color`'dan hesaplanmaz) |
| solid hover / active | `-bg-hover` > `-color` verildiyse etkin dolgudan türeyen > `-X-bg-hover` > etkin dolgudan türeyen |
| outline / ghost zemini, kenarlığı, hover ve active'i; soft kenarlığı | genel > variant token'ı > `-color` > `-X-color` > kütüphane |
| soft zemini ve link hover'ı | genel > `-color` > `-X-color` > kütüphane |
| outline / ghost / link / soft yazısı | `-fg` > `-color` > `-X-color` > kütüphane |
| halka | `-ring-color` > kütüphane; `-color`'ı izlemez (açık renkte odak 3:1'in altına düşerdi) |

- Tek cümle: tam özellik adı renkten, elemana verilen renk severity'den önce gelir.
- `-X-color` o bileşende anlamlı rengin yerine geçer: destructive, success, warning ve info'da koyu solid için %60 karışım ona da uygulanır. Karışımsız kullanılan tek renk genel `-color`'dır.
- `-color` verince: koyu tema için `light-dark(açık, koyu)`; solid'de yazı hesaplanmadığı için `-fg` de. `-fg` bütün variant'larda geçerlidir, yalnız solid için veriliyorsa `[data-variant='solid']` ile daraltılır.
- Outline ve ghost'ta genel `-bg` hover'ı değiştirmez; `-bg-hover` / `-bg-active` de verilir.

## 4. Formüller

`mix` = `color-mix(in oklab, …)`. Ton = `-color`, yoksa `-X-color`, yoksa anlamlı renk.

| Görünüm | Açık | Koyu |
|---|---|---|
| Dört tonun solid dolgusu | ton | ton %60 + `--arn-background` |
| Dört tonun solid hover / active'i | dolgu %92 / %84 + siyah | dolgu %83.3333 / %66.6667 + `--arn-background` |
| `-color` verilince solid hover / active | %92 / %84 + siyah | button %90 / %80, badge %85 + `--arn-background` |
| primary solid | button %90 / %80 saydama; badge %85 `--arn-background`'a | aynı |
| secondary solid | button %80 saydama / %10 `secondary-foreground`; badge %85 `--arn-foreground`'a | aynı |
| Kendi zeminindeki yazı (hover, active, soft) | ton %80 + siyah | ton |
| Button outline / ghost hover, active | ton %10, %18 (outline'da `--arn-background`, ghost'ta saydam üstüne) | aynı |
| Badge soft zemini; soft link hover'ı; outline link hover'ı | ton %12; %20; %12 | aynı |
| outline ve soft kenarlığı | ton %40 | aynı |

- Yazı neden %80: açıkta düz renk kendi zemininde 4.5:1'in altında kalır (destructive, ghost hover'ında 3.99:1); koyuda düz renk yeter.
- `-color`'ın koyu yüzdesi neden farklı: önerilen koyu çiftte (açık renk, koyu yazı) %66.6667 active'i 4.07:1'e indiriyordu (ölçüldü).
- `link` hover ve active'de zemin almaz, yalnız altı çizilir.

## 5. Secondary ve dot

- Secondary'nin kendi rengi yok: outline, ghost, link ve soft nötr kalır (`--arn-foreground`, `--arn-border`, `--arn-accent`; soft `--arn-secondary` zemin; badge outline link hover'ı `--arn-muted`). `secondary-color` ya da `-color` verilince öbür severity'ler gibi ondan türer.
- Secondary solid dolgusu `secondary-color`'dan türemez (o renk yazı tonudur); `secondary-bg` ya da genel `-color` değiştirir.
- Dot (badge): solid ve soft dolu, outline halka; düz ton. Secondary'de `--arn-muted-foreground` (≥3:1). Variant token'larını ve `secondary-bg`'yi okumaz; öbür beş severity'de solid dot `-X-bg`'yi okur.

## 6. İç değişkenler (`--_arn-<bileşen>-*`)

- `[data-severity]` kuralı yalnız renkleri bağlar, `[data-variant]` kuralı yalnız onlardan boyar: 6 × 4 yerine 6 + 4 kural.
- API değildir; belgelenmez, tüketiciye önerilmez. `--arn-*` token'ı yine host'ta tanımlanmaz. Stylelint `custom-property-pattern` yalnız bu önekli biçimi kabul eder.
- Her host hepsini kendisi yazar ve ad bileşene özeldir: button'a verilen renk içindeki badge'e, bir severity içteki elemana sızmaz (spec kilitli).
- **Bilerek geçersiz değer:** `--_arn-button-severity: var(--arn-button-secondary-color)` yedeksizdir. Token verilmezse değişken geçersiz kalır, miras almaz, onu okuyan `color-mix()` de geçersiz olur ve okuyan özellik kendi yedeğine düşer. Secondary'nin nötr görünümü ve "`-color` verildi mi" ayrımı (`given`: %0 karışım) böyle çalışır.
- Güncel üç motorda ölçüldü; Chrome 123, Firefox 121 ve Safari 17.5'te ölçülmedi ([backlog-notes.md](../backlog-notes.md#doğrulama-bekleyenler), 0.1.0 öncesi zorunlu).

## 7. Kontrast (açık / koyu, tarayıcı boyaması)

Metin ≥4.5:1, dot ve halka ≥3:1. Bütün tablo: `button.contrast.spec.ts`, `badge.contrast.spec.ts`.

| Button solid | normal | hover | active |
|---|---|---|---|
| primary | 17.16 / 14.22 | 12.96 / 11.51 | 9.12 / 9.15 |
| secondary | 16.42 / 14.48 | 16.72 / 15.52 | 13.02 / 11.23 |
| success | 4.94 / 4.91 | 5.95 / 6.53 | 7.18 / 8.71 |
| info | 5.26 / 6.49 | 6.30 / 8.25 | 7.57 / 10.44 |
| warning | 5.05 / 4.80 | 6.07 / 6.41 | 7.31 / 8.58 |
| destructive | 4.76 / 6.92 | 5.75 / 8.71 | 6.95 / 10.88 |

- Button outline / ghost / link: en düşük normal destructive 4.76 / 6.84; hover ve active'de en düşük destructive ghost active 5.52 / 5.49.
- Badge soft: en düşük normal destructive 6.17 / 5.29 (koyu `--arn-card`); bütün badge'de koyunun en düşüğü destructive soft link hover'ı, `--arn-card` üstünde 4.63.
- Dot: en düşük 4.73 (secondary, açık).

## 8. Preset

`components.button.<severity>`, `.outline`, `.ghost`; `components.badge.<severity>`, `.outline`, `.soft` ([theme-preset.md](theme-preset.md)). Genel token'lar (`-color` dahil) preset'e girmez.

## 9. Bağlantılar

- Kod: `projects/ui/core/src/look.types.ts`, `projects/ui/button/src/button.css`, `projects/ui/badge/src/badge.css`
- Testler: `button.color-tokens.spec.ts`, `badge.color-tokens.spec.ts` (öncelik tablosunun her satırı)
- Doküman: `/button` ve `/badge` "Severity", "Variants", "Styling"; `/badge` "Your own class"
