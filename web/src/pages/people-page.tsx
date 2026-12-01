import { useQuery } from '@tanstack/react-query';
import { Navigate } from 'react-router';
import { fetchEmployees } from '@/api/employees';
import { EmployeeList } from '@/components/employee-list';
import { EmployeeTable } from '@/components/employee-table';
import { EmptyResults } from '@/components/empty-results';
import { ExportLink } from '@/components/export-link';
import { ErrorBanner } from '@/components/error-banner';
import { HeadcountBar } from '@/components/headcount-bar';
import { NotchedPanel } from '@/components/notched-panel';
import { PageTitle } from '@/components/page-title';
import { Pager } from '@/components/pager';
import { PeopleFilters } from '@/components/people-filters';
import { SearchBox } from '@/components/search-box';
import { TableSkeleton } from '@/components/table-skeleton';
import { NO_FILTERS, writePeopleParams } from '@/lib/people-params';
import { NO_AUTO_RETRY } from '@/lib/query-options';
import { useIsMobile } from '@/lib/use-is-mobile';
import { usePeopleParams } from '@/lib/use-people-params';

export function PeoplePage() {
  const [params, change] = usePeopleParams();
  const isMobile = useIsMobile();

  const list = useQuery({
    queryKey: ['employees', params],
    queryFn: () => fetchEmployees(params),
    ...NO_AUTO_RETRY,
  });

  // A page past the end has no employees, for example after some were deleted.
  if (list.data && list.data.items.length === 0 && params.page > 1) {
    const lastPage = Math.max(1, Math.ceil(list.data.total / list.data.pageSize));
    const query = writePeopleParams({ ...params, page: lastPage });
    return <Navigate to={{ search: query.toString() }} replace />;
  }

  return (
    <>
      <PageTitle>People</PageTitle>
      <HeadcountBar />
      <NotchedPanel
        label="Employees"
        actions={<ExportLink />}
        tab={
          <>
            <PeopleFilters />
            <SearchBox
              value={params.search}
              onSearch={(search) => change({ search }, { replace: true })}
            />
          </>
        }
      >
        <div className="rounded-[26px] bg-surface px-[18px] pt-2.5 pb-3.5">
          {list.isPending && <TableSkeleton />}
          {list.isError && (
            <div className="py-2">
              <ErrorBanner
                title="Could not load employees"
                message="The server did not respond. Your filters are kept."
                onRetry={() => list.refetch()}
              />
            </div>
          )}
          {list.data?.total === 0 && (
            <EmptyResults params={params} onClear={() => change(NO_FILTERS)} />
          )}
          {list.data && list.data.total > 0 && (
            <>
              {isMobile ? (
                <EmployeeList employees={list.data.items} />
              ) : (
                <EmployeeTable
                  employees={list.data.items}
                  sort={params.sort}
                  order={params.order}
                  onSort={(sort, order) => change({ sort, order })}
                />
              )}
              <Pager
                page={list.data.page}
                pageSize={list.data.pageSize}
                total={list.data.total}
                onPageChange={(page) => change({ page })}
              />
            </>
          )}
        </div>
      </NotchedPanel>
    </>
  );
}
