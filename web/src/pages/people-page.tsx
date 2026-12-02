import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { AddEmployeeButton } from '@/components/add-employee-button';
import { CountLine } from '@/components/count-line';
import { DetailCard } from '@/components/detail-card';
import { EmployeeResults } from '@/components/employee-results';
import { ExportLink } from '@/components/export-link';
import { FormSkeleton } from '@/components/form-skeleton';
import { HeadcountBar } from '@/components/headcount-bar';
import { LoadErrorBoundary } from '@/components/load-error-boundary';
import { NotchedPanel } from '@/components/notched-panel';
import { PageTitle } from '@/components/page-title';
import { PeopleFilters } from '@/components/people-filters';
import { SearchBox } from '@/components/search-box';
import { usePanel } from '@/lib/use-panel';
import { useIsMobile } from '@/lib/use-is-mobile';
import { usePeopleParams } from '@/lib/use-people-params';
import { usePrefetchPayBands } from '@/lib/use-prefetch';

// The form, its validation and its fields are only needed once someone adds or edits.
function loadEmployeeForm() {
  return lazy(() =>
    import('@/components/employee-form').then((module) => ({ default: module.EmployeeForm })),
  );
}

export function PeoplePage() {
  const [params, change] = usePeopleParams();
  const panel = usePanel();
  const isMobile = useIsMobile();
  usePrefetchPayBands();
  // A failed load stays failed for the same lazy component, so Try again makes a new one.
  const [formAttempt, setFormAttempt] = useState(0);
  const EmployeeForm = useMemo(loadEmployeeForm, [formAttempt]);
  // A toast outlives the form, so "View" must read the address as it is when pressed.
  const latestPanel = useRef(panel);
  useEffect(() => {
    latestPanel.current = panel;
  });

  const searchBox = (
    <SearchBox value={params.search} onSearch={(search) => change({ search }, { replace: true })} />
  );
  const employees = (
    <div className="rounded-[26px] bg-surface px-[18px] pt-2.5 pb-3.5">
      <EmployeeResults />
    </div>
  );

  return (
    <>
      {isMobile ? (
        <div className="flex flex-col gap-1">
          <PageTitle>People</PageTitle>
          <CountLine />
        </div>
      ) : (
        <>
          <PageTitle>People</PageTitle>
          <HeadcountBar />
        </>
      )}
      {/* The card sits beside the table on a wide screen and under it on a narrow one. */}
      {/* On a phone the card and the form are sheets, so their wrapper stays empty and hidden. */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          {isMobile ? (
            <div className="flex flex-col gap-3">
              {searchBox}
              {/* The row scrolls sideways, and the fade says there is more. */}
              <div data-fade="right" className="relative">
                <div
                  role="group"
                  aria-label="Filters"
                  className="flex gap-2 overflow-x-auto pr-10 [scrollbar-width:none]"
                >
                  <PeopleFilters />
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-linear-to-l from-[#e8f5dd] to-transparent"
                />
              </div>
              {employees}
            </div>
          ) : (
            <NotchedPanel
              label="Employees"
              actions={
                <>
                  <AddEmployeeButton />
                  <ExportLink />
                </>
              }
              tab={
                <>
                  <PeopleFilters />
                  {searchBox}
                </>
              }
            >
              {employees}
            </NotchedPanel>
          )}
        </div>
        {panel.form && (
          <div className="empty:hidden lg:w-[460px] lg:shrink-0">
            <LoadErrorBoundary
              key={formAttempt}
              title="Could not load the form"
              onRetry={() => setFormAttempt(formAttempt + 1)}
            >
              {/* A phone gets a sheet, which has its own loading state once it is there. */}
              <Suspense
                fallback={
                  isMobile ? null : (
                    <div className="rounded-card bg-ink p-6 text-on-dark">
                      <FormSkeleton />
                    </div>
                  )
                }
              >
                <EmployeeForm
                  key={`${panel.form}-${panel.employee}`}
                  employeeId={panel.form === 'edit' ? panel.employee : null}
                  onClose={panel.closeForm}
                  onView={(id) => latestPanel.current.openCard(id)}
                />
              </Suspense>
            </LoadErrorBoundary>
          </div>
        )}
        {!panel.form && panel.employee && (
          <div className="empty:hidden lg:w-[360px] lg:shrink-0">
            <DetailCard
              key={panel.employee}
              id={panel.employee}
              onClose={panel.closeCard}
              onEdit={() => panel.openForm('edit')}
            />
          </div>
        )}
      </div>
    </>
  );
}
