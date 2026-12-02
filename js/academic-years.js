export const ALL_ACADEMIC_YEARS_ID = "all";

export const ACADEMIC_YEAR_LEVELS = [
  { id: "first", labelKey: "academic.first" },
  { id: "second", labelKey: "academic.second" },
  { id: "third", labelKey: "academic.third" },
  { id: "fourth", labelKey: "academic.fourth" }
];

export function getAcademicYearOptions() {
  return [
    ...ACADEMIC_YEAR_LEVELS.map((year) => ({
      labelKey: year.labelKey,
      value: year.id
    })),
    { labelKey: "academic.allYears", value: ALL_ACADEMIC_YEARS_ID }
  ];
}

export function isAllAcademicYears(academicYearId) {
  return (
    academicYearId === null ||
    academicYearId === undefined ||
    academicYearId === "" ||
    academicYearId === ALL_ACADEMIC_YEARS_ID
  );
}

export function getAcademicYearLevelId(catalog, year) {
  const explicitLevel = ACADEMIC_YEAR_LEVELS.find((level) => level.id === year.id);
  if (explicitLevel) {
    return explicitLevel.id;
  }

  const academicYears = Array.isArray(catalog?.academicYears)
    ? catalog.academicYears
    : [];
  const index = academicYears.findIndex((entry) => entry.id === year.id);
  return ACADEMIC_YEAR_LEVELS[index]?.id || null;
}

export function normalizeAcademicYearId(catalog, academicYearId) {
  if (isAllAcademicYears(academicYearId)) {
    return ALL_ACADEMIC_YEARS_ID;
  }

  if (ACADEMIC_YEAR_LEVELS.some((year) => year.id === academicYearId)) {
    return academicYearId;
  }

  const academicYears = Array.isArray(catalog?.academicYears)
    ? catalog.academicYears
    : [];
  const catalogYear = academicYears.find(
    (year) => year.id === academicYearId
  );
  return catalogYear
    ? getAcademicYearLevelId({ academicYears }, catalogYear) ||
        ALL_ACADEMIC_YEARS_ID
    : ALL_ACADEMIC_YEARS_ID;
}
