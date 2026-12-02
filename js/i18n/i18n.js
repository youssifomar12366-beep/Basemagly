import { getCurrentLanguage, initializeLanguage, LANGUAGE_CHANGE_EVENT } from "./language-manager.js";
import { validateTranslationCatalogs } from "./translation-validator.js";

const LOCALE_URLS = {
  ar: "./data/locales/ar.json",
  en: "./data/locales/en.json"
};
const ATTRIBUTE_BINDINGS = "i18nAttributes";
let dictionaries = null;

async function loadLocale(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load translation file ${url}: ${response.status}`);
  }
  return response.json();
}

function getValue(dictionary, key) {
  return typeof key === "string"
    ? key.split(".").reduce((value, part) => value?.[part], dictionary)
    : undefined;
}

function interpolate(template, values, language) {
  if (!values) {
    return template;
  }

  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (match, key) => {
    const value = values[key];
    if (value === undefined || value === null) {
      return match;
    }
    return String(
      typeof value === "object" ? getLocalizedText(value, language) : value
    );
  });
}

export function t(key, values, language = getCurrentLanguage()) {
  if (!dictionaries) {
    return key;
  }

  const template =
    getValue(dictionaries[language], key) ??
    getValue(dictionaries.ar, key) ??
    getValue(dictionaries.en, key);
  return typeof template === "string"
    ? interpolate(template, values, language)
    : key;
}

export function getBilingualTranslation(key, values) {
  return {
    ar: t(key, values, "ar"),
    en: t(key, values, "en")
  };
}

export function getBilingualNumber(value) {
  return {
    ar: new Intl.NumberFormat("ar-EG").format(value),
    en: new Intl.NumberFormat("en-US").format(value)
  };
}

export function getLocalizedText(value, language = getCurrentLanguage()) {
  if (typeof value === "string") {
    return value;
  }
  if (!value || typeof value !== "object") {
    return "";
  }
  return value[language] || value.ar || value.en || "";
}

function readValues(element, property) {
  const serializedValues = element.dataset[property];
  return serializedValues ? JSON.parse(serializedValues) : undefined;
}

function applyAttributeBindings(element) {
  const bindings = readValues(element, ATTRIBUTE_BINDINGS) || {};
  for (const [attribute, binding] of Object.entries(bindings)) {
    const value = binding.localized
      ? getLocalizedText(binding.localized, getCurrentLanguage())
      : t(binding.key, binding.values, getCurrentLanguage());
    element.setAttribute(attribute, value);
  }
}

function applyLanguageSwitch(element) {
  const isArabic = getCurrentLanguage() === "ar";
  const translationKey = isArabic
    ? "language.switchToEnglish"
    : "language.switchToArabic";
  const shortcutKey = isArabic
    ? "language.targetEnglish"
    : "language.targetArabic";
  const tooltip = t(translationKey);

  element.title = tooltip;
  element.setAttribute("aria-label", tooltip);
  const shortcut = element.querySelector("[data-language-switch-label]");
  if (shortcut) {
    shortcut.textContent = t(shortcutKey);
  }
}

function applyElementTranslation(element) {
  if (element.dataset.i18n) {
    element.textContent = t(
      element.dataset.i18n,
      readValues(element, "i18nValues")
    );
  }

  if (
    element.dataset.localizedTextAr !== undefined ||
    element.dataset.localizedTextEn !== undefined
  ) {
    element.textContent = getLocalizedText(
      {
        ar: element.dataset.localizedTextAr,
        en: element.dataset.localizedTextEn
      },
      getCurrentLanguage()
    );
  }

  if (element.dataset.i18nDate) {
    const locale = getCurrentLanguage() === "ar" ? "ar-EG" : "en-US";
    element.textContent = new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(element.dataset.i18nDate));
  }

  if (element.dataset.i18nContent) {
    element.setAttribute("content", t(element.dataset.i18nContent));
  }
  if (element.hasAttribute("data-language-selector")) {
    element.value = getCurrentLanguage();
  }
  if (element.hasAttribute("data-language-switch")) {
    applyLanguageSwitch(element);
  }

  applyAttributeBindings(element);
}

export function applyTranslations(root = document) {
  const selector =
    "[data-i18n], [data-i18n-content], [data-localized-text-ar], [data-localized-text-en], [data-i18n-date], [data-i18n-attributes], [data-language-selector], [data-language-switch]";
  const elements = [];
  if (root.nodeType === Node.ELEMENT_NODE && root.matches(selector)) {
    elements.push(root);
  }
  elements.push(...root.querySelectorAll(selector));
  for (const element of elements) {
    applyElementTranslation(element);
  }

  document.title = t("app.title");
  const description = document.querySelector('meta[name="description"]');
  if (description) {
    description.content = t("app.description");
  }
}

export function setI18nText(element, key, values) {
  element.dataset.i18n = key;
  if (values) {
    element.dataset.i18nValues = JSON.stringify(values);
  } else {
    delete element.dataset.i18nValues;
  }
  element.textContent = t(key, values);
  return element;
}

export function setLocalizedText(element, value) {
  element.dataset.localizedTextAr = getLocalizedText(value, "ar");
  element.dataset.localizedTextEn = getLocalizedText(value, "en");
  element.textContent = getLocalizedText(value);
  return element;
}

export function setI18nAttribute(element, attribute, key, values) {
  const bindings = readValues(element, ATTRIBUTE_BINDINGS) || {};
  bindings[attribute] = { key, values };
  element.dataset[ATTRIBUTE_BINDINGS] = JSON.stringify(bindings);
  element.setAttribute(attribute, t(key, values));
  return element;
}

export function setLocalizedAttribute(element, attribute, value) {
  const bindings = readValues(element, ATTRIBUTE_BINDINGS) || {};
  bindings[attribute] = {
    localized: {
      ar: getLocalizedText(value, "ar"),
      en: getLocalizedText(value, "en")
    }
  };
  element.dataset[ATTRIBUTE_BINDINGS] = JSON.stringify(bindings);
  element.setAttribute(attribute, getLocalizedText(value));
  return element;
}

export function setLocalizedDate(element, isoDate) {
  element.dataset.i18nDate = isoDate;
  applyElementTranslation(element);
  return element;
}

export function bindLanguageSwitch(element) {
  element.setAttribute("data-language-switch", "");
  applyLanguageSwitch(element);
  return element;
}

export async function initializeI18n() {
  const [arabic, english] = await Promise.all([
    loadLocale(LOCALE_URLS.ar),
    loadLocale(LOCALE_URLS.en)
  ]);
  if (
    !arabic ||
    typeof arabic !== "object" ||
    Array.isArray(arabic) ||
    !english ||
    typeof english !== "object" ||
    Array.isArray(english)
  ) {
    throw new TypeError("Translation files must contain JSON objects.");
  }
  const validation = validateTranslationCatalogs(arabic, english);
  if (!validation.isValid) {
    throw new TypeError(
      `Translation catalogs are invalid: ${JSON.stringify(validation)}`
    );
  }

  dictionaries = { ar: arabic, en: english };
  initializeLanguage();
  window.addEventListener(LANGUAGE_CHANGE_EVENT, () => applyTranslations());
  applyTranslations();
}
