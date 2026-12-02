import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Navigate } from 'react-router';
import { NO_FILTERS, writePeopleParams } from '@/lib/people-params';
import { employeesQuery } from '@/lib/queries';
import { useSlowLoading } from '@/lib/use-slow-loading';
import { useIsMobile } from '@/lib/use-is-mobile';
import { usePanel } from '@/lib/use-panel';
import { usePeopleParams } from '@/lib/use-people-params';
import { EmployeeList } from './employee-list';
import { EmployeeTable } from './employee-table';
import { EmptyResults } from './empty-results';
import { ErrorBanner } from './error-banner';
import { Pager } from './pager';
import { SlowLoadingNote } from './slow-loading-note';

// The employees of the current view: loading, failed, nobody, or a page of them.
export function EmployeeResults() {
  const [params, change] = usePeopleParams();
  const panel = usePanel();
  const isMobile = useIsMobile();

  const queryClient = useQueryClient();

  const list = useQuery({
    ...employeesQuery(params),
    // Kept only for the pager, so that it stays on screen while another view loads.
    placeholderData: keepPreviousData,
  });
  const isSlow = useSlowLoading(list.isPending || list.isPlaceholderData);

  // The last answer. While loading it belongs to the view before, or there is none yet.
  const answer = list.data;

  // Once this page is up, the next one is asked for, so Next shows it at once.
  const hasNextPage =
    !!answer && !list.isPlaceholderData && params.page * answer.pageSize < answer.total;
  useEffect(() => {
    if (hasNextPage) {
      void queryClient.prefetchQuery(employeesQuery({ ...params, page: params.page + 1 }));
    }
  }, [hasNextPage, params, queryClient]);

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

  const isLoading = list.isPending || list.isPlaceholderData;
  if (answer && !isLoading) {
    // A page past the end has no employees, for example after some were deleted.
    if (answer.items.length === 0 && params.page > 1) {
      const lastPage = Math.max(1, Math.ceil(answer.total / answer.pageSize));
      const query = writePeopleParams({ ...params, page: lastPage });
      return <Navigate to={{ search: query.toString() }} replace />;
    }
    if (answer.total === 0) {
      return <EmptyResults params={params} onClear={() => change(NO_FILTERS)} />;
    }
  }

  const employees = isLoading ? undefined : answer?.items;

  // The headers and the pager stay while loading, so the keyboard focus stays on them.
  return (
    <>
      {isLoading && <div role="status" aria-label="Loading employees" />}
      {isLoading && isSlow && <SlowLoadingNote />}
      {isMobile ? (
        <EmployeeList employees={employees} onOpen={panel.openCard} />
      ) : (
        <EmployeeTable
          employees={employees}
          selectedId={panel.employee}
          onOpen={panel.openCard}
          sort={params.sort}
          order={params.order}
          onSort={(sort, order) => change({ sort, order })}
        />
      )}
      {answer && answer.total > 0 && (
        <Pager
          page={params.page}
          pageSize={answer.pageSize}
          total={answer.total}
          isLoading={isLoading}
          onPageChange={(page) => change({ page })}
        />
      )}
    </>
  );
}
