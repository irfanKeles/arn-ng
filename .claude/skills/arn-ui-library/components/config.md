# config (`provideArn`, `[arnConfig]`, `ArnConfigService`, `injectArnConfig`)

<!-- En fazla 150 satır. Ayrı dosyalar: mesaj şeması ve Intl config-messages.md, yön/RTL config-direction.md, dil paketleri locales.md, bileşen varsayılanları config-defaults.md -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | `[arnConfig]` |
| Entry point | `@arn-ng/ui/core` |
| Tür | ortak yapı (directive + servis + provider + inject yardımcısı) |
| Sınıf adları | `ArnConfigDirective`, `ArnConfigService`; fonksiyonlar `provideArn`, `injectArnConfig` |
| Dosya yolları | `projects/ui/core/src/config/` |

Dışa açılan tipler: `ArnConfig`, `ArnRootConfig`, `ArnResolvedConfig`, `ArnConfigRef`, `ArnSize`, `ArnDensity`, `ArnColorScheme`, `ArnDirection`, `ArnFormErrorTrigger`, `ArnFormsConfig`, `ArnDeepPartial`, `ArnMessages` ve alt arayüzleri. Injection token'lar dışa AÇILMAZ.

### Alanlar (`ArnConfig`, hepsi opsiyonel)

| Alan | Tip | Varsayılan |
|---|---|---|
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `md` |
| `density` | `'comfortable' \| 'compact'` | `comfortable` |
| `colorScheme` | `'light' \| 'dark' \| 'system'` | `system` |
| `direction` | `'ltr' \| 'rtl' \| 'auto'` | `auto`; okunurken hep `ltr` / `rtl` ([config-direction.md](config-direction.md)) |
| `ripple` | `boolean` | `false` ([../rules/styling.md](../rules/styling.md)) |
| `locale` | `string` (BCP 47) | Angular `LOCALE_ID` (`en-US`) |
| `messages` | `ArnDeepPartial<ArnMessages>` | İngilizce + Intl ([config-messages.md](config-messages.md)); diller [locales.md](locales.md) |
| `forms` | `{ showErrorsOn?: 'touched' \| 'dirty' }` | `touched` |
| `defaults` | `ArnComponentDefaults` (button size / severity / variant, badge severity / variant, input size) | yok; boyut global `size`'dan, severity `'primary'`, variant `'solid'` ([config-defaults.md](config-defaults.md)) |

`ArnRootConfig` = `ArnConfig` + `applyToDocument?: boolean` (yalnızca `provideArn`). Görsel ayar (renk, font, kenarlık) buraya girmez, CSS token'ıdır; TS'den yazmak için `provideArnTheme` ([theme-preset.md](theme-preset.md)).

## 2. Mimari ve CDK

`@angular/core`, `@angular/common` (`DOCUMENT`) ve yön için `@angular/cdk/bidi` (`Directionality`).

### Öncelik sırası ve nerede uygulandığı

| Sıra | Seviye | Uygulandığı yer |
|---|---|---|
| 1 | Bileşenin kendi input'u | `injectArnConfig(key, own)` → `computed(() => own() ?? scope[key]())` |
| 2 | En yakın `[arnConfig]` | `createScope(directive, üstScope)` |
| 3 | `provideArn()` / `ArnConfigService` | `createScope(overrides, varsayılanlar)` (kök factory) |
| 4 | Kütüphane varsayılanı | `config.defaults.ts` (`DEFAULT_CONFIG`, tek yer) |

