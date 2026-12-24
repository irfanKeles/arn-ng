# Karar günlüğü (eski §16)

Yeni bir karar alındığında buraya tarihle eklenir. Bu bölüm bölüm 1-15'in önüne geçmez, onları günceller.

Kayıtlar aylık dosyalardadır: [2026-10.md](2026-10.md), [2026-11.md](2026-11.md), [2026-12.md](2026-12.md). Karar başına bir satırlık dizin: [INDEX.md](INDEX.md).

## Kurallar

- Yeni karar ilgili ayın dosyasının (`YYYY-MM.md`) sonuna ayrı bir madde olarak eklenir. Eski maddeler düzeltilmez, geçersiz kalan kısım yeni maddeyle güncellenir. Karar adları değişmez.
- Eski maddelerde numaralı alt maddeler (`(1)`, `(2)` …) satır başına alındı; yalnız boşluk değişti, metin aynı.
- Kural metni (`SKILL.md`, `rules/`, `components/`) aynı değişiklikte güncellenir.
- Yeni madde en fazla 1.500 karakter, şu biçimde:

```
- YYYY-MM: Ad
  - Karar: …
  - Neden: …
  - Etkilenen kural: `rules/…` / `components/…`; günceller: YYYY-MM "Ad"
```

- Etkilediği eski kararı adıyla anar ve ne yaptığını söyler ("günceller", "geçersiz kılar", "genişletir", "tamamlar"). Adsız 2026-10 maddeleri `2026-10 #N` konum etiketiyle anılır.

## INDEX nasıl tutulur

- Karar başına bir satır, en fazla 200 karakter: `- YYYY-MM "Ad": <sonuç>; geçerli | güncellendi (<ad>) | geçersiz (<ad>)`.
- Yeni madde eklenince aynı değişiklikte INDEX'e satırı eklenir; güncellediği ya da geçersiz kıldığı maddelerin satırındaki durum da değişir.
- Adsız 2026-10 maddeleri `2026-10 #N: <ilk sözcükler…>` biçimindedir; `#N` ad değil, dosyadaki sıradır.

## backlog-notes.md

- Teknik borç, docs backlog, doğrulama bekleyenler ve uzun ROADMAP maddelerinin ayrıntısı [backlog-notes.md](../backlog-notes.md)'dedir.
- Kapanan madde ve notu aynı PR'da silinir; kalıcı bir sonuç varsa bu günlüğe yazılır.
- Her not başlığına ROADMAP'ten ya da backlog-notes içindeki bir maddeden bağlantı verilir; yoksa `npm run check:md` hata verir. Dosya boyut ve satır sınırından muaftır.

## Eski bölüm numaraları

Eski kayıtlarda ve kodda geçen `§N` / "bölüm N" atıfları, bölünmeden önceki tek SKILL.md'nin bölümleridir. Yeni dosyaların başlıkları eski numarayı taşır ("eski §4").

| Eski | Konu | Yeni yer |
|---|---|---|
| §1 | Değişmez kararlar | [SKILL.md](../SKILL.md) |
| §2 | Bileşen mimarisi | [rules/architecture.md](../rules/architecture.md) |
| §3 | Paket ve import yapısı | [rules/architecture.md](../rules/architecture.md) |
| §4 | Angular kodlama kuralları | [rules/angular.md](../rules/angular.md) |
| §5 | Token, tema, stil | [rules/styling.md](../rules/styling.md), [rules/component-css.md](../rules/component-css.md) |
| §6 | Merkezi ayar | [rules/config-i18n-overlay.md](../rules/config-i18n-overlay.md) |
| §7 | Form uyumu | [rules/forms-a11y.md](../rules/forms-a11y.md) |
| §8 | Erişilebilirlik | [rules/forms-a11y.md](../rules/forms-a11y.md) |
| §9 | i18n ve RTL | [rules/config-i18n-overlay.md](../rules/config-i18n-overlay.md) |
| §10 | Overlay | [rules/config-i18n-overlay.md](../rules/config-i18n-overlay.md) |
| §11 | İsimlendirme tutarlılığı | [rules/architecture.md](../rules/architecture.md) |
| §12 | "Bitti" tanımı | [SKILL.md](../SKILL.md) |
| §13 | Doküman sayfası standardı | [rules/docs-page.md](../rules/docs-page.md); site yapısı [arn-docs-site/SKILL.md](../../arn-docs-site/SKILL.md) |
| §14 | Yapılmaması gerekenler | [SKILL.md](../SKILL.md) |
| §15 | Sürümleme ve kalite | [rules/quality.md](../rules/quality.md) |
| §16 | Karar günlüğü | bu klasör |
| §17 | Henüz açık kararlar | [ROADMAP.md](../../../../ROADMAP.md) "Açık kararlar" |
| §18 | Bileşen referans dosyaları | [rules/component-files.md](../rules/component-files.md); boyut sınırları [SKILL.md](../SKILL.md#boyut-sınırları) |
