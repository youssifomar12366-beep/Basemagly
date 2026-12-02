const UNIVERSITY_INDEX_URL = "./data/universities.json";

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load ${url}: ${response.status}`);
  }

  return response.json();
}

function isLocalizedValue(value) {
  if (typeof value === "string") {
    return true;
  }
  return (
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    (typeof value.ar === "string" || typeof value.en === "string") &&
    (value.ar === undefined || typeof value.ar === "string") &&
    (value.en === undefined || typeof value.en === "string")
  );
}

function isDisplayText(value) {
  if (typeof value === "string") {
    return value.trim().length > 0;
  }
  return (
    isLocalizedValue(value) &&
    [value.ar, value.en].some(
      (part) => typeof part === "string" && part.trim().length > 0
    )
  );
}

function isAcademicName(value) {
  return (
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    typeof value.ar === "string" &&
    (value.en === undefined || typeof value.en === "string")
  );
}

function isValidResource(resource) {
  const validResource =
    typeof resource.id === "string" &&
    typeof resource.type === "string" &&
    isDisplayText(resource.title) &&
    (resource.description === undefined ||
      isLocalizedValue(resource.description)) &&
    (resource.file === undefined || typeof resource.file === "string");

  if (!validResource || resource.type !== "exam") {
    return validResource;
  }

  return (
    typeof resource.examYear === "string" &&
    ["midterm", "final"].includes(resource.examType) &&
    typeof resource.file === "string" &&
    resource.file.toLowerCase().endsWith(".pdf")
  );
}

function isValidTest(test) {
  return (
    test &&
    typeof test === "object" &&
    typeof test.id === "string" &&
    test.id.trim().length > 0 &&
    isDisplayText(test.title) &&
    Array.isArray(test.questions) &&
    test.questions.length > 0 &&
    test.questions.every((question) => {
      if (
        !question ||
        typeof question !== "object" ||
        typeof question.id !== "string" ||
        question.id.trim().length === 0 ||
        !isDisplayText(question.prompt) ||
        typeof question.correctOptionId !== "string" ||
        (question.explanation !== undefined &&
          !isLocalizedValue(question.explanation)) ||
        !Array.isArray(question.options) ||
        question.options.length < 2
      ) {
        return false;
      }

      if (
        !question.options.every(
          (option) =>
            option &&
            typeof option === "object" &&
            typeof option.id === "string" &&
            option.id.trim().length > 0 &&
            isDisplayText(option.text)
        )
      ) {
        return false;
      }

      const optionIds = question.options.map((option) => option.id);
      return (
        new Set(optionIds).size === optionIds.length &&
        optionIds.includes(question.correctOptionId)
      );
    })
  );
}

function isValidTests(tests) {
  if (!Array.isArray(tests) || !tests.every(isValidTest)) {
    return false;
  }

  return new Set(tests.map((test) => test.id)).size === tests.length;
}

export async function loadUniversities() {
  const index = await fetchJson(UNIVERSITY_INDEX_URL);
  if (
    !Array.isArray(index.universities) ||
    !index.universities.every(
      (university) =>
        typeof university.id === "string" &&
        isAcademicName(university.name) &&
        Array.isArray(university.colleges) &&
        university.colleges.every(
          (college) =>
            typeof college.id === "string" &&
            isAcademicName(college.name) &&
            typeof college.catalog === "string"
        )
    )
  ) {
    throw new TypeError("University data has an invalid structure.");
  }

  return index.universities;
}

export async function loadCollegeCatalog(universityId, collegeId) {
  const universities = await loadUniversities();
  const university = universities.find((item) => item.id === universityId);
  const college = university?.colleges.find((item) => item.id === collegeId);

  if (!college) {
    throw new Error(`College ${collegeId} was not found in ${universityId}.`);
  }

  const catalog = await fetchJson(college.catalog);
  const validSemesters =
    Array.isArray(catalog.semesters) &&
    catalog.semesters.every(
      (semester) =>
        typeof semester.id === "string" && isAcademicName(semester.name)
    );
  const semesterIds = new Set(
    validSemesters ? catalog.semesters.map((semester) => semester.id) : []
  );
  const validAcademicYears =
    Array.isArray(catalog.academicYears) &&
    catalog.academicYears.every(
      (year) =>
        typeof year.id === "string" &&
        isAcademicName(year.name) &&
        Array.isArray(year.semesters) &&
        year.semesters.every(
          (semester) =>
            semesterIds.has(semester.id) &&
            Array.isArray(semester.subjects) &&
            semester.subjects.every(
              (subject) =>
                typeof subject.id === "string" &&
                isAcademicName(subject.name) &&
                Array.isArray(subject.resources) &&
              subject.resources.every(isValidResource) &&
              (subject.tests === undefined ||
                isValidTests(subject.tests))
            )
        )
    );

  if (
    catalog.universityId !== universityId ||
    catalog.collegeId !== collegeId ||
    !validSemesters ||
    !validAcademicYears
  ) {
    throw new TypeError(`The catalog for ${collegeId} has an invalid structure.`);
  }

  return catalog;
}
