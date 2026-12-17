# Form uyumu ve erişilebilirlik

## Form uyumu (eski §7)

- Form elemanları yalnız `FormValueControl` / `FormCheckboxControl` (`@angular/forms`) uygular; `ControlValueAccessor` UYGULANMAZ (ikisi birden yasak: runtime'da CVA önce seçilir). Test matrisi: `ngModel`, `formControl`, `formControlName`, `[formField]` dördü de test edilir. Karar: [decisions/2026-11.md](../decisions/2026-11.md) "Signal Forms stratejisi".
- Zorunlu durumlar: `disabled` (formdan ve input'tan), `invalid`, `touched`, `dirty`, `readonly`, `required`. Durum input'ları (`touched`, `dirty`, `invalid`, `errors`) kontrol tanımlamaz (checkbox): durumu form direktifinden `arn-field` okur; köprü olmayan input'u sessizce atlar (`setInputOnDirectives` `false` döner).
- Hata görünümü bileşenin `invalid` / `touched` / `dirty` input'larından bileşenin kendisinde hesaplanır. `ng-*` sınıflarına (`ng-invalid` vb.) bağımlı olunmaz (Signal Forms onları varsayılan olarak uygulamaz); `errors` yalnız `kind` alanından okunur (klasik yolda ReactiveValidationError[], `[formField]`'da RequiredValidationError[] gibi; ikisinde de `kind` var); başka yapısal alan okunmaz.
- Hata, kontrol `invalid` iken `forms.showErrorsOn`'un (`ArnConfig`'ten) seçtiği durum gerçekleşince görünür; `invalid` input'u elle (formsuz) verilerek de tetiklenebilir. `arn-field` `[invalid]` verilmezse kontrolün form direktifinden türetir ve `showErrorsOn`'u okur (`touched` / `dirty`; pending / disabled kontrolü yok: `control.invalid` doğrudan, Signal Forms'ta başka validator beklerken bilinen hata görünür); verilen `[invalid]` kazanır (decisions 2026-12 "ArnField form durumu", `components/field.md` §6).
- `disabled` doğru uygulanır: FVC'de `setDisabledState` yok, formdan gelen disabled `disabled` input'una bağlanır; formdan ve input'tan gelen iki yol da test edilir.
- `forms.showErrorsOn` değerleri: `touched` (varsayılan) ve `dirty`. `submitted` kaldırıldı (Signal Forms'ta karşılıksız, `FieldState`'te `submitted` yok): tipte derleme hatası, runtime'da `sanitizeConfig` `forms`'u atar ve dev modda uyarır.
- Ölçülmüş köprü davranışı (forms spike, Angular 22.2.6; karar: [decisions/2026-11.md](../decisions/2026-11.md) "Forms spike sonuçları"). Doğrulama tablosu Angular 22.3.3'te yeniden ölçüldü (Angular PR #70723: `setupCustomControl` şablon validator direktiflerini bağlar; [decisions/2026-12.md](../decisions/2026-12.md) "Angular 22.3 ve peer ^22.3.0"). Aşağıdakiler input'ta testle kilitlenir; Angular davranışı değişince test kırılır.

| Klasik yol (`ngModel`, `formControl`, `formControlName`) | Alanlar |
|---|---|
| Özel kontrole ulaşır | `value`, `disabled`, `touched`, `dirty`, `invalid`, `pending`, `errors` (`kind` alanı iki biçimde de var; mesaj eşlemesi yalnız `kind`'den yapılır) |
| Ulaşmaz | `readonly`, `hidden`, `name`, `min`, `max`, `minLength`, `maxLength`, `pattern`, `disabledReasons` |
| Statik öznitelik / binding olarak verilirse | Bileşene doğrudan gelir; input'lar `booleanAttribute`, `numberAttribute`, string → `RegExp[]` transform'larıyla tanımlanır |

Satırlar Angular 22.3.3'te (peer alt sınırı) `ngModel`, `[formControl]` ve `formControlName`'de üç motorda ölçüldü: FVC (`value`) ve FCC (`checked`) probe'u, `arn-field` içinde (geçici spec, decisions 2026-12 "Angular 22.3 ve peer ^22.3.0"). 22.2.6'daki değerler o maddede.

| # | Doğrulama kaynağı | Doğrulama | Bileşenin `required` input'u |
|---|---|---|---|
| 1 | Reaktif + TS'te `Validators.required` | Çalışır | Köprüyle `true` |
| 2 | Reaktif + `Validators.required` + elemanda `required` | Çalışır | `true` |
| 3 | Reaktif + yalnız elemanda statik `required` | Çalışır (`RequiredValidator` direktifi, `Validators.required`) | `true` |
| 4 | `[required]="kosul"` binding, validator yok | Koşul `true` iken çalışır; `false` iken yok | Koşulun değeri |
| 4b | `[required]="false"` + TS'te `Validators.required` | Çalışır (TS validator'ı kalır) | `true` (form gerçeği) |
| 5 | `ngModel` + `required` / `[required]="true"` | Çalışır | `true` |
| 6 | `[formField]` + şemada `required(s)` | Çalışır | Şemadan |

- Özel kontrolde şablon `required`'ı artık native input'taki gibi çalışır; `*` (field, DOM'daki `required`'dan) ve `aria-invalid` (field, form durumundan) bütün satırlarda doğrulamayla tutarlı. İstisna checkbox (aşağıda).
- `minlength` / `maxlength` / `pattern` gibi diğer şablon validator direktiflerinin özel kontroldeki doğrulaması #70723 ile gelir; ÖLÇÜLMEDİ (değerleri kontrolün input'larına "Ulaşmaz" satırı ayrıdır).
- Bileşenin `required` input'u kendi başına doğrulama üretmez: doğrulamayı aynı özniteliğe bağlanan form direktifi üretir. Formsuz bileşen-içi doğrulama modu ayrı karar (ROADMAP).
- Formsuz kullanım: `[(value)]` model bağlama yeterlidir, forms gerekmez. Form kullanımında reaktif form ya da signal forms önerilir; `ngModel` şablon validator'larıyla doğrulanır.
- `[formField]` + statik öznitelik (`required`, `name`, `min`, `readonly`) derlenmez (`NG8022`); değer yalnız şemadan gelir.
- Klasik reset: bileşenin `reset()`'i çağrılmaz; `value` `null` gelir (nonNullable `FormControl` hariç, o başlangıç değerine döner; `ngModel`'de seçenek yok). Bileşen `value() ?? ''` ile normalize eder. `[formField]`'da `reset()` değeri değiştirmez, `reset({...})` değiştirir.
- `min` / `max` yalnız number / date kontrolünde (`FormValueControl<number>`); metin kontrolünde tanımlanmaz (`TS2416`, tipi `TValue`'ya bağlı). `valid` input'u tanımlanmaz (köprü yoksa sessizce atlar).
- Statik öznitelik adları büyük/küçük harfe duyarlıdır: `minLength` / `maxLength` yazılır; küçük harfli `maxlength` bileşene ulaşmaz.
- Focus: yalnız `[formField]` `focusBoundControl()` bileşenin `focus()`'unu çağırır; klasik yolda API yok.
- Checkbox'ta (FCC) şablon `required`'ı `Validators.required` getirir, `requiredTrue` değil (`CheckboxRequiredValidator` seçicisi yalnız `input[type=checkbox]`): `false` geçerli, yalnız `null` geçersiz, ama `*` görünür (22.3.3, üç yol, ölçüldü). `Validators.required` tek başına aynı. `Validators.requiredTrue` tek başına: `false` geçersiz, `*` yok. Zorunlu kutu için `[Validators.required, Validators.requiredTrue]` ya da `Validators.requiredTrue` + şablon `required` (ikisi de `*` + `false` geçersiz, ölçüldü). `ngModel`'de `requiredTrue`'nun şablon yolu yok. Signal forms'ta `required` + `false` geçersiz. Gerçek `arn-checkbox` ile üç motorda kilitli (`checkbox.forms.spec.ts`). Nedeni (kurulu kaynak): host'ta `type` yok → `RequiredValidator`; o host'a `required=""` da yazar. `Validators.required` referansla verilmeli: sarılmış hali (`(c) => Validators.required(c)`) doğrular ama `required` input'u `false` kalır, `*` yok (`hasValidator` referans karşılaştırır; ölçüldü).
- `hidden(...)` true olan alan DOM'da kalırsa signal forms `NG01916` uyarısı verir; bileşen sayfası alanın `@if` ile kaldırılmasını belgeler.
- `NG_VALUE_ACCESSOR` sağlanmaz (koruma testi; sağlanırsa klasik yollar yalnız CVA'yı kullanır, `[formField]` karma çalışır). `NgControl` enjekte edilmez.
- Peer: `@angular/forms` `^22.3.0` zorunlu. `implements FormValueControl` `.d.ts`'te `@angular/forms` referansı bırakır; FESM'de import yok.
- Sözleşme (boşluk değil): kontrol blur'da `touch` output'unu emit eder; form kontrolü `touched` durumunu buradan alır. `touched` 22.0'dan beri `touched` input + `touch` output çiftidir.
- Checkbox touch sözleşmesi: blur'a ek olarak `change` anında native input odakta değilse, `checked` yazıldıktan SONRA `touch` (WebKit fare / label tıklamasında odak vermez, odaklı kutuyu change'ten önce blur eder; ölçüldü). Sıra zorunlu: `updateOn: 'blur'` / `debounce('blur')` bekleyen değeri `touch` ile forma geçirir (`forms.mjs:2243-2255`). Odaklıyken değişiklik touch üretmez ([components/checkbox.md](../components/checkbox.md) §5).
- Minimum `@angular/forms` / `@angular/core` / `@angular/common`: `^22.3.0`. 22.2.5 öncesinde `FormValueControl` + reactive `updateOn: 'blur'` / `'submit'` bozuk; 22.3'ten önce şablon validator'ları özel kontrole bağlanmıyordu (#70723), doğrulama tablosu 22.3'e göre. `@angular/cdk` `^22.0.0` (forms nedeni CDK'ya uymaz).

## Yerel input/textarea direktifi (`arnInput`)

Ölçüm: arnInput spike'ı (dal `docs/input-spike`, geçici probe, Angular 22.2.x; Chromium, Firefox, WebKit (Playwright)); tablo input PR'ında (dal `feat/input`) gerçek `ArnInput` ile `input.forms.spec.ts`'te kilitlendi. Karar: [decisions/2026-11.md](../decisions/2026-11.md) "arnInput ölçüm spike'ı". Aşağıdaki her hücre üç motorda ve `<input>` / `<textarea>`'da aynı.

- Yukarıdaki doğrulama tablosu FVC (özel kontrol) içindir; arnInput onu kullanmaz. Yerel elemanda klasik yollar `DefaultValueAccessor` üzerinden çalışır, statik doğrulayıcı öznitelikleri devreye girer.

| Hücre | `[formField]` | `[formControl]` | `formControlName` | `[(ngModel)]` |
|---|---|---|---|---|
| Değer gidiş-dönüş (model→DOM, yazma→model) | Çalışır | Çalışır | Çalışır | Çalışır |
| disabled (native `disabled` yazılır) | Şemada `disabled()` | `disable()` | `disable()` | `[disabled]` |
| blur'da touched | Evet | Evet | Evet | Evet |
| Host'ta `ng-*` sınıfları | Yok | Var | Var | Var |
| Host'ta `aria-invalid` | Yazılmaz | Yazılmaz | Yazılmaz | Yazılmaz |
| Statik `required` | Derlenmez (`NG8022`); şemadaki `required(s)` native `required`'ı yazar | Doğrulama üretir | Doğrulama üretir | Doğrulama üretir |
| `[required]` binding | Derlenmez (`NG8022`) | Doğrulama üretir, native `required` bağlamayı izler (gerçek ArnInput, input PR, `input.forms.spec.ts`) | Aynı (ölçüldü) | Aynı (ölçüldü) |

- Durum okuma (M3): direktif `required` input'u tanımlarsa `[required]` bağlamasını yutar, native `required` yazılmaz (`el.required` false); bu yüzden tanımlanmaz. `required` ve `aria-invalid` DOM'dan (MutationObserver) okunur: statik öznitelik, `[required]` ve `RequiredValidator`'ın yazdığı öznitelik görünür. TS'teki `Validators.required` DOM'a yazmaz (öznitelik yok, `el.required` false).
- "Boş mu" `input` olayıyla izlenemez: programatik yazımı (`setValue`, `[formField]` modeli, `ngModel`) kaçırır. `:placeholder-shown` (`placeholder=" "`) programatik yazımda da doğru sonuç verir.
- `aria-invalid` çakışması: direktif host'ta `[attr.aria-invalid]` bağlarsa ilk render'da tüketicinin statik değerini ve `[attr.aria-invalid]` bağlamasını ezer; sonra son yazan kazanır; direktif `null` verirse tüketicinin statik özniteliği silinir. arnInput `aria-invalid` yazmaz. `arn-field` içinde sahibi field: Renderer ile yazar, `[invalid]` `undefined` iken yazmaz, yalnız kendi yazdığını kaldırır; tüketicinin yazımı dev uyarısı ([components/field.md](../components/field.md)).
- `:user-invalid` (M5, `required` + boş): yalnız focus+blur eşleşmez; yaz+sil, odak içerideyken eşleşmez; yaz+sil+blur eşleşir. `aria-invalid` (`true` / `false`) sonucu değiştirmez. `Validators.required` ile eşleşmez (çıkarım: native `required` yok). `[aria-invalid=true], :user-invalid:not([aria-invalid=false])` birleşimi input PR'ında üç motorda ölçüldü ve kilitli (`input.spec.ts`; ayrıntı `components/input.md` §5).
- Kodla reset sonrası `:user-invalid` (input-group PR'ı, üç motor, grup ve yalın input; `input-group.spec.ts` "emptied by code after a user edit"): kullanıcı düzenledikten sonra `FormControl.reset()`, signal form modeli `''`, `ngModel` `''` `:user-invalid`'i kapatmaz, görünüm kırmızı kalır; yalnız native `<form>.reset()` temizler. Şimdilik docs `[attr.aria-invalid]`'i `'true'` / `'false'` bağlar (`aria-invalid="false"` görünümü normale döndürür; bedeli tarayıcının kendi hata görünümü). `arn-field` içinde çözüldü: `[invalid]` verilince ya da form direktifi varken reset sonrası field `'false'` yazar (dört yol, `field.forms.spec.ts`, `field.form-state.spec.ts`); field'sız input'ta ve form direktifsiz, `[invalid]`'siz field'da sınır sürer.
- NgControl (M6 ölçümü): `inject(NgControl, {self, optional})` dört yolda gelir (`[formField]`'da `InteropNgControl`), `invalid` / `touched` / `errors` okunur. Kontrol (`ArnInput`) enjekte etmez. `arn-field` okur: `contentChild(NgControl, {descendants: true})` (decisions 2026-12 "ArnField form durumu"). Import FESM'e `@angular/forms` import'u koyar (field FESM'i, ölçüldü; değer import'u yalnız field'da, checkbox type-only); peer zorunlu; peer listesinde forms yokken ng-packagr uyarı vermez (`check:peers` yakalar).

## Erişilebilirlik (a11y) — her bileşende zorunlu (eski §8)

- Tam klavye kullanımı: Tab/Shift+Tab, ok tuşları, Enter, Space, Escape, Home/End (bileşen türüne göre WAI-ARIA Authoring Practices kalıbına uy).
- Doğru `role` ve `aria-*` nitelikleri (`aria-expanded`, `aria-invalid`, `aria-describedby`, `aria-disabled`...).
- Focus yönetimi: overlay açılınca focus içeri, kapanınca tetikleyiciye döner. Focus trap (dialog). Görünür focus halkası.
- Sadece renkle bilgi verme. Kontrast yeterli.
- Ekran okuyucu için gizli metin/label mekanizması.
- A11y bir "sonra yaparız" değildir. A11y eksikse bileşen BİTMİŞ sayılmaz.
- CDK'nın a11y araçları (`FocusTrap`, `FocusMonitor`, `ListKeyManager`, `LiveAnnouncer`) tercih edilir, elle yazılmaz.
