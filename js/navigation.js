export const navigationGroups = [
  {
    titleKey: "navigation.resources",
    items: [
      { id: "books", labelKey: "navigation.books", resourceType: "book", quickAccess: true },
      { id: "slides", labelKey: "navigation.slides", resourceType: "lecture-slide", quickAccess: true },
      { id: "summaries", labelKey: "navigation.summaries", resourceType: "summary", quickAccess: true },
      { id: "quizzes", labelKey: "navigation.quizzes", resourceType: "quiz" },
      { id: "assignments", labelKey: "navigation.assignments", resourceType: "assignment" },
      { id: "exams", labelKey: "navigation.exams", resourceType: "exam", quickAccess: true }
    ]
  },
  {
    titleKey: "navigation.studentTools",
    items: [
      { id: "self-test", labelKey: "navigation.selfTest" },
      { id: "statistics", labelKey: "navigation.statistics" }
    ]
  }
];

export function getNavigationItem(id) {
  for (const group of navigationGroups) {
    const item = group.items.find((entry) => entry.id === id);
    if (item) {
      return item;
    }
  }

  return null;
}

export function getQuickAccessItems() {
  return navigationGroups.flatMap((group) =>
    group.items.filter((item) => item.quickAccess)
  );
}
