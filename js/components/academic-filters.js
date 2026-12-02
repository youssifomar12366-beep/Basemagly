import {
  getAcademicYearOptions,
  normalizeAcademicYearId
} from "../academic-years.js";
import { setI18nText, setLocalizedText } from "../i18n/i18n.js";

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text) {
    element.textContent = text;
  }
  return element;
}

function createFilter(labelKey, id, options, selectedValue) {
  const field = createElement("div", "field dashboard-filter");
  const label = setI18nText(createElement("label", "field__label"), labelKey);
  const select = createElement("select", "select");
  select.id = id;
  select.name = id;
  label.htmlFor = id;

  for (const option of options) {
    const optionElement = new Option("", option.value);
    if (option.labelKey) {
      setI18nText(optionElement, option.labelKey);
    } else {
      setLocalizedText(optionElement, option.label);
    }
    select.add(optionElement);
  }
  select.value = selectedValue || "";
  field.append(label, select);
  return { field, select };
}

export function createAcademicFilters(catalog, preferences, onChange) {
  const academicYearId = normalizeAcademicYearId(
    catalog,
    preferences.academicYearId
  );
  const semesterId = catalog.semesters.some(
    (semester) => semester.id === preferences.semesterId
  )
    ? preferences.semesterId
    : null;
  let currentPreferences = {
    ...preferences,
    academicYearId,
    semesterId
  };

  const yearOptions = getAcademicYearOptions();
  const semesterOptions = [
    { labelKey: "academic.allSemesters", value: "" },
    ...catalog.semesters.map((semester) => ({
      label: semester.name,
      value: semester.id
    }))
  ];

  const { field: yearField, select: yearSelect } = createFilter(
    "academic.academicYear",
    "academic-year-filter",
    yearOptions,
    academicYearId
  );
  const { field: semesterField, select: semesterSelect } = createFilter(
    "academic.semester",
    "semester-filter",
    semesterOptions,
    semesterId
  );

  const filters = createElement("div", "dashboard-filters");
  filters.append(yearField, semesterField);

  const updatePreference = (key, value, controlId) => {
    currentPreferences = {
      ...currentPreferences,
      [key]: key === "academicYearId" ? value : value || null
    };
    onChange({ ...currentPreferences }, controlId);
  };

  yearSelect.addEventListener("change", () => {
    updatePreference("academicYearId", yearSelect.value, yearSelect.id);
  });
  semesterSelect.addEventListener("change", () => {
    updatePreference("semesterId", semesterSelect.value, semesterSelect.id);
  });

  return {
    element: filters,
    preferences: currentPreferences
  };
}
