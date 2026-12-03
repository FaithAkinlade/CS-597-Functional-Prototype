/**
 * Shared translation manager for CHIP. Load translations.js first.
 * Runs entirely in the browser; no translation API is required.
 * HTML uses data-translate attributes; JavaScript uses CHIPTranslation.t().
 */
// Wrap internal variables in a private scope to avoid conflicts with feature scripts.
(() => {
  'use strict';
  // Read the shared dictionaries and define the browser storage key.
  const dictionaries = window.CHIP_TRANSLATIONS;
  const storageKey = 'chipLanguage';
  // Accept only languages that exist in the dictionary.
  const supported = lang => Object.hasOwn(dictionaries, lang);
  // Default to English, then restore the saved preference if available.
  let language = 'en';
  try {
    const saved = localStorage.getItem(storageKey);
    if (supported(saved)) language = saved;
  } catch (_) { /* Storage may be disabled. */ }

  // Look up a key in the current language, then English, then the supplied fallback.
  function t(key, fallback = key) {
    return dictionaries[language][key] ?? dictionaries.en[key] ?? fallback;
  }

  // Translate marked elements in the whole document or a newly rendered section.
  function applyTranslations(root = document) {
    // Map each custom HTML marker to the attribute it updates.
    // null means update visible text instead of an HTML attribute.
    const attributes = {
      'data-translate': null,
      'data-translate-placeholder': 'placeholder',
      'data-translate-aria-label': 'aria-label',
      'data-translate-title': 'title'
    };
    // Process each type of translation marker.
    for (const [marker, target] of Object.entries(attributes)) {
      // Include matching descendants and the root itself, if it matches.
      const elements = [...root.querySelectorAll(`[${marker}]`)];
      if (root.matches?.(`[${marker}]`)) elements.unshift(root);
      for (const element of elements) {
        // Preserve existing text if the dictionary has no matching key.
        const fallback = target ? element.getAttribute(target) : element.textContent;
        const value = t(element.getAttribute(marker), fallback ?? '');
        // Use a text-only span for labels with icons: textContent replaces children.
        if (target) element.setAttribute(target, value);
        else if (element.textContent !== value) element.textContent = value;
      }
    }
  }

  // Change the active language, persist it, and refresh the interface.
  function setLanguage(next) {
    if (!supported(next)) next = 'en';
    language = next;
    // Update the HTML language for screen readers and browser accessibility.
    document.documentElement.lang = language;
    // Keep the preference across page navigation and browser restarts.
    try { localStorage.setItem(storageKey, language); } catch (_) { /* Storage unavailable; continue for this page. */ }
    // Refresh marked text and synchronize all language selectors.
    applyTranslations();
    document.querySelectorAll('#languageSelector, [data-language-selector]')
      .forEach(selector => { selector.value = language; });
    // Notify feature scripts so they can refresh dynamically generated labels.
    document.dispatchEvent(new CustomEvent('chip:languagechange', { detail: { language } }));
  }

  // Expose only the public functions needed by other CHIP scripts.
  window.CHIPTranslation = { t, setLanguage, applyTranslations, getLanguage: () => language };
  // Initialize after HTML is available. Event delegation also supports selectors added later.
  function init() {
    document.addEventListener('change', event => {
      if (event.target.matches('#languageSelector, [data-language-selector]')) {
        setLanguage(event.target.value);
      }
    });
    // Apply the saved language on every page load.
    setLanguage(language);
    // Translate marked elements inserted by feature scripts.
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType === 1) applyTranslations(node);
      }
    }).observe(document.body, { childList: true, subtree: true });
  }
  // Wait for the DOM if needed; otherwise initialize immediately.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
