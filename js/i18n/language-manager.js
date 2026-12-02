const LANGUAGE_KEY = "basemagly.language";
const SUPPORTED_LANGUAGES = new Set(["ar", "en"]);
const LANGUAGE_CHANGE_EVENT = "basemagly:languagechange";

let currentLanguage = "ar";
let initialized = false;

function applyLanguage(language) {
  currentLanguage = language;
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
}

function normalizeLanguage(language) {
  return SUPPORTED_LANGUAGES.has(language) ? language : "ar";
}

export function initializeLanguage() {
  if (initialized) {
    return currentLanguage;
  }

  currentLanguage = normalizeLanguage(localStorage.getItem(LANGUAGE_KEY));
  applyLanguage(currentLanguage);
  window.addEventListener("storage", (event) => {
    if (event.key !== LANGUAGE_KEY) {
      return;
    }

    const language = normalizeLanguage(event.newValue);
    if (language === currentLanguage) {
      return;
    }

    applyLanguage(language);
    window.dispatchEvent(
      new CustomEvent(LANGUAGE_CHANGE_EVENT, { detail: { language } })
    );
  });
  initialized = true;
  return currentLanguage;
}

export function getCurrentLanguage() {
  return currentLanguage;
}

export function setLanguage(language) {
  if (!SUPPORTED_LANGUAGES.has(language)) {
    throw new RangeError(`Unsupported language: ${language}`);
  }

  localStorage.setItem(LANGUAGE_KEY, language);
  if (language === currentLanguage) {
    return;
  }

  applyLanguage(language);
  window.dispatchEvent(
    new CustomEvent(LANGUAGE_CHANGE_EVENT, { detail: { language } })
  );
}

export { LANGUAGE_CHANGE_EVENT };
