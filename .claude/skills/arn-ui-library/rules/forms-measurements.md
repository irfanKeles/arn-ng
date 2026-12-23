# Form ölçümleri

Kurallar [forms-a11y.md](forms-a11y.md)'de; bu dosya onların ölçümünü ve gerekçesini taşır. Satırlar kaynaktan birebir taşındı. Boyut ve satır sınırından muaf.

## Hata görünümü ve field türetmesi

- Hata görünümü bileşenin `invalid` / `touched` / `dirty` input'larından bileşenin kendisinde hesaplanır. `ng-*` sınıflarına (`ng-invalid` vb.) bağımlı olunmaz (Signal Forms onları varsayılan olarak uygulamaz); `errors` yalnız `kind` alanından okunur (klasik yolda ReactiveValidationError[], `[formField]`'da RequiredValidationError[] gibi; ikisinde de `kind` var); başka yapısal alan okunmaz.
- Hata, kontrol `invalid` iken `forms.showErrorsOn`'un (`ArnConfig`'ten) seçtiği durum gerçekleşince görünür; `invalid` input'u elle (formsuz) verilerek de tetiklenebilir. `arn-field` `[invalid]` verilmezse kontrolün form direktifinden türetir ve `showErrorsOn`'u okur (`touched` / `dirty`; pending / disabled kontrolü yok: `control.invalid` doğrudan, Signal Forms'ta başka validator beklerken bilinen hata görünür); verilen `[invalid]` kazanır (decisions 2026-12 "ArnField form durumu", `components/field.md` §6).

## Klasik yol köprüsü

- Ölçülmüş köprü davranışı (forms spike, Angular 22.2.6; karar: [decisions/2026-11.md](../decisions/2026-11.md) "Forms spike sonuçları"). Doğrulama tablosu Angular 22.3.3'te yeniden ölçüldü (Angular PR #70723: `setupCustomControl` şablon validator direktiflerini bağlar; [decisions/2026-12.md](../decisions/2026-12.md) "Angular 22.3 ve peer ^22.3.0"). Aşağıdakiler input'ta testle kilitlenir; Angular davranışı değişince test kırılır.

| Klasik yol (`ngModel`, `formControl`, `formControlName`) | Alanlar |
|---|---|
| Özel kontrole ulaşır | `value`, `disabled`, `touched`, `dirty`, `invalid`, `pending`, `errors` (`kind` alanı iki biçimde de var; mesaj eşlemesi yalnız `kind`'den yapılır) |
| Ulaşmaz | `readonly`, `hidden`, `name`, `min`, `max`, `minLength`, `maxLength`, `pattern`, `disabledReasons` |
| Statik öznitelik / binding olarak verilirse | Bileşene doğrudan gelir; input'lar `booleanAttribute`, `numberAttribute`, string → `RegExp[]` transform'larıyla tanımlanır |

## Doğrulama tablosu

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

## Reset, checkbox, peer ve touch

- Klasik reset: bileşenin `reset()`'i çağrılmaz; `value` `null` gelir (nonNullable `FormControl` hariç, o başlangıç değerine döner; `ngModel`'de seçenek yok). Bileşen `value() ?? ''` ile normalize eder. `[formField]`'da `reset()` değeri değiştirmez, `reset({...})` değiştirir.
- Checkbox'ta (FCC) şablon `required`'ı `Validators.required` getirir, `requiredTrue` değil (`CheckboxRequiredValidator` seçicisi yalnız `input[type=checkbox]`): `false` geçerli, yalnız `null` geçersiz, ama `*` görünür (22.3.3, üç yol, ölçüldü). `Validators.required` tek başına aynı. `Validators.requiredTrue` tek başına: `false` geçersiz, `*` yok. Zorunlu kutu için `[Validators.required, Validators.requiredTrue]` ya da `Validators.requiredTrue` + şablon `required` (ikisi de `*` + `false` geçersiz, ölçüldü). `ngModel`'de `requiredTrue`'nun şablon yolu yok. Signal forms'ta `required` + `false` geçersiz. Gerçek `arn-checkbox` ile üç motorda kilitli (`checkbox.forms.spec.ts`). Nedeni (kurulu kaynak): host'ta `type` yok → `RequiredValidator`; o host'a `required=""` da yazar. `Validators.required` referansla verilmeli: sarılmış hali (`(c) => Validators.required(c)`) doğrular ama `required` input'u `false` kalır, `*` yok (`hasValidator` referans karşılaştırır; ölçüldü).
- Peer: `@angular/forms` `^22.3.0` zorunlu. `implements FormValueControl` `.d.ts`'te `@angular/forms` referansı bırakır; FESM'de import yok.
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
