// The department is derived from the title and never entered separately (E4, ADR-007).
export const TITLE_DEPARTMENT = {
  'Engineering Manager': 'Engineering',
  'Senior Software Engineer': 'Engineering',
  'Software Engineer': 'Engineering',
  'QA Engineer': 'Engineering',
  'Product Manager': 'Product',
  'Data Analyst': 'Data',
  'Sales Executive': 'Sales',
  'HR Business Partner': 'People',
} as const;

export type JobTitle = keyof typeof TITLE_DEPARTMENT;
export const JOB_TITLES = Object.keys(TITLE_DEPARTMENT) as JobTitle[];
export type Department = (typeof TITLE_DEPARTMENT)[JobTitle];
export const DEPARTMENTS: Department[] = [...new Set(Object.values(TITLE_DEPARTMENT))];

export const EMPLOYMENT_TYPES = ['full-time', 'part-time', 'contractor'] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
