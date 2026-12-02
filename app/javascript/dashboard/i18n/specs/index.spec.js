import languagesConfig from '../../../../../config/initializers/languages.rb?raw';
import messages, { loadLocaleMessages } from '../index';

const localeFiles = import.meta.glob('../locale/*/*.json', {
  eager: true,
  import: 'default',
});

const enabledLocales = Array.from(
  languagesConfig.matchAll(/iso_639_1_code: '([^']+)', enabled: true/g),
  match => match[1]
);

const filesOf = locale =>
  Object.entries(localeFiles).filter(([path]) => path.split('/')[2] === locale);

describe('dashboard i18n', () => {
  it('bundles only English and loads the other locales on demand', () => {
    expect(Object.keys(messages)).toEqual(['en']);
  });

  it('has translation files for every locale enabled in the backend', () => {
    enabledLocales.forEach(locale => {
      expect(filesOf(locale).length, locale).toBeGreaterThan(0);
    });
  });

  it('merges every file of an on-demand locale without overwriting a key', async () => {
    const loaded = {};
    const i18n = {
      availableLocales: [],
      setLocaleMessage: (locale, translations) => {
        loaded[locale] = translations;
      },
    };

    await Promise.all(
      enabledLocales
        .filter(locale => locale !== 'en')
        .map(locale => loadLocaleMessages(i18n, locale))
    );

    enabledLocales
      .filter(locale => locale !== 'en')
      .forEach(locale => {
        filesOf(locale).forEach(([path, translations]) => {
          Object.entries(translations).forEach(([key, value]) => {
            expect(loaded[locale][key], `${path} ${key}`).toEqual(value);
          });
        });
      });
  });
});
