// Only English ships in the main bundle; every other language is its own set of
// chunks, fetched the first time the UI switches to it. Locales are discovered
// from the folders in ./locale, so a new language needs no line here.
const englishFiles = import.meta.glob('./locale/en/*.json', {
  eager: true,
  import: 'default',
});

const otherLocaleFiles = import.meta.glob(
  ['./locale/*/*.json', '!./locale/en/*.json'],
  { import: 'default' }
);

const en = Object.assign({}, ...Object.values(englishFiles));

export const loadLocaleMessages = async (i18n, locale) => {
  if (!locale || i18n.availableLocales.includes(locale)) return;

  const loaders = Object.entries(otherLocaleFiles).filter(
    ([path]) => path.split('/')[2] === locale
  );
  if (!loaders.length) return;

  const files = await Promise.all(loaders.map(([, load]) => load()));
  i18n.setLocaleMessage(locale, Object.assign({}, ...files));
};

const LOCALE_STORAGE_KEY = 'chatwoot_ui_locale';

// The server only knows the installation default at page load, so the language
// the user last used is remembered in the browser and requested first.
export const getInitialLocale = () =>
  localStorage.getItem(LOCALE_STORAGE_KEY) ||
  window.chatwootConfig.selectedLocale;

export const rememberLocale = locale =>
  localStorage.setItem(LOCALE_STORAGE_KEY, locale);

export default { en };
