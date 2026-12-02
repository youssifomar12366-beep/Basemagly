import { loadCollegeCatalog, loadUniversities } from "./data.js";
import {
  loadPreferences,
  loadStudyData,
  savePreferences,
  saveStudyData
} from "./storage.js";
import { renderSection } from "./views/section.js";
import { renderHome } from "./views/home.js";
import { renderSelection } from "./views/selection.js";
import { initializeI18n, setI18nText, t } from "./i18n/i18n.js";

const app = document.querySelector("#app");
let universities = [];
let preferences = {};
let routeRequest = 0;

function findSelection() {
  const university = universities.find((item) => item.id === preferences.universityId);
  const college = university?.colleges.find((item) => item.id === preferences.collegeId);
  return university && college ? { university, college } : null;
}

async function showAcademicRoute(route) {
  const selection = findSelection();
  if (!selection) {
    showSelection();
    return;
  }

  const requestId = ++routeRequest;
  try {
    const catalog = await loadCollegeCatalog(
      preferences.universityId,
      preferences.collegeId
    );

    if (requestId !== routeRequest) {
      return;
    }

    const updateFilters = (nextPreferences) => {
      try {
        savePreferences(nextPreferences);
        preferences = nextPreferences;
        return true;
      } catch (error) {
        showError(error);
        return false;
      }
    };
    const updateStudyData = (nextStudyData) => {
      try {
        saveStudyData(nextStudyData);
        return true;
      } catch (error) {
        showError(error);
        return false;
      }
    };
    const studyData =
      route === "self-test" || route === "statistics" ? loadStudyData() : null;

    if (route === "home") {
      renderHome(
        app,
        selection.university,
        selection.college,
        preferences,
        catalog,
        updateFilters
      );
    } else if (
      !renderSection(
        app,
        route,
        selection.university,
        selection.college,
        typeof preferences.studentName === "string"
          ? preferences.studentName.trim()
          : "",
        preferences,
        catalog,
        updateFilters,
        studyData,
        updateStudyData
      )
    ) {
      window.location.hash = "#/home";
    }
  } catch (error) {
    if (requestId === routeRequest) {
      showError(error);
    }
  }
}

function showSelection() {
  routeRequest += 1;
  renderSelection(app, universities, preferences, (nextPreferences) => {
    try {
      savePreferences(nextPreferences);
      preferences = nextPreferences;
      if (window.location.hash === "#/home") {
        renderRoute();
      } else {
        window.location.hash = "#/home";
      }
    } catch (error) {
      showError(error);
    }
  });
}

function renderRoute() {
  const route = window.location.hash.replace(/^#\//, "") || "home";
  if (route === "select") {
    showSelection();
    return;
  }

  showAcademicRoute(route);
}

function showError(error) {
  app.replaceChildren();
  const message = document.createElement("p");
  message.setAttribute("role", "alert");
  setI18nText(message, "errors.loadData");
  app.append(message);
  console.error(error);
}

async function start() {
  try {
    universities = await loadUniversities();
  } catch (error) {
    showError(error);
    return;
  }

  try {
    preferences = loadPreferences();
    window.addEventListener("hashchange", renderRoute);
    if (!window.location.hash && !findSelection()) {
      window.location.hash = "#/select";
    } else {
      renderRoute();
    }
  } catch (error) {
    showError(error);
  }
}

async function bootstrap() {
  try {
    await initializeI18n();
    await start();
  } catch (error) {
    app.replaceChildren();
    const message = document.createElement("p");
    message.setAttribute("role", "alert");
    const fallback = t("errors.loadFailed");
    message.textContent =
      fallback === "errors.loadFailed" ? error.message : fallback;
    app.append(message);
    console.error(error);
  }
}

bootstrap();
