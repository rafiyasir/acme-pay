import { Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { DetailCard } from '@/components/detail-card';
import { EmployeeForm } from '@/components/employee-form';
import { EmployeeResults } from '@/components/employee-results';
import { ExportLink } from '@/components/export-link';
import { HeadcountBar } from '@/components/headcount-bar';
import { NotchedPanel } from '@/components/notched-panel';
import { PageTitle } from '@/components/page-title';
import { PeopleFilters } from '@/components/people-filters';
import { SearchBox } from '@/components/search-box';
import { usePanel } from '@/lib/use-panel';
import { usePeopleParams } from '@/lib/use-people-params';

export function PeoplePage() {
  const [params, change] = usePeopleParams();
  const panel = usePanel();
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
            <EmployeeForm
              key={`${panel.form}-${panel.employee}`}
              employeeId={panel.form === 'edit' ? panel.employee : null}
              onClose={panel.closeForm}
              onView={(id) => latestPanel.current.openCard(id)}
            />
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
