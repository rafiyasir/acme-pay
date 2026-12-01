import { useQuery } from '@tanstack/react-query';
import { Navigate } from 'react-router';
import { fetchEmployees } from '@/api/employees';
import { NO_FILTERS, writePeopleParams } from '@/lib/people-params';
import { NO_AUTO_RETRY } from '@/lib/query-options';
import { useIsMobile } from '@/lib/use-is-mobile';
import { usePeopleParams } from '@/lib/use-people-params';
import { EmployeeList } from './employee-list';
import { EmployeeTable } from './employee-table';
import { EmptyResults } from './empty-results';
import { ErrorBanner } from './error-banner';
import { Pager } from './pager';
import { TableSkeleton } from './table-skeleton';

// The employees of the current view: loading, failed, nobody, or a page of them.
export function EmployeeResults() {
  const [params, change] = usePeopleParams();
  const isMobile = useIsMobile();

  const list = useQuery({
    queryKey: ['employees', params],
    queryFn: () => fetchEmployees(params),
    ...NO_AUTO_RETRY,
  });

  if (list.isPending) {
    return <TableSkeleton />;
  }
  if (list.isError) {
    return (
      <div className="py-2">
        <ErrorBanner
          title="Could not load employees"
          message="The server did not respond. Your filters are kept."
          onRetry={() => list.refetch()}
        />
      </div>
    );
  }

  const { items, page, pageSize, total } = list.data;

  // A page past the end has no employees, for example after some were deleted.
  if (items.length === 0 && params.page > 1) {
    const lastPage = Math.max(1, Math.ceil(total / pageSize));
    const query = writePeopleParams({ ...params, page: lastPage });
    return <Navigate to={{ search: query.toString() }} replace />;
  }
  if (total === 0) {
    return <EmptyResults params={params} onClear={() => change(NO_FILTERS)} />;
  }

  return (
    <>
      {isMobile ? (
        <EmployeeList employees={items} />
      ) : (
        <EmployeeTable
          employees={items}
          sort={params.sort}
          order={params.order}
          onSort={(sort, order) => change({ sort, order })}
        />
      )}
      <Pager
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={(next) => change({ page: next })}
      />
    </>
  );
}
