import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { fetchEmployees } from '@/api/employees';
import { EmployeeTable } from '@/components/employee-table';
import { PageTitle } from '@/components/page-title';
import { Pager } from '@/components/pager';
import { TableSkeleton } from '@/components/table-skeleton';
import { readPeopleParams } from '@/lib/people-params';

export function PeoplePage() {
  const [query] = useSearchParams();
  const params = readPeopleParams(query);

  const list = useQuery({
    queryKey: ['employees', params],
    queryFn: () => fetchEmployees(params),
  });

  return (
    <>
      <PageTitle>People</PageTitle>
      <div className="rounded-[26px] bg-surface px-[18px] pt-2.5 pb-3.5">
        {list.isPending && <TableSkeleton />}
        {list.isSuccess && (
          <>
            <EmployeeTable employees={list.data.items} />
            <Pager
              page={list.data.page}
              pageSize={list.data.pageSize}
              total={list.data.total}
            />
          </>
        )}
      </div>
    </>
  );
}
