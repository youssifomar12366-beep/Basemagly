import { getCurrentLanguage, setLanguage } from "../i18n/language-manager.js";
import { bindLanguageSwitch } from "../i18n/i18n.js";

function createLanguageIcon() {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("focusable", "false");

  const paths = [
    "M3 5h12",
    "M9 3v2",
    "M7 5c0 4-2 6-5 7",
    "M4 8c1 2 2 3 4 4",
    "m14 21 3.5-9 3.5 9",
    "M15.2 18h4.6"
  ];
  for (const data of paths) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", data);
    icon.append(path);
  }
  return icon;
}

export function createLanguageSelector() {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "language-switcher";
  const shortcut = document.createElement("span");
  shortcut.className = "language-switcher__shortcut";
  shortcut.setAttribute("data-language-switch-label", "");

  button.append(createLanguageIcon(), shortcut);
  bindLanguageSwitch(button);
  button.addEventListener("click", () => {
    setLanguage(getCurrentLanguage() === "ar" ? "en" : "ar");
  });
  return button;
}
