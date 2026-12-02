import { createAcademicFilters } from "../components/academic-filters.js";
import { createSidebar } from "../components/sidebar.js";
import {
  getAcademicYearLevelId,
  isAllAcademicYears,
  normalizeAcademicYearId
} from "../academic-years.js";
import {
  getBilingualNumber,
  setI18nAttribute,
  setI18nText,
  setLocalizedDate,
  setLocalizedText
} from "../i18n/i18n.js";

function formatNumber(value, language = document.documentElement.lang) {
  return new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-US").format(
    value
  );
}

function localizedPercentage(value) {
  const formatted = getBilingualNumber(value);
  return { ar: `${formatted.ar}%`, en: `${formatted.en}%` };
}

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

function createEmptyState(title, description) {
  const state = createElement("div", "empty-state");
  state.append(
    setI18nText(createElement("h2", "empty-state__title"), title),
    setI18nText(createElement("p", ""), description)
  );
  return state;
}

function createPageLayout(university, college, studentName, route, title) {
  const layout = createElement("div", "app-layout");
  const sidebar = createSidebar(university, college, studentName, route);
  const main = createElement("main", "main-content");
  const content = createElement("div", "main-content__inner content-stack");
  const heading = createElement("header", "page-heading page-heading--filters");
  heading.append(setI18nText(createElement("h1", "page-title"), title));
  content.append(heading);
  main.append(content);
  layout.append(sidebar, main);
  return { layout, content, heading };
}

function collectTests(catalog, preferences) {
  const tests = [];
  const years = catalog.academicYears.filter(
    (year) =>
      isAllAcademicYears(preferences.academicYearId) ||
      getAcademicYearLevelId(catalog, year) === preferences.academicYearId
  );

  for (const year of years) {
    const semesters = year.semesters.filter(
      (semester) => !preferences.semesterId || semester.id === preferences.semesterId
    );
    for (const semester of semesters) {
      const semesterDefinition = catalog.semesters.find(
        (item) => item.id === semester.id
      );
      for (const subject of semester.subjects) {
        for (const test of subject.tests || []) {
          tests.push({
            test,
            subject,
            year,
            semester: semesterDefinition,
            academicYearId:
              getAcademicYearLevelId(catalog, year) || year.id,
            testKey: `${year.id}:${semester.id}:${subject.id}:${test.id}`
          });
        }
      }
    }
  }

  return tests;
}

function createTestCard(entry, onStart) {
  const card = createElement("article", "test-card surface");
  const title = setLocalizedText(
    createElement("h2", "resource-card__title"),
    entry.test.title
  );
  const metadata = setI18nText(
    createElement("p", "muted test-card__metadata"),
    "studentTools.attemptMetadata",
    {
      subject: entry.subject.name,
      year: entry.year.name,
      semester: entry.semester.name
    }
  );
  const questionCount = setI18nText(
    createElement("p", "muted test-card__metadata"),
    "studentTools.questionCount",
    { count: getBilingualNumber(entry.test.questions.length) }
  );
  const button = setI18nText(
    createElement("button", "button button--primary"),
    "studentTools.start"
  );
  button.type = "button";
  button.addEventListener("click", () => onStart(entry));
  card.append(title, metadata, questionCount, button);
  return card;
}

