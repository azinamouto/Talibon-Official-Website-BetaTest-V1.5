// Fictional values for automated development tests only. Never imported by production code.
export const publishedBudgetFixture = {
  status: 'published', year: 2026, totalBudgetMillions: 350, disasterFundPercent: 5,
  allocation: [
    { label: 'General public services', percent: 28 },
    { label: 'Social services', percent: 34 },
    { label: 'Economic services', percent: 18 },
    { label: 'Disaster risk reduction', percent: 5 },
    { label: 'Other services', percent: 15 },
  ],
  budgetByYear: [
    { year: 2022, millions: 240 }, { year: 2023, millions: 280 },
    { year: 2024, millions: 320 }, { year: 2025, millions: 345 }, { year: 2026, millions: 350 },
  ],
  documents: [
    { title: 'Approved annual budget', href: '/api/media/fixture-budget/download' },
    { title: 'Appropriation ordinance', href: '/api/media/fixture-ordinance/download' },
    { title: 'Budget allocation summary', href: '/api/media/fixture-summary/download' },
  ],
};