`undefined` her seviyede "bir alttakini kullan" demektir. İki alanın varsayılanı sabit değil ortamdır: `locale` → `LOCALE_ID` (kök factory'de `parent.locale`), `direction` → en yakın `Directionality`.

### DI zinciri (`config.scope.ts`)

- `createScope(own, parent)`: önceliğin TEK uygulandığı fonksiyon. Alan başına bir `computed` üretir (bir alan değişince yalnızca onu okuyan yeniden hesaplanır). Skalerler `??`, `forms` ve `messages` `deepMerge`.
- `ARN_ROOT_CONFIG`: `provideArn`'ın verdiği başlangıç objesi.
- `ARN_ROOT_OVERRIDES` (`providedIn: 'root'`): `WritableSignal<ArnConfig>`; servis çalışma zamanında bunu günceller.
- `ARN_CONFIG_SCOPE` (`providedIn: 'root'`): kök düğüm. Factory'si olduğu için `provideArn` çağrılmasa da vardır, `optional` gerekmez.
- `ArnConfigDirective` kendi elemanında `ARN_CONFIG_SCOPE`'u yeniden sağlar: `useFactory: () => createScope(inject(ArnConfigDirective), inject(ARN_CONFIG_SCOPE, { skipSelf: true }))`. Direktifin input signal'leri doğrudan `own` olur. `skipSelf` üst bölümü ya da kökü bulur; iç içe bölümler bu zincirle çalışır. Direktif ayrıca `Directionality`'yi sağlar ([config-direction.md](config-direction.md)).
- `ArnConfigService` kök scope'un signal'lerini aynen dışarı verir; ayrı bir hesap yapmaz.

### Parçalar

| Parça | Görev |
|---|---|
| `provideArn(config)` | `sanitizeConfig` → `ARN_ROOT_CONFIG`; kök `Directionality`'yi `ArnRootDirectionality` ile değiştirir; `applyToDocument: true` ise `provideEnvironmentInitializer` ile servis çağrısı |
| `ArnConfigService` | Okunur signal'ler; `setSize`, `setDensity`, `setColorScheme`, `setDirection`, `setRipple`, `setLocale`, `setMessages`, `setForms`, `setDefaults`, `update`, `applyToDocument`. Hepsi `update` üzerinden geçer |
| `ArnConfigDirective` | Input'lar: 9 alanın hepsi, `input<T \| undefined>()`. `ripple` özel transform'lu (`booleanAttribute(undefined)` `false` verirdi, miras bozulurdu) |
| `injectArnConfig()` | `ArnConfigRef` döner; `injectArnConfig('size', this.size)` → `Signal<ArnSize>`. Anahtarlı biçim yalnızca skaler alanlar için. `defaults` okuyan bileşen girdisi iç `ɵinjectArnDefault` ile ([config-defaults.md](config-defaults.md)) |

### Bileşende kullanım

```ts
readonly size = input<ArnSize>();                                   // undefined = devral
protected readonly resolvedSize = injectArnConfig('size', this.size);
protected readonly messages = injectArnConfig().messages;           // messages().common.ok
```

### Direktifin host yansıması

Yalnızca input verilmişse yazar: `[attr.data-density]`, `[class.dark]`, `[class.light]`. Sınıf binding'i `false` yerine `null` verir, böylece verilmediğinde elemandaki statik `class="dark"` yerinde kalır (spec sabitler). `system` sınıf yazmaz. Açık `direction` (`ltr` / `rtl`) host'a `dir` olarak yazılır (binding ile değil `Renderer2` ile; statik `dir` korunur).

## 3. Token'lar

Yok. Yansıtılan `data-density` ve `.dark` / `.light`, `theme.css`'teki kuralları tetikler ([tokens-sizes.md](tokens-sizes.md), [tokens.md](tokens.md)).

## 4. Override rehberi

- **Global:** `provideArn({ size: 'sm' })`; çalışma zamanında `inject(ArnConfigService).setSize('lg')`.
- **Container:** `<div arnConfig size="sm" density="compact">`.
- **Tek örnek:** bileşenin kendi input'u (`size="xs"`).

## 5. Davranış ve a11y

### `applyToDocument`

- DOM'a yazma OTOMATİK DEĞİL. Yalnızca `service.applyToDocument()` ya da `provideArn({ applyToDocument: true })` ile.
- `<html>`'e yazar: `.dark` / `.light` (`system` → ikisi de kalkar), `data-density` (her zaman), `dir` (`auto` → dokunmaz; daha önce kendi yazdıysa kaldırır). `lang` YAZILMAZ (karar: `locale` içerik dili olmayabilir; tüketici verir).
- Çağrıldıktan sonra her `set*` / `update` sonunda senkron yeniden yazar. Birden çok kez çağrılabilir.
- `<html>` üzerindeki `.dark` / `.light` ve `data-density`'yi sahiplenir (tüketicinin elle yazdığını ezer).
- SSR: `window`, `matchMedia`, global `document` yok; `system` CSS `color-scheme` ile çözülür. Sunucuda yazılan sınıf HTML'e serileşir.

**Tuzak:** density ve tema yalnızca CSS ile çalışır. `provideArn({ density: 'compact' })` ya da `{ colorScheme: 'dark' }`, `applyToDocument` olmadan GÖRSEL ETKİ YAPMAZ (yalnızca signal değeri değişir). `size` böyle değildir, bileşen kendi host'una uygular. Kök `direction` de aynı tuzağa sahiptir ([config-direction.md](config-direction.md) §4).

## 6. Form uyumu

`forms.showErrorsOn`'u form elemanları `injectArnConfig().forms` ile okur ([../rules/forms-a11y.md](../rules/forms-a11y.md)). Bugün okuyan: `arn-field` (`[invalid]` verilmezse `aria-invalid`'i türetirken; [field.md](field.md) §6).

