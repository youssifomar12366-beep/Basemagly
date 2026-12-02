function flattenTranslations(value, prefix = "", flattened = new Map()) {
  for (const [key, entry] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      flattenTranslations(entry, path, flattened);
    } else {
      flattened.set(path, entry);
    }
  }

  return flattened;
}

export function validateTranslationCatalogs(arabic, english, referencedKeys = []) {
  const arabicEntries = flattenTranslations(arabic);
  const englishEntries = flattenTranslations(english);
  const keys = new Set([...arabicEntries.keys(), ...englishEntries.keys()]);
  const missingArabic = [];
  const missingEnglish = [];
  const emptyValues = [];

  for (const key of keys) {
    if (!arabicEntries.has(key)) {
      missingArabic.push(key);
    }
    if (!englishEntries.has(key)) {
      missingEnglish.push(key);
    }
    if (
      arabicEntries.has(key) &&
      (typeof arabicEntries.get(key) !== "string" ||
        arabicEntries.get(key).trim() === "")
    ) {
      emptyValues.push(`ar:${key}`);
    }
    if (
      englishEntries.has(key) &&
      (typeof englishEntries.get(key) !== "string" ||
        englishEntries.get(key).trim() === "")
    ) {
      emptyValues.push(`en:${key}`);
    }
  }

  const unusedKeys =
    referencedKeys.length > 0
      ? [...keys].filter((key) => !referencedKeys.includes(key))
      : [];
  return {
    missingArabic,
    missingEnglish,
    emptyValues,
    unusedKeys,
    isValid:
      missingArabic.length === 0 &&
      missingEnglish.length === 0 &&
      emptyValues.length === 0
  };
}