function createTestForm(entry, onSubmit, onBack) {
  const section = createElement("section", "content-stack");
  const heading = createElement("div", "student-tool-heading");
  const backButton = setI18nText(
    createElement("button", "button button--secondary"),
    "studentTools.backToTests"
  );
  backButton.type = "button";
  backButton.addEventListener("click", onBack);
  heading.append(
    setLocalizedText(
      createElement("h2", "section-heading__title"),
      entry.test.title
    ),
    backButton
  );

  const form = createElement("form", "test-form");
  entry.test.questions.forEach((question, questionIndex) => {
    const fieldset = createElement("fieldset", "question-card surface");
    const legend = createElement(
      "legend",
      "question-card__prompt",
      ""
    );
    setI18nText(legend, "studentTools.questionNumber", {
      number: getBilingualNumber(questionIndex + 1),
      question: question.prompt
    });
    const options = createElement("div", "question-card__options");
    question.options.forEach((option, optionIndex) => {
      const optionId = `question-${questionIndex}-option-${optionIndex}`;
      const label = createElement("label", "question-option");
      const input = createElement("input");
      input.type = "radio";
      input.name = `question-${questionIndex}`;
      input.value = option.id;
      input.required = optionIndex === 0;
      input.id = optionId;
      label.htmlFor = optionId;
      label.append(
        input,
        setLocalizedText(createElement("span", ""), option.text)
      );
      options.append(label);
    });
    fieldset.append(legend, options);
    form.append(fieldset);
  });

  const submitButton = setI18nText(
    createElement("button", "button button--primary"),
    "studentTools.finish"
  );
  submitButton.type = "submit";
  form.append(submitButton);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const answers = new FormData(form);
    onSubmit(
      entry.test.questions.map((question, index) => ({
        question,
        answerId: answers.get(`question-${index}`)
      }))
    );
  });

  section.append(heading, form);
  return section;
}

function createTestResults(entry, answers, score, onRetake, onBack) {
  const section = createElement("section", "content-stack");
  const heading = createElement("div", "student-tool-heading");
  const actions = createElement("div", "resource-card__actions");
  const retakeButton = setI18nText(
    createElement("button", "button button--secondary"),
    "studentTools.retake"
  );
  retakeButton.type = "button";
  retakeButton.addEventListener("click", onRetake);
  const backButton = setI18nText(
    createElement("button", "button button--primary"),
    "studentTools.backToTests"
  );
  backButton.type = "button";
  backButton.addEventListener("click", onBack);
  actions.append(retakeButton, backButton);
  heading.append(
    setLocalizedText(
      createElement("h2", "section-heading__title"),
      entry.test.title
    ),
    actions
  );

  section.append(
    heading,
    createElement(
      "p",
      "test-score surface",
      ""
    )
  );
  setI18nText(
    section.lastElementChild,
    "studentTools.score",
    {
      score: getBilingualNumber(score),
      total: getBilingualNumber(entry.test.questions.length)
    }
  );

  entry.test.questions.forEach((question, index) => {
    const selected = answers[index].answerId;
    const correctOption = question.options.find(
      (option) => option.id === question.correctOptionId
    );
    const isCorrect = selected === question.correctOptionId;
    const feedback = createElement(
      "article",
      "question-feedback surface",
      ""
    );
    feedback.append(
      setI18nText(
        createElement("h3", "question-feedback__prompt"),
        "studentTools.questionNumber",
        { number: getBilingualNumber(index + 1), question: question.prompt }
      ),
      isCorrect
        ? setI18nText(
            createElement(
              "p",
              "question-feedback__status is-correct"
            ),
            "studentTools.correct"
          )
        : setI18nText(
            createElement(
              "p",
              "question-feedback__status is-incorrect"
            ),
            "studentTools.correctAnswer",
            { answer: correctOption.text }
          )
    );
    if (question.explanation) {
      feedback.append(
        setLocalizedText(createElement("p", "muted"), question.explanation)
      );
    }
    section.append(feedback);
  });

  return section;
}

