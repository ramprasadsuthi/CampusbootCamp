type RecommendationInput = {
  scores: Record<string, number | string | null | undefined>;
  weakAreas?: string[];
  targetCompanies?: string[];
};

const SKILLS = [
  { key: 'coding', label: 'Coding & DSA' },
  { key: 'aptitude', label: 'Quantitative aptitude' },
  { key: 'reasoning', label: 'Logical reasoning' },
  { key: 'sql', label: 'SQL & databases' },
  { key: 'csFundamentals', label: 'Computer science fundamentals' },
  { key: 'communication', label: 'Communication' },
  { key: 'techInterview', label: 'Technical interviews' },
  { key: 'hrInterview', label: 'HR interviews' },
] as const;

function actionFor(key: typeof SKILLS[number]['key'], score: number, topic: string) {
  const focusedTopic = topic ? `Start with ${topic}.` : '';
  if (key === 'coding') return score < 35
    ? `${focusedTopic} Rebuild the basics with arrays, strings, loops, and tracing. Solve one easy problem per session and explain each step before moving to medium problems.`
    : score < 65
      ? `${focusedTopic} Solve two targeted problems per session: one easy warm-up and one medium problem. Review failed test cases and write down the pattern you missed.`
      : `${focusedTopic} Practice timed medium problems, then review edge cases and explain the time and space complexity aloud.`;
  if (key === 'aptitude') return score < 35
    ? `${focusedTopic} Refresh arithmetic foundations first: percentages, ratios, averages, and work-rate problems. Work untimed until the method is accurate, then add a short timer.`
    : score < 65
      ? `${focusedTopic} Complete a 15-question timed set, then redo every missed question without looking at the solution.`
      : `${focusedTopic} Use mixed timed sets and review the question types that still take you longest.`;
  if (key === 'reasoning') return `${focusedTopic} Practise one pattern family at a time—series, arrangements, syllogisms, or data interpretation—and write down why each rejected option is wrong.`;
  if (key === 'sql') return `${focusedTopic} Write queries from small sample tables. Focus on joins, grouping, filtering grouped results, and explaining what each clause returns.`;
  if (key === 'csFundamentals') return `${focusedTopic} Review one core concept per session, then answer a short set of recall questions in your own words.`;
  if (key === 'communication') return `${focusedTopic} Record a 60–90 second explanation, listen once, and improve its structure, clarity, and examples.`;
  if (key === 'techInterview') return `${focusedTopic} Rehearse one project explanation and one technical concept. State the problem, your approach, trade-offs, and what you would improve.`;
  return `${focusedTopic} Prepare two concise STAR examples and practise answering common behavioral questions aloud.`;
}

export function buildPersonalizedRecommendation({ scores, weakAreas = [], targetCompanies = [] }: RecommendationInput) {
  const priorities = SKILLS.map((skill) => {
    const raw = scores[skill.key];
    const parsed = raw === null || raw === undefined || raw === '' ? 0 : Number(raw);
    return { ...skill, score: Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 0 };
  }).sort((a, b) => a.score - b.score).slice(0, 3);
  const focusTopics = weakAreas.map((area) => area.trim()).filter(Boolean).slice(0, 3);
  const companies = targetCompanies.map((company) => company.trim()).filter(Boolean).slice(0, 3);

  return [
    '### Your suggested focus',
    'Start with the three lowest indicators in your current profile. These are practice priorities, not predictions of hiring outcomes.',
    '',
    ...priorities.flatMap((skill, index) => [
      `#### ${index + 1}. ${skill.label} — ${Math.round(skill.score)}%`,
      actionFor(skill.key, skill.score, focusTopics[index] || ''),
      '',
    ]),
    ...(focusTopics.length ? [`**Topics flagged in your profile:** ${focusTopics.join(', ')}.`, ''] : []),
    '### A simple weekly routine',
    '- Practise the first priority for 30–45 minutes on four days this week.',
    '- Use one shorter review session for each of the next two priorities.',
    '- At the end of the week, retry a small timed set and compare it with your current scores.',
    ...(companies.length ? ['', `**Practice context:** Use publicly available question formats for ${companies.join(', ')} to choose exercises. This does not indicate eligibility or selection probability.`] : []),
  ].join('\n');
}
