import { vi } from 'vitest';

export function listedEmployee(changes: Record<string, unknown> = {}) {
  return {
    id: '0b0c8f4e-0000-4000-8000-000000000001',
    code: 'EMP-00001',
    fullName: 'Asha Rao',
    email: 'asha.rao@acme.example',
    jobTitle: 'Software Engineer',
    department: 'Engineering',
    country: 'IN',
    employmentType: 'full-time',
    hireDate: '2024-03-14',
    salary: { amount: 1_840_000, currency: 'INR' },
    netSalary: { amount: 1_656_000, currency: 'INR' },
    groupMedian: { amount: 1_700_000, currency: 'INR' },
    vsMedianPercent: 8.2,
    payPosition: 'above',
    ...changes,
  };
}

// What GET /api/employees/:id adds to the list row (spec 06).
export function employeeDetail(changes: Record<string, unknown> = {}) {
  return {
    ...listedEmployee(),
    netMonthlySalary: { amount: 138_000, currency: 'INR' },
    deduction: { name: 'TDS', percent: 10, amount: { amount: 184_000, currency: 'INR' } },
    groupHeadcount: 1240,
    groupMin: { amount: 935_000, currency: 'INR' },
    groupMax: { amount: 3_060_000, currency: 'INR' },
    ...changes,
  };
}

export const referenceData = {
  countries: [
    { code: 'IN', currency: 'INR' },
    { code: 'US', currency: 'USD' },
    { code: 'GB', currency: 'GBP' },
    { code: 'DE', currency: 'EUR' },
    { code: 'CA', currency: 'CAD' },
    { code: 'SG', currency: 'SGD' },
  ],
  jobTitles: [
    { name: 'Engineering Manager', department: 'Engineering' },
    { name: 'Senior Software Engineer', department: 'Engineering' },
    { name: 'Software Engineer', department: 'Engineering' },
    { name: 'QA Engineer', department: 'Engineering' },
    { name: 'Product Manager', department: 'Product' },
    { name: 'Data Analyst', department: 'Data' },
    { name: 'Sales Executive', department: 'Sales' },
    { name: 'HR Business Partner', department: 'People' },
  ],
  departments: ['Engineering', 'Product', 'Data', 'Sales', 'People'],
  employmentTypes: ['full-time', 'part-time', 'contractor'],
};

export function tenEmployees() {
  return Array.from({ length: 10 }, (_, index) =>
    listedEmployee({ id: `id-${index}`, fullName: `Employee ${index}` }),
  );
}

export function employeePage(changes: Record<string, unknown> = {}) {
  return { items: [listedEmployee()], page: 1, pageSize: 10, total: 1, ...changes };
}

export const filterOptions = {
  countries: [
    { value: 'IN', count: 4120 },
    { value: 'US', count: 2310 },
    { value: 'GB', count: 1180 },
    { value: 'DE', count: 960 },
    { value: 'CA', count: 820 },
    { value: 'SG', count: 610 },
  ],
  jobTitles: [
    { value: 'Software Engineer', count: 3000 },
    { value: 'QA Engineer', count: 1500 },
  ],
  departments: [
    { value: 'Engineering', count: 6000 },
    { value: 'Sales', count: 2000 },
  ],
};

// The request body of a POST or PATCH, already parsed.
type Answer = (query: URLSearchParams, body?: unknown) => Response | Promise<Response>;

// Stands in for the API. Every GET is recorded as its path and query, the others in `writes`.
export function fakeApi() {
  const requests: string[] = [];
  const answers: Record<string, Answer> = {
    '/api/employees': () => Response.json(employeePage()),
    '/api/employees/filter-options': () => Response.json(filterOptions),
    '/api/reference-data': () => Response.json(referenceData),
    // Any employee id, until a test answers that id itself.
    'GET /api/employees/:id': () => Response.json(employeeDetail()),
  };
  // Requests with a body, oldest first, as "METHOD path" and the parsed body.
  const writes: { request: string; body: unknown }[] = [];

  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    const method = init?.method ?? 'GET';
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    if (method === 'GET') {
      requests.push(url.pathname + url.search);
    } else {
      writes.push({ request: `${method} ${url.pathname}`, body });
    }
    const isOneEmployee = /^\/api\/employees\/[^/]+$/.test(url.pathname);
    const key = method === 'GET' ? url.pathname : `${method} ${url.pathname}`;
    const answer =
      answers[key] ?? (isOneEmployee ? answers[`${method} /api/employees/:id`] : undefined);
    return answer ? answer(url.searchParams, body) : new Response('Not found', { status: 404 });
  });

  return {
    // The requests made to one path, oldest first.
    requestsTo: (path: string) => requests.filter((request) => request.split('?')[0] === path),
    answer(path: string, answer: Answer) {
      answers[path] = answer;
    },
    // The writes made so far (POST, PATCH, DELETE), oldest first.
    writes: () => writes,
    list(changes: Record<string, unknown>) {
      answers['/api/employees'] = () => Response.json(employeePage(changes));
    },
  };
}
