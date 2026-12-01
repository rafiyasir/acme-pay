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

type Answer = (query: URLSearchParams) => Response | Promise<Response>;

// Stands in for the API. Every request is recorded as its path and query.
export function fakeApi() {
  const requests: string[] = [];
  const answers: Record<string, Answer> = {
    '/api/employees': () => Response.json(employeePage()),
    '/api/employees/filter-options': () => Response.json(filterOptions),
  };

  vi.stubGlobal('fetch', async (input: string) => {
    const url = new URL(input);
    requests.push(url.pathname + url.search);
    const answer = answers[url.pathname];
    return answer ? answer(url.searchParams) : new Response('Not found', { status: 404 });
  });

  return {
    // The requests made to one path, oldest first.
    requestsTo: (path: string) => requests.filter((request) => request.split('?')[0] === path),
    answer(path: string, answer: Answer) {
      answers[path] = answer;
    },
    list(changes: Record<string, unknown>) {
      answers['/api/employees'] = () => Response.json(employeePage(changes));
    },
  };
}