## 7. Kısıtlar ve kararlar

- **`effect()` yok:** kök değerler yalnızca servis metotlarıyla değiştiği için DOM yazımı `update` içinde senkron yapılır; zone ve change detection'a bağlı değildir. İlk gerekçe (Angular 19'da developer preview) artık geçerli değil (`effect` Angular 20'den beri `@publicApi`); örüntü tasarım gereği kalır ([../rules/angular.md](../rules/angular.md)).
- **Bilinmeyen alan / geçersiz değer:** `sanitizeConfig` (`config.merge.ts`) `provideArn` ve `update` girişinde atar; atılan alan bir alt öncelikten çözülür. Atma her modda, `console.warn` yalnızca geliştirme modunda (`dev-mode.ts`, `ngDevMode`). Uyarı metinleri prod bundle'da kalır (küçük). `validators` tablosu `satisfies Record<keyof ArnConfig, …>`: arayüze alan eklenip tablo unutulursa derleme düşer. Direktif input'larını şablon derleyicisi denetler, orada çalışmaz.
- **`ngDevMode`:** `dev-mode.ts` kendi modül içi `declare const ngDevMode: unknown`'unu taşır (Angular 19'un tipleri onu global bildirmiyordu). Angular 22'nin tipleri bildiriyor (`@angular/core/types/_event_dispatcher-chunk.d.ts`, `declare global`); yerel bildirimin kaldırılabilirliği denenmedi.
- **İç export'lar (`ɵ`):** core, entry point'ler arası paylaşılan üç yardımcıyı `ɵ` önekiyle dışa açar; desteklenmez, belgelenmez, her sürümde değişebilir: `ɵdevWarn` (`dev-mode.ts`), `ɵdisabledLink` (`a11y/disabled-link.ts`: devre dışı `<a>`'nın capture fazında tıklama iptali ve `tabindex` sakla / geri yükle; `ArnButton` ve `ArnBadge` kullanır, spec `disabled-link.spec.ts`) ve `ɵinjectArnDefault` (`inject-arn-config.ts`, bileşen varsayılanı; [config-defaults.md](config-defaults.md), decisions 2026-12 "Bileşen varsayılanları"). Karar: [decisions/2026-11.md](../decisions/2026-11.md) "Devre dışı link yardımcısı". Liste `public-api.spec.ts`'te sabit; yeni `ɵ` export'u karar maddesi ister, üst sınır 4 (aşılırsa ayrı iç entry point; "Core `ɵ` export allowlist'i").
- **`provideArn` yalnızca kök içindir.** Route sağlayıcılarında çağrılırsa okunmaz; bölüm ayarı için `[arnConfig]`.
- **Geri alma yok:** servisle verilen bir alan "varsayılana dön" diye silinemez; açık değer verilir. `setDefaults` da yalnız birleştirir.
- **Reddedilenler:** direktifte tek obje input'u (`[arnConfig]="{…}"`; ayrı input'lar şablonda tip denetlenir ve tek tek değişir); token'ları dışa açmak; `ArnMessages` için module augmentation; servisin scope olması (iç üyeyi public yapardı).
- **Test şablonu ayrı dosyada:** `component-max-inline-declarations` satır içi şablonu 3 satırla sınırlar → `config.directive.spec.host.html`.

