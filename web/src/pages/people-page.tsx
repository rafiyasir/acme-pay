import { Plus } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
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

  return (
    <>
      <PageTitle>People</PageTitle>
      <HeadcountBar />
      {/* The card sits beside the table on a wide screen and under it on a narrow one. */}
      {/* On a phone the card and the form are sheets, so their wrapper stays empty and hidden. */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <NotchedPanel
            label="Employees"
            actions={
              <>
                <button
                  type="button"
                  data-add-employee
                  aria-label="Add employee"
                  onClick={() => panel.openForm('add')}
                  className="flex size-12 items-center justify-center rounded-full bg-glass"
                >
                  <Plus aria-hidden="true" size={20} />
                </button>
                <ExportLink />
              </>
            }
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
              <EmployeeResults />
            </div>
          </NotchedPanel>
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
