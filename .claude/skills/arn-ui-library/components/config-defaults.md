# config-defaults (`ArnConfig.defaults`, `ɵinjectArnDefault`)

<!-- En fazla 150 satır. Ayar sisteminin genel yapısı: config.md. Kurallar: ../rules/config-i18n-overlay.md. -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | yok (`[arnConfig]`'in `defaults` girdisi) |
| Entry point | `@arn-ng/ui/core` |
| Tür | ortak yapı (config alanı + iç inject yardımcısı) |
| Sınıf adları | tipler `ArnComponentDefaults`, `ArnResolvedComponentDefaults`, `ArnSeverity`, `ArnButtonVariant`, `ArnBadgeVariant`, `ArnInputVariant`; iç export `ɵinjectArnDefault`; servis `setDefaults` |
| Dosya yolları | `projects/ui/core/src/config/` (`config.types.ts`, `config.defaults.ts`, `config.scope.ts`, `config.merge.ts`, `inject-arn-config.ts`), `projects/ui/core/src/look.types.ts` |

### Şekil

| Bileşen | Alan | Tip | Verilmezse |
|---|---|---|---|
| `button` | `size` | `ArnSize` | global `size` → `md` |
| `button` | `severity` | `ArnSeverity` | `'primary'` (`DEFAULT_LOOK`) |
| `button` | `variant` | `ArnButtonVariant` | `'solid'` (`DEFAULT_LOOK`) |
| `badge` | `severity` | `ArnSeverity` | `'primary'` |
| `badge` | `variant` | `ArnBadgeVariant` | `'solid'` |
| `input` | `size` | `ArnSize` | global `size` → `md`; input-group da bunu okur |
| `input` | `variant` | `ArnInputVariant` | `'outline'` (`DEFAULT_LOOK`); input-group da bunu okur |

Verilir: `provideArn({ defaults })`, `ArnConfigService.setDefaults(defaults)`, `<div arnConfig [defaults]="…">`. Okunur: `injectArnConfig().defaults()` (her yaprak dolu).

## 2. Mimari ve CDK

### Öncelik

| Sıra | Seviye |
|---|---|
| 1 | Bileşen girdisi (`size="lg"`, `severity="success"`, `variant="ghost"`, `inputSize`) |
| 2 | Bileşen varsayılanı (`defaults.button.size`; en yakın bölüm, eksik alan üstten) |
| 3 | Global `size` (en yakın bölüm → kök) |
| 4 | Kütüphane varsayılanı (`md`, `'primary'`, `'solid'`; input'ta `'outline'`) |

`severity` ve `variant` ayrı alanlardır, ayrı çözülür: bölüm yalnız `variant` verirse `severity` üst seviyeden gelir.

### Kapsam zinciri (`config.scope.ts`)

- Düğüm ham değerleri devralır: `defaultOverrides = computed(() => deepMerge(parent.defaultOverrides(), own.defaults()))`. Kökte `defaultOverrides` = `provideArn` / servis `defaults`'ı.
- Çözülmüş değer her düğümde o düğümün `size`'ıyla doldurulur: `defaults = computed(() => resolveDefaults(defaultOverrides(), size()))` (`config.defaults.ts`).
- Doldurulmuş değer devralınmaz: devralınsaydı içte yalnız `size="lg"` veren bölüm üstün `md`'sinde takılırdı (spec "is not held at the size of its parent"; kırmızı-önce R1).
- Sonuç: özel genel'i yener, uzaklığa bakmaz. Kök `defaults.button.size: 'sm'` + iç bölüm `size="lg"` → düğme `sm`. Bu bilinçli risk docs'ta yazılı.

### Bileşende okuma

`ɵinjectArnDefault(component, key, own)` (`inject-arn-config.ts`) → `computed(() => own() ?? scope.defaults()[component][key])`. Injection context dışında hata atar (`injectArnConfig` gibi). Tek signal, OnPush host binding'i doğrudan okur.

| Bileşen | Çağrı | Host |
|---|---|---|
| `ArnButton` | `('button', 'severity', this.severity)`, `('button', 'variant', this.variant)`, `('button', 'size', this.size)` | `data-severity`, `data-variant`, `data-size` |
| `ArnBadge` | `('badge', 'severity', this.severity)`, `('badge', 'variant', this.variant)` | `data-severity`, `data-variant` |
| `ArnInput` | `('input', 'size', this.inputSize)`, `('input', 'variant', this.variant)` | `data-size`, `data-variant` |
| `ArnInputGroup` | `('input', 'size', this.size)`, `('input', 'variant', this.variant)` | `data-size`, `data-variant` |

Public `injectArnConfig` değişmedi. `ɵ` iç export: tüketici anahtar ekleyemez, public API büyümez; allowlist `public-api.spec.ts` (4 / tavan 4: `ɵARN_FIELD` field PR'ında eklendi; sonraki ɵ ihtiyacı iç entry point kararı ister).

### Tipler neden core'da

`ArnSeverity`, `ArnButtonVariant`, `ArnBadgeVariant`, `ArnInputVariant` core'da tanımlı (`look.types.ts`, [tokens-severity.md](tokens-severity.md)); `button.types.ts` / `badge.types.ts` / `input.types.ts` yeniden export eder (import yolu değişmedi). button ve badge core'a bağlı olduğu için ters yön döngü olurdu. Yeni bileşene varsayılan eklemek core'a dokunur: tip (`ArnComponentDefaults`, `ArnResolvedComponentDefaults`), `DEFAULT_LOOK` / `resolveDefaults`, `defaultValidators`.

## 3. Token'lar

Yok. `round` bilinçli olarak `defaults`'ta değil; aynı sonucu token verir: `--arn-button-radius: var(--arn-radius-full)` (kökte `:root`, kapsamda container). Spec `round` girdisiyle hesaplanan stilin eşit olduğunu kilitler ([button.md](button.md)).

## 4. Override rehberi

- **Global:** `provideArn({ defaults: { button: { size: 'sm', severity: 'secondary', variant: 'outline' } } })`; çalışma zamanında `setDefaults`.
- **Container:** `<section arnConfig [defaults]="{ badge: { severity: 'secondary' } }">`; eksik alanlar üst seviyeden.
- **Tek örnek:** bileşen girdisi.
- **Geri alma yok:** `setDefaults` yalnız birleştirir; bir alanı "kütüphaneye dön" diye silmenin yolu yok. Geçici çözüm istenen değeri açıkça vermek (ROADMAP "Açık kararlar").

## 5. Davranış ve a11y

Yok (değer taşır). Durum ve a11y girdileri (`disabled`, `loading`, `aria-*`) kapsam dışı.

## 6. Form uyumu

Yok.

## 7. Kısıtlar ve kararlar

- **Doğrulama yaprak bazında** (`sanitizeDefaults`, `config.merge.ts`): bilinmeyen bileşen / alan (`unknown config key "defaults.card"`, `"defaults.button.round"`) ve geçersiz değer (`invalid value "huge" for "defaults.button.size"`) tek tek düşer, kardeşleri kalır. Obje olmayan bileşen yalnız kendisi, obje olmayan `defaults` tamamen düşer. Düşen değer bir alt öncelikten çözülür: `provideArn({ size: 'lg', defaults: { button: { size: 'huge' } } })` → `lg` + uyarı.
- **Anahtar araması** her seviyede `Object.hasOwn`: `constructor`, `toString`, `__proto__` (JSON.parse ile) üst seviye, bileşen ve alan adında düşer, prototip kirlenmez.
- **Kilit:** `defaultValidators` `satisfies { [C in keyof ArnComponentDefaults]-?: Record<keyof …, Validator> }`; severity ve variant listeleri `Record<…, true>` anahtarlarından. Eski varyant adları (`'default'`, `'destructive'` …) geçersiz değerdir: uyarı ve düşme. Tipe alan eklenip tablo unutulursa derleme düşer.
- `setDefaults` → `update()` → `sanitizeConfig(…, 'ArnConfigService')` (`setForms` / `setMessages` ile aynı yol). Direktif girdisi sanitize edilmez (şablon derleyicisi denetler).
- **Public değişiklik:** `ArnButton` / `ArnBadge`'in `severity()` ve `variant()` girdileri varsayılansız; verilmezse `undefined`. Çözülmüş değer `data-severity` ve `data-variant`'ta.
- **Kapsam dışı:** `round` (token), `iconOnly`, `dot`, `indicator`, `showZero`, `max`, `rippleCentered`: örneğe özgü, uygulama geneli anlamı yok. input-group'un ayrı anahtarı yok.
- `forms` bugün alan bazında düşüyor; ileride yaprak bazına taşınabilir.
- Karar: [../decisions/2026-12.md](../decisions/2026-12.md) "Bileşen varsayılanları", "Severity ve variant", "Input variant".

## 8. Testler

| Spec | Kapsam |
|---|---|
| `core/src/config/config.defaults.spec.ts` (16) | Öncelik matrisi kökte ve bölümde, iç içe (kök varsayılanı kazanır, doldurulmuş değer devralınmaz, en yakın bölüm), `setDefaults`, bölüm girdisinin `undefined`'a dönüşü, global size değişimi, context dışı hata |
| `config.merge.spec.ts` | İki seviyeli kardeş koruma (`deepMerge`), `defaults` yaprak bazında düşme, prototip anahtarları üç seviyede, obje olmayan bileşen / alan |
| `config.service.spec.ts` | `setDefaults` deepMerge ve doğrulama, `provideArn` huge → `lg` + uyarı |
| `config.types.spec.ts` | Bilinmeyen bileşen / alan / değer `@ts-expect-error` (kullanılmayan direktif `ng test`'i düşürür, ölçüldü) |
| `button.defaults.spec.ts` (14), `badge.defaults.spec.ts` (8), `input.defaults.spec.ts` (7), `input-group.defaults.spec.ts` (6) | Host `data-*` üzerinden matris; değerler kütüphane ve global size'dan farklı; her senaryoda kontrol iddiası; OnPush'ta `setDefaults`; `round` token eşitliği (button); grup `size` içteki input'a geçmez (input-group). `variant`: `input.variant.spec.ts`, `input-group.variant.spec.ts` |

Kırmızı-önce (decisions): R1 doldurulmuş değeri devralmak, R2 `in`, R3 tüm alanı düşürmek, R4 / R5 derleme kilitleri, R6-R10 bileşen fallback'leri.

## 9. Bağlantılar

- Kod: `projects/ui/core/src/config/`, `projects/ui/{button,badge,input,input-group}/src/`
- Doküman sayfası: Configuration "Component defaults" (`projects/docs/src/app/pages/configuration/`, örnekler `examples/defaults.example.*`, `examples/pill.example.*`)
- Genel yapı: [config.md](config.md)