## 8. Testler

`projects/ui/core/src/config/*.spec.ts` (Vitest, zoneless; `console.warn` `testing/console.ts` ile elle yakalanır).

| Spec | Kapsam |
|---|---|
| `config.merge.spec.ts` | Derin birleşme, dizi bütün değişir, `undefined` atlanır, mutasyon yok, `__proto__`; uyarı ve atma |
| `config.service.spec.ts` | Varsayılanlar, kısmi config, `set*` / `update`, `setMessages` derin birleşir; `applyToDocument` çağrılmadan `<html>` değişmez, çağrılınca yazar ve izler |
| `config.directive.spec.ts` | Dört basamaklı öncelik, üç seviye iç içe bölüm, `undefined`'a dönüş, servis değişimini izleme, host yansıması, `theme.css` ile `--arn-density`, axe; `injectArnConfig` context dışı hata |
| `config.direction.spec.ts` | Yön ve locale zinciri: [config-direction.md](config-direction.md) §8 |
| `messages.spec.ts` | [config-messages.md](config-messages.md) §8 |
| `config.types.spec.ts` | Derleme zamanı `@ts-expect-error` kilitleri; kullanılmayan direktif `ng test` derlemesini TS2578 ile düşürür (2026-12'de Vitest `test-build` ile ölçüldü, decisions "Bileşen varsayılanları" (10)) |

`<html>` ortak durumdur: `applyToDocument` kullanan spec `afterEach`'te `resetDocument(document)` çağırır (`testing/document.ts`; `data-density` her çağrıda yazılır, yalnız `dir` silmek sızdırır). `<html>`'in temiz olduğunu sınayan spec ayrıca `beforeEach`'te sıfırlar.

Boşluklar: SSR'da çalıştırma yok; gerçek bileşenle sınama Faz 4.

Spec ve ESLint `projects/ui/tsconfig.json`'u kullanır: `@arn-ng/ui/*` kaynağa (`./*/src/public-api.ts`) çözülür, `dist` gerekmez (CI'da lint build'den önce koşar). `baseUrl` yok (TypeScript 6'da kullanımdan kalktı): `paths` bildirildiği tsconfig'in klasörüne göre çözülür; `types: ["vitest/globals"]`. Spec'ler `tsconfig.spec.json` (bunu genişletir) ile `test-build` hedefinde derlenir; entry point'ler arası çalışma zamanı import'u (ripple → core) kaynağa çözülür. Kütüphane build'i `tsconfig.lib.json` ile kök `paths`'te kalır.

## 9. Bağlantılar

- Kod: `projects/ui/core/src/config/`, `projects/ui/core/src/public-api.ts`
- Devamı: [config-defaults.md](config-defaults.md), [config-messages.md](config-messages.md), [config-direction.md](config-direction.md), [locales.md](locales.md)
- Doküman sayfası: `/configuration` ([docs-site-pages-guides.md](../../arn-docs-site/components/docs-site-pages-guides.md))
