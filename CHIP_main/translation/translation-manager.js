/* Load translations.js before this file. No external dependencies. */
(() => {
  'use strict';
  const dictionaries = window.CHIP_TRANSLATIONS;
  const storageKey = 'chipLanguage';
  const supported = lang => Object.hasOwn(dictionaries, lang);
  let language = 'en';
  try {
    const saved = localStorage.getItem(storageKey);
    if (supported(saved)) language = saved;
  } catch (_) { /* Storage may be disabled. */ }

  function t(key, fallback = key) {
    return dictionaries[language][key] ?? dictionaries.en[key] ?? fallback;
  }

  function applyTranslations(root = document) {
    const attributes = {
      'data-translate': null,
      'data-translate-placeholder': 'placeholder',
      'data-translate-aria-label': 'aria-label',
      'data-translate-title': 'title'
    };
    for (const [marker, target] of Object.entries(attributes)) {
      const elements = [...root.querySelectorAll(`[${marker}]`)];
      if (root.matches?.(`[${marker}]`)) elements.unshift(root);
      for (const element of elements) {
        const fallback = target ? element.getAttribute(target) : element.textContent;
        const value = t(element.getAttribute(marker), fallback ?? '');
        if (target) element.setAttribute(target, value);
        else element.textContent = value;
      }
    }
  }

  function setLanguage(next) {
    if (!supported(next)) next = 'en';
    language = next;
    document.documentElement.lang = language;
    try { localStorage.setItem(storageKey, language); } catch (_) {}
    applyTranslations();
    document.querySelectorAll('#languageSelector, [data-language-selector]')
      .forEach(selector => { selector.value = language; });
    document.dispatchEvent(new CustomEvent('chip:languagechange', { detail: { language } }));
  }

  window.CHIPTranslation = { t, setLanguage, applyTranslations, getLanguage: () => language };
  function init() {
    document.addEventListener('change', event => {
      if (event.target.matches('#languageSelector, [data-language-selector]')) {
        setLanguage(event.target.value);
      }
    });
    setLanguage(language);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
