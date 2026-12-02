import type { UseQueryResult } from '@tanstack/react-query';
import type { PayBands, PayGroupDetail } from '@/api/pay-bands';
import type { ReferenceData } from '@/api/reference-data';
import { COUNTRY_NAMES } from '@/lib/options';
import { columnTop, findGroup, type GroupKey } from '@/lib/pay-groups';
import { CountrySummary } from './country-summary';
import { CountryTabs } from './country-tabs';
import { GroupDrillDown } from './group-drill-down';
import { OutlierList } from './outlier-list';
import { EmptyRoleRow, RoleRow } from './role-row';
import { Sheet, SheetContent, SheetTitle } from './ui/sheet';

interface PayBandsPhoneProps {
  bands: PayBands;
  reference: ReferenceData;
  // The country tab, and the group whose sheet is open, if any.
  country: string;
  open: GroupKey | null;
  group: UseQueryResult<PayGroupDetail>;
  onTab: (country: string) => void;
  onOpen: (group: GroupKey) => void;
  onClose: () => void;
}

// Below 640px the matrix gives way to a tab per country and a row per role.
export function PayBandsPhone(props: PayBandsPhoneProps) {
  const { bands, reference, country, open, group, onTab, onOpen, onClose } = props;
  const figures = bands.countries.find((found) => found.country === country);
  const top = columnTop(bands, country);

  return (
    <>
      <CountryTabs countries={reference.countries} selected={country} onSelect={onTab} />
      <div id="country-panel" role="tabpanel" aria-labelledby={`country-tab-${country}`}>
        {figures ? (
          <CountrySummary country={figures} />
        ) : (
          <p className="mb-2.5 rounded-card bg-surface p-4">
            No one in {COUNTRY_NAMES[country]} yet
          </p>
        )}
        <ul className="m-0 flex list-none flex-col gap-0.5 rounded-card bg-surface p-2">
          {reference.jobTitles.map(({ name }) => {
            const found = findGroup(bands, country, name);
            return (
              <li key={name}>
                {found ? (
                  <RoleRow
                    group={found}
                    top={top}
                    onOpen={() => onOpen({ country, jobTitle: name })}
                  />
                ) : (
                  <EmptyRoleRow jobTitle={name} />
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <Sheet open={open !== null} onOpenChange={(isOpen) => !isOpen && onClose()}>
        <SheetContent>
          {open && (
            <>
              <SheetTitle className="sr-only">
                {`${open.jobTitle} · ${COUNTRY_NAMES[open.country]}`}
              </SheetTitle>
              <GroupDrillDown group={open} query={group} />
              <OutlierList group={open} query={group} />
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 self-stretch rounded-full bg-white/10 px-5 text-on-dark"
              >
                Close
              </button>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