export function renderSelfTest(
  app,
  university,
  college,
  studentName,
  preferences,
  catalog,
  onFilterChange,
  studyData,
  onStudyDataChange
) {
  const { layout, content, heading } = createPageLayout(
    university,
    college,
    studentName,
    "self-test",
    "navigation.selfTest"
  );
  let currentPreferences = preferences;
  let currentStudyData = studyData;
  let activeTest = null;
  let completedTest = null;
  const { element: filters, preferences: filterPreferences } = createAcademicFilters(
    catalog,
    preferences,
    (nextPreferences, focusTarget) => {
      if (!onFilterChange(nextPreferences)) {
        return;
      }
      currentPreferences = nextPreferences;
      renderSelfTest(
        app,
        university,
        college,
        studentName,
        nextPreferences,
        catalog,
        onFilterChange,
        currentStudyData,
        onStudyDataChange
      );
      app.querySelector(`#${focusTarget}`)?.focus({ preventScroll: true });
    }
  );
  currentPreferences = filterPreferences;
  heading.append(filters);

  const testContent = createElement("div", "content-stack");
  testContent.setAttribute("aria-live", "polite");

  function renderTestContent() {
    testContent.replaceChildren();

    if (completedTest) {
      testContent.append(
        createTestResults(
          activeTest,
          completedTest.answers,
          completedTest.score,
          () => {
            completedTest = null;
            renderTestContent();
          },
          () => {
            activeTest = null;
            completedTest = null;
            renderTestContent();
          }
        )
      );
      return;
    }

    if (activeTest) {
      testContent.append(
        createTestForm(
          activeTest,
          (answers) => {
            const score = answers.filter(
              ({ question, answerId }) => answerId === question.correctOptionId
            ).length;
            const completedAt = new Date().toISOString();
            const attempt = {
              id: `${activeTest.testKey}:${completedAt}`,
              testId: activeTest.test.id,
              testTitle: activeTest.test.title,
              subjectName: activeTest.subject.name,
              yearId: activeTest.academicYearId,
              yearName: activeTest.year.name,
              semesterId: activeTest.semester.id,
              semesterName: activeTest.semester.name,
              score,
              totalQuestions: activeTest.test.questions.length,
              completedAt
            };
            const nextStudyData = {
              attempts: [...currentStudyData.attempts, attempt]
            };
            if (!onStudyDataChange(nextStudyData)) {
              return;
            }
            currentStudyData = nextStudyData;
            completedTest = { answers, score };
            renderTestContent();
          },
          () => {
            activeTest = null;
            renderTestContent();
          }
        )
      );
      return;
    }

    const tests = collectTests(catalog, currentPreferences);
    if (tests.length === 0) {
      testContent.append(
        createEmptyState(
          "studentTools.noTests",
          "studentTools.testsAppear"
        )
      );
      return;
    }

    const grid = createElement("div", "content-grid");
    for (const entry of tests) {
      grid.append(createTestCard(entry, (selectedTest) => {
        activeTest = selectedTest;
        renderTestContent();
      }));
    }
    testContent.append(grid);
  }

  renderTestContent();
  content.append(testContent);
  app.replaceChildren(layout);
}

function createMetric(labelKey, value) {
  const card = createElement("article", "metric-card surface");
  card.append(
    setI18nText(createElement("p", "metric-card__label muted"), labelKey),
    setLocalizedText(createElement("p", "metric-card__value"), value)
  );
  return card;
}

function createScoreChart(attempts) {
  const chart = createElement("section", "content-stack");
  chart.setAttribute("aria-labelledby", "score-chart-title");
  chart.append(
    setI18nText(
      createElement("h2", "section-heading__title"),
      "studentTools.attemptsChart"
    )
  );
  chart.querySelector("h2").id = "score-chart-title";
  const rows = createElement("div", "score-chart");

  for (const attempt of attempts.slice(0, 8).reverse()) {
    const percentage = Math.round((attempt.score / attempt.totalQuestions) * 100);
    const row = createElement("div", "score-chart__row");
    const label = setLocalizedText(
      createElement("span", "score-chart__label"),
      attempt.testTitle
    );
    const track = createElement("div", "score-chart__track");
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(percentage));
    setI18nAttribute(track, "aria-label", "studentTools.progressLabel", {
      title: attempt.testTitle,
      percentage: getBilingualNumber(percentage)
    });
    const fill = createElement("div", "score-chart__fill");
    fill.style.width = `${percentage}%`;
    track.append(fill);
    row.append(
      label,
      track,
      setLocalizedText(createElement("span", "score-chart__value"), {
        ar: `${formatNumber(attempt.score, "ar")}/${formatNumber(attempt.totalQuestions, "ar")}`,
        en: `${formatNumber(attempt.score, "en")}/${formatNumber(attempt.totalQuestions, "en")}`
      })
    );
    rows.append(row);
  }

  chart.append(rows);
  return chart;
}

