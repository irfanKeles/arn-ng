import {
  active,
  burst,
  cleanup,
  el,
  letters,
  make,
  panel,
  press,
  settle,
  trigger,
} from './select.testing';

const CITIES = [
  'Ankara',
  'Çorum',
  'Cizre',
  'Isparta',
  'İstanbul',
  'Ğ',
  'Ordu',
  'Ödemiş',
  'Sivas',
  'Şırnak',
  'Uşak',
  'Ünye',
  'New York',
].map((name) => ({ id: name, name }));

/**
 * What the closed select opens on, per typed text. Synthetic key events: the test driver has no key
 * for a letter outside the US layout (it inserts the text without a keydown).
 */
async function typed(locale: string, texts: readonly string[]): Promise<Record<string, string>> {
  const fixture = await make(`<div arnConfig [locale]="locale()">${el()}</div>`, (host) => {
    host.locale.set(locale);
    host.options.set(CITIES);
  });
  const found: Record<string, string> = {};

  trigger().focus();

  for (const keys of texts) {
    burst(...letters(keys));
    await settle(fixture);
    found[keys] = active() ?? '';
    await press(fixture, '{Escape}');
    expect(panel()).toBeNull();
  }

  return found;
}

describe('ArnSelect typeahead in the language of the config', () => {
  afterEach(cleanup);

  it('tr: i and ı are two letters, in both cases', async () => {
    const expected = { i: 'İstanbul', İ: 'İstanbul', ı: 'Isparta', I: 'Isparta' };

    expect(await typed('tr-TR', Object.keys(expected))).toEqual(expected);
  });

  it('tr: ç, ğ, ö, ş and ü find their own letter only', async () => {
    const expected = {
      ç: 'Çorum',
      c: 'Cizre',
      ğ: 'Ğ',
      ö: 'Ödemiş',
      o: 'Ordu',
      ş: 'Şırnak',
      s: 'Sivas',
      ü: 'Ünye',
      u: 'Uşak',
    };

    expect(await typed('tr-TR', Object.keys(expected))).toEqual(expected);
  });

  it('tr: letters in a row, and a label with a space', async () => {
    const expected = { ist: 'İstanbul', ısp: 'Isparta', şır: 'Şırnak', 'new y': 'New York' };

    expect(await typed('tr-TR', Object.keys(expected))).toEqual(expected);
  });

  it('en: i finds Isparta, a letter without its mark finds the marked one too', async () => {
    const expected = { i: 'Isparta', ista: 'İstanbul', c: 'Çorum', 'new y': 'New York' };

    expect(await typed('en-US', Object.keys(expected))).toEqual(expected);
  });

  it('a decomposed label is found', async () => {
    const fixture = await make(`<div arnConfig locale="tr-TR">${el()}</div>`, (host) => {
      host.options.set([
        { id: '1', name: 'Ankara' },
        { id: '2', name: 'Çorum'.normalize('NFD') },
      ]);
    });

    trigger().focus();
    burst(...letters('çor'));
    await settle(fixture);
    expect(active()?.normalize('NFC')).toBe('Çorum');
  });
});
