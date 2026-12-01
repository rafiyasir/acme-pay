import { EmployeeResults } from '@/components/employee-results';
import { ExportLink } from '@/components/export-link';
import { HeadcountBar } from '@/components/headcount-bar';
import { NotchedPanel } from '@/components/notched-panel';
import { PageTitle } from '@/components/page-title';
import { PeopleFilters } from '@/components/people-filters';
import { SearchBox } from '@/components/search-box';
import { usePeopleParams } from '@/lib/use-people-params';

export function PeoplePage() {
  const [params, change] = usePeopleParams();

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
          <EmployeeResults />
        </div>
      </NotchedPanel>
    </>
  );
}
