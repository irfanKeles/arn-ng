# Form uyumu ve erişilebilirlik

Ölçümler, köprü ve doğrulama tabloları: [forms-measurements.md](forms-measurements.md). Yeni form bileşeni ya da form davranışını değiştiren iş onu da okur.

## Form uyumu (eski §7)

- Form elemanları yalnız `FormValueControl` / `FormCheckboxControl` (`@angular/forms`) uygular; `ControlValueAccessor` UYGULANMAZ (ikisi birden yasak: runtime'da CVA önce seçilir). Test matrisi: `ngModel`, `formControl`, `formControlName`, `[formField]` dördü de test edilir. Karar: [decisions/2026-11.md](../decisions/2026-11.md) "Signal Forms stratejisi".
- Zorunlu durumlar: `disabled` (formdan ve input'tan), `invalid`, `touched`, `dirty`, `readonly`, `required`. Durum input'ları (`touched`, `dirty`, `invalid`, `errors`) kontrol tanımlamaz (checkbox): durumu form direktifinden `arn-field` okur; köprü olmayan input'u sessizce atlar (`setInputOnDirectives` `false` döner).
- Hata görünümü bileşenin `invalid` / `touched` / `dirty` input'larından bileşenin kendisinde hesaplanır. `ng-*` sınıflarına (`ng-invalid` vb.) bağımlı olunmaz (Signal Forms onları varsayılan olarak uygulamaz); `errors` yalnız `kind` alanından okunur, başka yapısal alan okunmaz.
- Hata, kontrol `invalid` iken `forms.showErrorsOn`'un (`ArnConfig`'ten) seçtiği durum gerçekleşince görünür; `invalid` input'u elle (formsuz) verilerek de tetiklenebilir.
- `arn-field` `[invalid]` verilmezse kontrolün form direktifinden türetir ve `showErrorsOn`'u okur (`touched` / `dirty`); verilen `[invalid]` kazanır (decisions 2026-12 "ArnField form durumu", `components/field.md` §6).
- Alan görünümü tektir: metin alanı gibi duran her kontrol (select tetikleyicisi, autocomplete dahil) input'la aynı `variant`'ı alır: `ArnInputVariant` (`outline` varsayılan, `filled`), `data-variant`, aynı renkler ve `filled` + `readonly`'de kesikli kenarlık. Yeni ad ya da ikinci tip açılmaz ([components/input.md](../components/input.md) §5).
- Kutuyu saran parça çiziyorsa (`arn-input-group`) görünüme onun `variant`'ı karar verir, içteki input'unki değil.
- `disabled` doğru uygulanır: FVC'de `setDisabledState` yok, formdan gelen disabled `disabled` input'una bağlanır; formdan ve input'tan gelen iki yol da test edilir.
- `forms.showErrorsOn` değerleri: `touched` (varsayılan) ve `dirty`. `submitted` kaldırıldı (Signal Forms'ta karşılıksız, `FieldState`'te `submitted` yok): tipte derleme hatası, runtime'da `sanitizeConfig` `forms`'u atar ve dev modda uyarır.
- Klasik yolda (`ngModel`, `formControl`, `formControlName`) `readonly`, `hidden`, `name`, `min`, `max`, `minLength`, `maxLength`, `pattern`, `disabledReasons` kontrole ulaşmaz; input'ta testle kilitlenir.
- Bu değerler statik öznitelik ya da binding olarak bileşene doğrudan gelir; input'lar `booleanAttribute`, `numberAttribute` ve string → `RegExp[]` transform'larıyla tanımlanır.

### Doğrulama tablosu

Tablo ve ölçüm notları (Angular 22.3.3, üç motor): [forms-measurements.md](forms-measurements.md#doğrulama-tablosu).

- Bileşenin `required` input'u kendi başına doğrulama üretmez: doğrulamayı aynı özniteliğe bağlanan form direktifi üretir. Formsuz bileşen-içi doğrulama modu ayrı karar (ROADMAP).
- Formsuz kullanım: `[(value)]` model bağlama yeterlidir, forms gerekmez. Form kullanımında reaktif form ya da signal forms önerilir; `ngModel` şablon validator'larıyla doğrulanır.
- `[formField]` + statik öznitelik (`required`, `name`, `min`, `readonly`) derlenmez (`NG8022`); değer yalnız şemadan gelir.
- Klasik reset: bileşenin `reset()`'i çağrılmaz, gelen `null` `value() ?? ''` ile normalize edilir.
- `min` / `max` yalnız number / date kontrolünde (`FormValueControl<number>`); metin kontrolünde tanımlanmaz (`TS2416`, tipi `TValue`'ya bağlı). `valid` input'u tanımlanmaz (köprü yoksa sessizce atlar).
- Statik öznitelik adları büyük/küçük harfe duyarlıdır: `minLength` / `maxLength` yazılır; küçük harfli `maxlength` bileşene ulaşmaz.
- Focus: kontrol `focus()` sağlar; `[formField]` `focusBoundControl()` ile onu çağırır, klasik yolda API yok.
- Checkbox: zorunlu kutu `requiredTrue` ister; `*` görünmesi için ayrıca `Validators.required` ya da şablon `required` gerekir; `Validators.required` referansla verilir (sarılmış hali `*` vermez).
- `hidden(...)` true olan alan DOM'da kalırsa signal forms `NG01916` uyarısı verir; bileşen sayfası alanın `@if` ile kaldırılmasını belgeler.
- `NG_VALUE_ACCESSOR` sağlanmaz (koruma testi; sağlanırsa klasik yollar yalnız CVA'yı kullanır, `[formField]` karma çalışır). `NgControl` enjekte edilmez.
- Peer `@angular/forms` zorunlu; aralık ve gerekçe: [architecture.md](architecture.md). `implements FormValueControl` `.d.ts`'te `@angular/forms` referansı bırakır; FESM'de import yok.
- Sözleşme (boşluk değil): kontrol blur'da `touch` output'unu emit eder; form kontrolü `touched` durumunu buradan alır. `touched` 22.0'dan beri `touched` input + `touch` output çiftidir.
- Checkbox touch: blur'a ek olarak `change` anında native input odakta değilse, `checked` yazıldıktan SONRA `touch`. Sıra zorunlu: `updateOn: 'blur'` / `debounce('blur')` bekleyen değeri `touch` ile forma geçirir. Odaklıyken değişiklik touch üretmez ([components/checkbox.md](../components/checkbox.md) §5).
- Field dışında hatasını kendi gösteren kontrol (select) `invalid`, `touched` ve `dirty`'yi tanımlar; `touched` / `dirty` varsayılanı `true` (formsuz `invalid` hemen görünür).
- Select touch: yalnız odak çıkınca; panel açılması ve seçim touch üretmez ([components/select.md](../components/select.md) §6).

## Yerel input/textarea direktifi (`arnInput`)

Ölçüm tablosu (dört form yolu, üç motor) ve ayrıntılar: [forms-measurements.md](forms-measurements.md#yerel-inputtextarea-direktifi-arninput). Karar: [decisions/2026-11.md](../decisions/2026-11.md) "arnInput ölçüm spike'ı".

- Yerel elemanda klasik yollar `DefaultValueAccessor` ile çalışır; FVC doğrulama tablosu geçerli değildir.
- Yerel eleman direktifi `required` input'u tanımlamaz (`[required]` bağlamasını yutar); `required` DOM'dan okunur.
- Kontrol `aria-invalid` yazmaz; `arn-field` içinde sahibi field'dır.
- `NgControl`'ü yalnız `arn-field` okur; kontrol enjekte etmez.
- "Boş mu" kontrolü `input` olayıyla değil `:placeholder-shown` ile yapılır.

## Erişilebilirlik (a11y) — her bileşende zorunlu (eski §8)

- Tam klavye kullanımı: Tab/Shift+Tab, ok tuşları, Enter, Space, Escape, Home/End (bileşen türüne göre WAI-ARIA Authoring Practices kalıbına uy).
- Doğru `role` ve `aria-*` nitelikleri (`aria-expanded`, `aria-invalid`, `aria-describedby`, `aria-disabled`...).
- Focus yönetimi: overlay açılınca focus içeri, kapanınca tetikleyiciye döner. Focus trap (dialog). Görünür focus halkası.
- Sadece renkle bilgi verme. Kontrast yeterli.
- Ekran okuyucu için gizli metin/label mekanizması.
- A11y bir "sonra yaparız" değildir. A11y eksikse bileşen BİTMİŞ sayılmaz.
- CDK'nın a11y araçları (`FocusTrap`, `FocusMonitor`, `ListKeyManager`, `LiveAnnouncer`) tercih edilir, elle yazılmaz.
