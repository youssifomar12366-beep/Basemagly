import { navigationGroups } from "../navigation.js";
import { createLanguageSelector } from "./language-selector.js";
import {
  setI18nAttribute,
  setI18nText,
  setLocalizedText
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

export function createSidebar(university, college, studentName, activeRoute) {
  const sidebar = createElement("aside", "sidebar");
  setI18nAttribute(sidebar, "aria-label", "navigation.academicNavigation");

  const top = createElement("div", "sidebar__top");
  const brand = setI18nText(createElement("a", "sidebar-brand"), "app.name");
  brand.href = "#/home";
  const brandRow = createElement("div", "sidebar-brand-row");
  brandRow.append(brand, createLanguageSelector());

  const profile = createElement("section", "sidebar-profile");
  setI18nAttribute(profile, "aria-label", "navigation.profile");
  const student = createElement("p", "sidebar-profile__name");
  if (studentName) {
    setLocalizedText(student, studentName);
  } else {
    setI18nText(student, "home.welcome");
  }
  profile.append(
    student,
    setLocalizedText(createElement("p", "sidebar-profile__university"), university.name),
    setLocalizedText(createElement("p", "sidebar-profile__college"), college.name)
  );

  const changeLink = setI18nText(
    createElement("a", "sidebar-profile__change"),
    "navigation.changeSelection"
  );
  changeLink.href = "#/select";
  profile.append(changeLink);
  top.append(brandRow, profile);

  const navigation = createElement("nav", "sidebar-nav");
  setI18nAttribute(navigation, "aria-label", "navigation.sections");

  const homeListItem = createElement("div", "sidebar-nav__home");
  const homeLink = setI18nText(
    createElement("a", "sidebar-nav__link"),
    "navigation.home"
  );
  homeLink.href = "#/home";
  if (activeRoute === "home") {
    homeLink.classList.add("is-active");
    homeLink.setAttribute("aria-current", "page");
  }
  homeListItem.append(homeLink);
  navigation.append(homeListItem);

  for (const group of navigationGroups) {
    const groupElement = createElement("section", "sidebar-nav__group");
    const heading = setI18nText(
      createElement("h2", "sidebar-nav__heading"),
      group.titleKey
    );
    const list = createElement("ul", "sidebar-nav__list");

    for (const item of group.items) {
      const listItem = createElement("li", "sidebar-nav__item");
      const link = setI18nText(
        createElement("a", "sidebar-nav__link"),
        item.labelKey
      );
      link.href = `#/${item.id}`;
      if (item.id === activeRoute) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      }

      listItem.append(link);
      list.append(listItem);
    }

    groupElement.append(heading, list);
    navigation.append(groupElement);
  }

  sidebar.append(top, navigation);
  return sidebar;
}
