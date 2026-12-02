const STORAGE_KEY = "basemagly.preferences";
const STUDY_DATA_KEY = "basemagly.study-data";

function isSavedText(value) {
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

function isValidAttempt(attempt) {
  return (
    attempt &&
    typeof attempt.id === "string" &&
    typeof attempt.testId === "string" &&
    isSavedText(attempt.testTitle) &&
    isSavedText(attempt.subjectName) &&
    typeof attempt.yearId === "string" &&
    isSavedText(attempt.yearName) &&
    typeof attempt.semesterId === "string" &&
    isSavedText(attempt.semesterName) &&
    Number.isInteger(attempt.score) &&
    Number.isInteger(attempt.totalQuestions) &&
    attempt.score >= 0 &&
    attempt.score <= attempt.totalQuestions &&
    attempt.totalQuestions > 0 &&
    typeof attempt.completedAt === "string" &&
    Number.isFinite(Date.parse(attempt.completedAt))
  );
}

function validateStudyData(studyData) {
  if (
    !studyData ||
    typeof studyData !== "object" ||
    Array.isArray(studyData) ||
    !Array.isArray(studyData.attempts) ||
    !studyData.attempts.every(isValidAttempt)
  ) {
    throw new TypeError("Saved study data has an invalid structure.");
  }

  return studyData;
}

export function loadPreferences() {
  const storedValue = localStorage.getItem(STORAGE_KEY);
  if (storedValue === null) {
    return {};
  }

  const preferences = JSON.parse(storedValue);
  if (!preferences || typeof preferences !== "object" || Array.isArray(preferences)) {
    throw new TypeError("Saved preferences must be an object.");
  }

  return preferences;
}

export function savePreferences(preferences) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
}

export function loadStudyData() {
  const storedValue = localStorage.getItem(STUDY_DATA_KEY);
  if (storedValue === null) {
    return { attempts: [] };
  }

  return validateStudyData(JSON.parse(storedValue));
}

export function saveStudyData(studyData) {
  validateStudyData(studyData);
  localStorage.setItem(STUDY_DATA_KEY, JSON.stringify(studyData));
}