function createAttemptList(attempts) {
  const section = createElement("section", "content-stack");
  section.setAttribute("aria-labelledby", "attempt-history-title");
  const heading = setI18nText(
    createElement("h2", "section-heading__title"),
    "studentTools.attemptHistory"
  );
  heading.id = "attempt-history-title";
  const list = createElement("div", "attempt-list");

  for (const attempt of attempts) {
    const card = createElement("article", "attempt-card surface");
    const details = createElement("div", "attempt-card__details");
    details.append(
      setLocalizedText(
        createElement("h3", "attempt-card__title"),
        attempt.testTitle
      ),
      setI18nText(createElement("p", "muted"), "studentTools.attemptMetadata", {
        subject: attempt.subjectName,
        year: attempt.yearName,
        semester: attempt.semesterName
      }),
      setLocalizedDate(createElement("p", "muted"), attempt.completedAt)
    );
    const percentage = Math.round((attempt.score / attempt.totalQuestions) * 100);
    card.append(
      details,
      setLocalizedText(createElement("span", "badge"), {
        ar: `${formatNumber(attempt.score, "ar")}/${formatNumber(attempt.totalQuestions, "ar")} · ${percentage}%`,
        en: `${formatNumber(attempt.score, "en")}/${formatNumber(attempt.totalQuestions, "en")} · ${percentage}%`
      })
    );
    list.append(card);
  }

  section.append(heading, list);
  return section;
}

export function renderStatistics(
  app,
  university,
  college,
  studentName,
  preferences,
  catalog,
  onFilterChange,
  studyData
) {
  const { layout, content, heading } = createPageLayout(
    university,
    college,
    studentName,
    "statistics",
    "navigation.statistics"
  );
  const { element: filters, preferences: filterPreferences } = createAcademicFilters(
    catalog,
    preferences,
    (nextPreferences, focusTarget) => {
      if (!onFilterChange(nextPreferences)) {
        return;
      }
      renderStatistics(
        app,
        university,
        college,
        studentName,
        nextPreferences,
        catalog,
        onFilterChange,
        studyData
      );
      app.querySelector(`#${focusTarget}`)?.focus({ preventScroll: true });
    }
  );
  heading.append(filters);

  const attempts = studyData.attempts
    .filter(
      (attempt) =>
        (isAllAcademicYears(filterPreferences.academicYearId) ||
          normalizeAcademicYearId(catalog, attempt.yearId) ===
            filterPreferences.academicYearId) &&
        (!filterPreferences.semesterId ||
          attempt.semesterId === filterPreferences.semesterId)
    )
    .sort((left, right) => right.completedAt.localeCompare(left.completedAt));

  if (attempts.length === 0) {
    content.append(
      createEmptyState(
        "studentTools.noResults",
        "studentTools.completeTest"
      )
    );
    app.replaceChildren(layout);
    return;
  }

  const totalScore = attempts.reduce((sum, attempt) => sum + attempt.score, 0);
  const totalQuestions = attempts.reduce(
    (sum, attempt) => sum + attempt.totalQuestions,
    0
  );
  const bestPercentage = Math.max(
    ...attempts.map((attempt) =>
      Math.round((attempt.score / attempt.totalQuestions) * 100)
    )
  );
  const metrics = createElement("div", "metric-grid");
  metrics.append(
    createMetric(
      "studentTools.attemptCount",
      getBilingualNumber(attempts.length)
    ),
    createMetric(
      "studentTools.average",
      localizedPercentage(Math.round((totalScore / totalQuestions) * 100))
    ),
    createMetric("studentTools.bestScore", localizedPercentage(bestPercentage))
  );
  content.append(metrics, createScoreChart(attempts), createAttemptList(attempts));
  app.replaceChildren(layout);
}
