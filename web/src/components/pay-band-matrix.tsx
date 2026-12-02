import type { PayBands } from '@/api/pay-bands';
import type { ReferenceData } from '@/api/reference-data';
import { COUNTRY_NAMES } from '@/lib/options';
import { findGroup, type GroupKey } from '@/lib/pay-groups';
import { BandTile, EmptyTile } from './band-tile';

const COLUMNS = 'minmax(190px,1.2fr) repeat(6, minmax(0,1fr))';

// A little room above the highest value of a column, so its tile does not end at the edge.
const HEADROOM = 1.06;

interface PayBandMatrixProps {
  bands: PayBands;
  reference: ReferenceData;
  selected: GroupKey | null;
  onSelect: (group: GroupKey) => void;
}

// Every role in every country. Each country column has its own scale, because currencies differ.
export function PayBandMatrix({ bands, reference, selected, onSelect }: PayBandMatrixProps) {
  const tops = new Map(
    reference.countries.map(({ code }) => {
      const highest = bands.groups
        .filter((group) => group.country === code)
        .map((group) => (group.whiskerHigh ?? group.median).amount);
      return [code, Math.max(...highest, 1) * HEADROOM];
    }),
  );

  return (
    <div className="overflow-x-auto rounded-[26px] bg-surface p-3.5">
      <div className="flex min-w-[1080px] flex-col gap-1.5">
        <div
          className="grid gap-1.5 border-b-[1.5px] border-dotted border-line pb-2"
          style={{ gridTemplateColumns: COLUMNS }}
        >
          <div className="px-2.5 py-2 text-muted">Role</div>
          {reference.countries.map(({ code, currency }) => (
            <div key={code} className="flex items-baseline justify-between gap-1.5 px-2.5 py-2">
              <span>{COUNTRY_NAMES[code]}</span>
              <span className="text-[12.5px] text-muted">{currency}</span>
            </div>
          ))}
        </div>
        {reference.jobTitles.map(({ name, department }) => (
          <div key={name} className="grid gap-1.5" style={{ gridTemplateColumns: COLUMNS }}>
            <div className="flex flex-col justify-center gap-0.5 p-2.5">
              <span className="font-medium">{name}</span>
              <span className="text-[12.5px] text-muted">{department}</span>
            </div>
            {reference.countries.map(({ code }) => {
              const group = findGroup(bands, code, name);
              if (!group) {
                return <EmptyTile key={code} />;
              }
              return (
                <BandTile
                  key={code}
                  group={group}
                  top={tops.get(code)!}
                  selected={selected?.country === code && selected.jobTitle === name}
                  onSelect={() => onSelect({ country: code, jobTitle: name })}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
