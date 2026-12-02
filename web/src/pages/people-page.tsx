import { DetailCard } from '@/components/detail-card';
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

  return (
    <>
      <PageTitle>People</PageTitle>
      <HeadcountBar />
      {/* The card sits beside the table on a wide screen and under it on a narrow one. */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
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
              <EmployeeResults />
            </div>
          </NotchedPanel>
        </div>
        {panel.employee && (
          <div className="lg:w-[360px] lg:shrink-0">
            <DetailCard key={panel.employee} id={panel.employee} onClose={panel.closeCard} />
          </div>
        )}
      </div>
    </>
  );
}
