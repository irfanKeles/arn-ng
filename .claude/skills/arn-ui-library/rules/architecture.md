# Mimari ve paket yapısı

## Bileşen mimarisi (eski §2)

**Tek çekirdek, iki yüz.** Basit bileşenlerde davranış ve stil tek bir directive'de durur, element sarmalayıcı aynı directive'i kullanır. Davranış asla iki yerde ayrı yazılmaz.

| Bileşen türü | Kullanım şekli |
|---|---|
| input | SADECE attribute (`input[arnInput]`, `textarea[arnInput]`); `<arn-input>` elemanı reddedildi (ArnButton ile aynı gerekçe; [karar](../decisions/2026-11.md) "ArnInput uygulaması") |
| input-group | SADECE element (`<arn-input-group>`), sarmalayıcı; native eleman tüketicinin `input[arnInput]`'u, grup onu render etmez ([karar](../decisions/2026-12.md) "ArnInputGroup uygulaması") |
| button (0.1.0) | SADECE attribute (`button[arnButton]`, `a[arnButton]`); `<arn-button>` ertelendi (ROADMAP "Ertelenenler", [karar](../decisions/2026-11.md)) |
| badge | Element (`<arn-badge>`, statik) ve attribute (`a[arnBadge]`, link) aynı `@Component`'te, tek sınıf `ArnBadge`; sarmalayıcı yok, iki yüz de host'u boyar ([karar](../decisions/2026-11.md) "ArnBadge uygulaması") |
| checkbox | SADECE element (`<arn-checkbox>`), içinde native `input[type=checkbox]` render eder; `aria-label` / `aria-labelledby` native input'a iletilir ([karar](../decisions/2026-12.md) "ArnCheckbox uygulaması") |
| select | SADECE element (`<arn-select>`), içinde native `button[role=combobox]`; seçenekler veri (`[options]`), alt eleman değil ([karar](../decisions/2026-12.md) "ArnSelect API") |
| Karmaşık (mask input, dialog, date picker, tooltip vb.) | SADECE element (`<arn-dialog>`) |

- Attribute kullanımda gerçek native eleman kalır (`type`, `form`, `aria-*` vb. native davranış bedavaya çalışır).
- Element sarmalayıcı içinde gerçek bir native eleman render eder (örn. `<arn-button>` içinde `<button>`). Dış `<arn-button>` etiketi tıklanabilir/odaklanabilir sahte bir kutu OLMAZ.
- Sınıf adları: iki yüzlü bileşende directive `Arn<Ad>Directive`, element `Arn<Ad>`. Element yüzü olmayan bileşende directive sınıfı `Arn<Ad>` (`ArnButton`); element sonradan gelirse adı ayrı karar.

## Paket ve import yapısı (eski §3)

- Her bileşen kendi secondary entry point'inde: `@arn-ng/ui/button`, `@arn-ng/ui/input`, `@arn-ng/ui/select`.
- Kök entry point (`@arn-ng/ui`) bileşen export etmez. Her şey secondary entry point'lerden import edilir.
- Klasör yapısı: her entry point `projects/ui/<ad>/` altında, kendi `ng-package.json` ve `src/public-api.ts` dosyasıyla. Dil paketleri bir kat içeridedir: `projects/ui/locales/<dil>/` → `@arn-ng/ui/locales/<dil>`.
- Entry point'ler birbirini paket adıyla import eder (`@arn-ng/ui/core`), göreli yolla değil. Spec ve ESLint bu adları `projects/ui/tsconfig.json` ile kaynağa çözer (`dist` gerekmez); spec'ler göreli import kullanabilir.
- `angular.json`'da ui projesinin `sourceRoot`'u `projects/ui`: `@angular/build:unit-test` `include` kalıplarını (varsayılan `**/*.spec.ts`) "relative to the project source root" çözer, secondary entry point'lerin ve `testing/`'in spec'leri böyle bulunur. Bileşen dosyaları `projects/ui/<entry-point>/src/` altında durur; `ng generate` kullanılırsa `--path` verilmeli.
- Her entry point sadece bileşeni ve ona ait tipleri/token'ları export eder. Kullanıcı sadece kullandığını import eder (`import { ArnButton } from '@arn-ng/ui/button'`).
- Tüm bileşenler standalone. NgModule YOK.
- `package.json`: `sideEffects: false`. **Peer aralığı (tek yer):** `peerDependencies` (`@angular/core`, `@angular/common`, `@angular/forms`, `@angular/cdk`) yalnızca test edilmiş majörleri taşır, üstten açık BIRAKILMAZ (`>=22` yasak). Gerekçe: üstten açık aralıkta npm en yeni CDK'yı seçer ve eski Angular'da kurulum `ERESOLVE` ile düşer.
  - Şu an `@angular/core`, `@angular/common` ve `@angular/forms` `^22.3.0`, `@angular/cdk` `^22.0.0`. Alt sınır gerekçesi: decisions 2026-11 "Signal Forms stratejisi" (4) ve 2026-12 "Angular 22.3 ve peer ^22.3.0" (#70723: şablon validator'ları özel kontrole bağlanır). CDK'nın alt sınırı yalnız ölçülmüş bir nedenle yükselir.
  - `@angular/forms` peer'ı zorunlu: değer import'u yalnız `@arn-ng/ui/field` (`NgControl`), `@arn-ng/ui/checkbox` ve `select` type-only (`FormCheckboxControl`, `FormValueControl`, `.d.ts`'te `@angular/forms/signals`).
  - Derlenmiş paketin import ettiği her paket bildirilmiş olmalı: `npm run check:peers` (CI).
  - Yeni majör, tüketici uyumluluk testi (ROADMAP Faz 4) o majörde geçince Angular paketlerine ve CDK'ya birlikte eklenir (`^22.0.0 || ^23.0.0`).
- Yayın metadata'sı `projects/ui/package.json`'da durur (`description`, `keywords`, `license`, `author`, `homepage`, `repository`, `bugs`, `publishConfig.access: public`). `projects/ui/LICENSE` kök `LICENSE`'ın kopyasıdır (ng-packagr proje dışından dosya almaz); biri değişirse diğeri de güncellenir.
- Tema tek dosya: kaynak `projects/ui/theme.css`, ng-packagr `assets` ile `dist/ui/theme.css`'e kopyalanır, `projects/ui/package.json` `exports`'unda `./theme.css` olarak açılır (ng-packagr elle yazılan `exports`'u üretilenlerle birleştirir). Tüketici bir kez ekler: `@import '@arn-ng/ui/theme.css'`.
- Public API küçük tutulur. Dışarı açılan her şey söz verilmiş sayılır. İç detaylar export edilmez. Export etmeden önce gerekçe sor.
- Entry point'ler arası döngüsel bağımlılık YASAK. Ortak kod `@arn-ng/ui/core` altında.

## İsimlendirme tutarlılığı (eski §11)

Ortak input isimleri tüm bileşenlerde aynıdır: `size`, `severity`, `variant`, `disabled`, `invalid`, `readonly`, `required`, `label`, `icon`; ayar adları `ArnConfig` alanlarıdır (`density`, `colorScheme`, `direction`, `ripple`, `locale`). Aynı kavram için farklı isim icat etme. Yeni ortak kavram gerekiyorsa önce karar günlüğüne yaz.
