// The fixed lists of rules E3 to E5, as the API knows them, with the names shown on screen.
export const COUNTRY_NAMES: Record<string, string> = {
  IN: 'India',
  US: 'United States',
  GB: 'United Kingdom',
  DE: 'Germany',
  CA: 'Canada',
  SG: 'Singapore',
};

export const COUNTRIES = Object.keys(COUNTRY_NAMES);

export const JOB_TITLES = [
  'Engineering Manager',
  'Senior Software Engineer',
  'Software Engineer',
  'QA Engineer',
  'Product Manager',
  'Data Analyst',
  'Sales Executive',
  'HR Business Partner',
];

export const DEPARTMENTS = ['Engineering', 'Product', 'Data', 'Sales', 'People'];

export const POSITION_NAMES: Record<string, string> = {
  above: 'Above median',
  at: 'At median',
  below: 'Below median',
};

export const POSITIONS = Object.keys(POSITION_NAMES);

export const EMPLOYMENT_TYPE_NAMES: Record<string, string> = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  contractor: 'Contractor',
};
