# Token, tema, stil (eski §5)

Bileşen CSS'i (yedekli token okuma, iç değişken, cascade katmanları, stil kancaları, parça sözleşmesi): [component-css.md](component-css.md).

- Üç katman: **ham** (`--arn-neutral-500`), **anlamlı** (`--arn-primary`, `--arn-border`, `--arn-radius`), **bileşen** (`--arn-button-bg`, `--arn-button-radius`). Bileşen token'ı anlamlı token'a bağlanır, kullanıcı ister global ister tek bileşen için değiştirir.
  - Ham ve anlamlı katman `theme.css`'te, bileşen katmanı bileşenin kendi stilinde durur. Bileşen yalnızca token'a bakar, kendi renk değerini taşımaz. Tam liste: [components/tokens.md](../components/tokens.md).
- İsimlendirme: `--arn-<bileşen>-<özellik>[-<durum>]`; araya severity ya da variant adı girer (`--arn-button-success-bg`, `--arn-button-outline-bg`), ikisi birden girmez. Anlamlı token adları shadcn adlarıdır (`--arn-background`, `--arn-muted-foreground`...).
  - Renk (`severity`) ve stil (`variant`) ayrı eksendir. Öncelik: genel > variant > `-color` > severity > kütüphane değeri. Tablo ve formüller: [components/tokens-severity.md](../components/tokens-severity.md). Ortak durum token'ı yok.
  - `color-mix()` içinde `light-dark()` güncel üç motorda çalışır, taban sürümlerde ölçülmedi ([backlog-notes.md](../backlog-notes.md#doğrulama-bekleyenler)).
  - Boyut adı ayrıldı: `--arn-<bileşen>-<özellik>-<boyut>` (ör. `--arn-button-height-sm`); henüz böyle token yok.
- Renk formatı `oklch`, Stylelint'in istediği yazımla (`oklch(98.5% 0 0deg)`). Temel renk shadcn **neutral**. Karışım `in oklab` (`in oklch` Stylelint'te yasak; [karar](../decisions/2026-12.md)).
- Dark mode: anlamlı renkler `light-dark(açık, koyu)` ile tek yerde tanımlanır. `:root` `color-scheme: light dark` taşır (sistem ayarına uyar); `.dark` / `.light` sınıfı zorlar, sistem tercihini ezer ve iç içe kullanılabilir.
  - `theme.css` hiçbir elemanı boyamaz; token dışı kuralları yalnız `.arn-rtl-mirror`, overlay z-index'leri ([config-i18n-overlay.md](config-i18n-overlay.md), Overlay) ve ripple sınıflarıdır (`.arn-ripple-container`, `.arn-ripple-wave`).
- **Mantıksal CSS özellikleri zorunlu** (RTL için): `margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `text-align: start`. `margin-left/right`, `padding-left/right`, `left/right`, `text-align: left/right` YASAK (istisna gerekçesi yazılı olmalı).
- Boyutlar: `xs`, `sm`, `md`, `lg`, `xl` (5 boyut). Varsayılan `md`. Boyut yüksekliği, yatay padding'i, yazı boyutunu, ikon boyutunu ve gap'i birlikte belirler: `--arn-control-<özellik>-<boyut>` (sabit değerler, `theme.css`). Katalog ve örüntü: [components/tokens-sizes.md](../components/tokens-sizes.md).
- Yoğunluk: `comfortable` (varsayılan) ve `compact`. Container'a (veya `<html>`'e) `data-density="compact"` verilince `--arn-density` çarpanı 0.875 olur; iç içe kullanılabilir. Çarpan yalnızca yükseklik ve yatay padding'e uygulanır, yazı boyutuna UYGULANMAZ. Bileşenlere tek tek dokunmak gerekmez.
- Kontrol yüksekliği `block-size: var(--arn-<bileşen>-height, max(var(--arn-control-min-size), calc(var(--arn-control-height-<boyut>) * var(--arn-density))))` olarak yazılır (yedek, boyut kuralı başına). `--arn-control-min-size` 1.5rem'dir: density sonrası yükseklik 24 CSS px'in altına düşmez (WCAG 2.2 SC 2.5.8).
- Font, border, radius, boşluk gibi değerler merkezi token'lardan beslenir. Bileşende sabit px/renk değeri YASAK (token yoksa önce token tanımla).
- Animasyonlar `prefers-reduced-motion` ile kapatılabilir olmalı.
- **Ripple:** `arnRipple` directive'i (`@arn-ng/ui/ripple`) olarak sunulur. Başka bir kütüphaneye (Angular Material) bağımlı olmadan kendimiz yazarız. Varsayılan kapalı, `provideArn({ ripple: true })` ile global, bileşende `[ripple]` input'u ile tek tek açılır/kapanır.
  - `prefers-reduced-motion` altında otomatik devre dışı. SSR'da güvenli, animasyon bitince DOM'dan temizlenir, rengi token'dan gelir (`--arn-ripple-color`). Klavyede ripple yoktur. Ayrıntı: [components/ripple.md](../components/ripple.md).
