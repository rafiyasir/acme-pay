import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { fetchEmployees } from '@/api/employees';
import { PageTitle } from '@/components/page-title';
import { readPeopleParams } from '@/lib/people-params';

export function PeoplePage() {
  const [query] = useSearchParams();
  const params = readPeopleParams(query);

  useQuery({
    queryKey: ['employees', params],
    queryFn: () => fetchEmployees(params),
  });

  return <PageTitle>People</PageTitle>;
}
