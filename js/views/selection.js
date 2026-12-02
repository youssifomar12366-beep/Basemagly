import { loadCollegeCatalog } from "../data.js";
import {
  getAcademicYearOptions,
  normalizeAcademicYearId
} from "../academic-years.js";
import { createLanguageSelector } from "../components/language-selector.js";
import {
  setI18nAttribute,
  setI18nText,
  setLocalizedText,
  t
} from "../i18n/i18n.js";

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

function addOptions(select, items, selectedValue = "") {
  select.replaceChildren();
  for (const item of items) {
    const option = new Option("", item.id);
    setLocalizedText(option, item.name);
    select.add(option);
  }
  select.selectedIndex = -1;
  if (items.some((item) => item.id === selectedValue)) {
    select.value = selectedValue;
  }
}

function addAcademicYearOptions(select, catalog, selectedValue) {
  const yearId = normalizeAcademicYearId(catalog, selectedValue);
  select.replaceChildren();
  for (const option of getAcademicYearOptions()) {
    const optionElement = new Option("", option.value);
    setI18nText(optionElement, option.labelKey);
    select.add(optionElement);
  }
  select.value = yearId;
}

export function renderSelection(app, universities, currentPreferences, onSubmit) {
  const page = createElement("div", "selection-page");
  const brandRow = createElement("div", "selection-brand-row");
  const brand = createElement("a", "selection-brand", "");
  brand.href = "#/select";
  setI18nAttribute(brand, "aria-label", "app.name");

  const brandMark = createElement("span", "selection-brand__mark", "ب");
  brandMark.setAttribute("aria-hidden", "true");
  brand.append(
    brandMark,
    setI18nText(createElement("span", "selection-brand__name"), "app.name")
  );
  brandRow.append(brand, createLanguageSelector());

  const intro = createElement("section", "selection-intro");
  intro.setAttribute("aria-labelledby", "selection-title");
  intro.append(
    setI18nText(createElement("p", "selection-eyebrow"), "app.tagline"),
    setI18nText(createElement("h1", "selection-intro__title"), "auth.introTitle"),
    setI18nText(
      createElement("p", "selection-intro__description"),
      "auth.introDescription"
    ),
    setI18nText(createElement("p", "selection-intro__features"), "auth.features")
  );
  intro.querySelector("h1").id = "selection-title";

  const panel = createElement("section", "selection-panel surface");
  panel.setAttribute("aria-labelledby", "selection-form-title");
  panel.append(
    setI18nText(createElement("h2", "selection-panel__title"), "auth.heading"),
    setI18nText(
      createElement("p", "selection-panel__description muted"),
      "auth.changeNote"
    )
  );
  panel.querySelector("h2").id = "selection-form-title";

  const form = createElement("form", "selection-form");
  const studentNameInput = createElement("input", "input");
  studentNameInput.id = "student-name";
  studentNameInput.name = "studentName";
  studentNameInput.type = "text";
  studentNameInput.autocomplete = "name";
  studentNameInput.required = true;
  studentNameInput.value =
    typeof currentPreferences.studentName === "string"
      ? currentPreferences.studentName
      : "";

  const universitySelect = createElement("select", "select");
  universitySelect.id = "university";
  universitySelect.name = "university";
  universitySelect.required = true;
  universitySelect.setAttribute("autocomplete", "off");
  addOptions(universitySelect, universities, currentPreferences.universityId);

  const collegeSelect = createElement("select", "select");
  collegeSelect.id = "college";
  collegeSelect.name = "college";
  collegeSelect.required = true;
  collegeSelect.disabled = true;

  const yearSelect = createElement("select", "select");
  yearSelect.id = "academic-year";
  yearSelect.name = "academic-year";
  yearSelect.disabled = true;
  addAcademicYearOptions(yearSelect, null, currentPreferences.academicYearId);

  const createField = (labelKey, control, hintKey = "") => {
    const field = createElement("div", "field");
    const label = setI18nText(createElement("label", "field__label"), labelKey);
    label.htmlFor = control.id;
    field.append(label, control);
    if (hintKey) {
      const hint = setI18nText(createElement("p", "field__hint muted"), hintKey);
      hint.id = `${control.id}-hint`;
      control.setAttribute("aria-describedby", hint.id);
      field.append(hint);
    }
    return field;
  };

  const feedback = createElement("p", "selection-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  feedback.hidden = true;

  const submitButton = setI18nText(
    createElement("button", "button button--primary selection-submit"),
    "auth.start"
  );
  submitButton.type = "submit";

  form.append(
    createField("auth.studentName", studentNameInput),
    createField("auth.university", universitySelect, "auth.universityHint"),
    createField("auth.college", collegeSelect, "auth.collegeHint"),
    createField("auth.academicYear", yearSelect),
    feedback,
    submitButton
  );
  panel.append(form);
  page.append(brandRow, intro, panel);

  let catalogRequest = 0;
  let selectedCatalog = null;

  const showFeedback = (messageKey, isError = false) => {
    if (messageKey) {
      setI18nText(feedback, messageKey);
    } else {
      delete feedback.dataset.i18n;
      feedback.textContent = "";
    }
    feedback.hidden = !messageKey;
    feedback.classList.toggle("selection-feedback--error", isError);
    feedback.setAttribute("role", isError ? "alert" : "status");
  };

  const updateYears = async (preferredYearId = "") => {
    const requestId = ++catalogRequest;
    selectedCatalog = null;
    yearSelect.disabled = true;
    addAcademicYearOptions(yearSelect, null, preferredYearId);

    if (!universitySelect.value || !collegeSelect.value) {
      return;
    }

    try {
      const catalog = await loadCollegeCatalog(universitySelect.value, collegeSelect.value);
      if (requestId !== catalogRequest) {
        return;
      }

      selectedCatalog = catalog;
      addAcademicYearOptions(yearSelect, catalog, preferredYearId);
      yearSelect.disabled = false;
      showFeedback("");
    } catch (error) {
      if (requestId !== catalogRequest) {
        return;
      }

      yearSelect.disabled = false;
      showFeedback("auth.collegeLoadError", true);
      console.error(error);
    }
  };

  const updateColleges = (preferredCollegeId = "", preferredYearId = "") => {
    const university = universities.find((item) => item.id === universitySelect.value);
    const colleges = university?.colleges ?? [];
    addOptions(collegeSelect, colleges, preferredCollegeId);
    collegeSelect.disabled = colleges.length === 0;
    updateYears(preferredYearId);
  };

  studentNameInput.addEventListener("input", () => {
    studentNameInput.setCustomValidity("");
  });

  universitySelect.addEventListener("change", () => {
    showFeedback("");
    updateColleges();
  });

  collegeSelect.addEventListener("change", () => {
    showFeedback("");
    updateYears();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const studentName = studentNameInput.value.trim();
    studentNameInput.setCustomValidity(
      studentName ? "" : t("auth.studentNameRequired")
    );
    if (!form.reportValidity() || !selectedCatalog) {
      if (!selectedCatalog && universitySelect.value && collegeSelect.value) {
        showFeedback("auth.collegeNotReady", true);
      }
      return;
    }

    onSubmit({
      ...currentPreferences,
      studentName,
      universityId: universitySelect.value,
      collegeId: collegeSelect.value,
      academicYearId: yearSelect.value
    });
  });

  const selectedUniversity = universities.find(
    (item) => item.id === universitySelect.value
  );
  if (selectedUniversity) {
    updateColleges(currentPreferences.collegeId, currentPreferences.academicYearId);
  }

  app.replaceChildren(page);
}
