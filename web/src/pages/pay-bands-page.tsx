import { CountryFigures } from '@/components/country-figures';
import { GroupDrillDown } from '@/components/group-drill-down';
import { OutlierList } from '@/components/outlier-list';
import { PageTitle } from '@/components/page-title';
import { PayBandMatrix } from '@/components/pay-band-matrix';
import { Skeleton } from '@/components/ui/skeleton';
import { largestGroup } from '@/lib/pay-groups';
import { usePayBands, usePayGroup } from '@/lib/use-pay-bands';
import { usePayBandsParams } from '@/lib/use-pay-bands-params';
import { useReferenceData } from '@/lib/use-reference-data';

export function PayBandsPage() {
  const bands = usePayBands();
  const reference = useReferenceData();
  const params = usePayBandsParams();

  // The URL names a tile, or the largest group is opened so the cards are never empty.
  const fallback = bands.data && reference.data ? largestGroup(bands.data, reference.data) : null;
  const selected =
    params.country && params.jobTitle
      ? { country: params.country, jobTitle: params.jobTitle }
      : fallback
        ? { country: fallback.country, jobTitle: fallback.jobTitle }
        : null;

  const group = usePayGroup(selected);

  return (
    <>
      <div className="flex max-w-[720px] flex-col gap-3">
        <PageTitle>Pay bands</PageTitle>
        <p className="leading-normal text-ink-soft">
          Gross annual salary for every role in every country, in local currency. Each column has
          its own scale, so compare roles within a country. Pick a tile to see who is behind it.
        </p>
      </div>
      {bands.data && <CountryFigures countries={bands.data.countries} />}
      <div className="flex flex-col gap-4 rounded-panel bg-card p-3 sm:p-4">
        <section aria-label="Pay band matrix">
          {bands.data && reference.data ? (
            <>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-2 pt-2 pb-4">
                <span className="text-[18px]">
                  {reference.data.jobTitles.length} roles × {reference.data.countries.length}{' '}
                  countries
                </span>
              </div>
              <PayBandMatrix
                bands={bands.data}
                reference={reference.data}
                selected={selected}
                onSelect={(tile) => params.select(tile.country, tile.jobTitle)}
              />
            </>
          ) : (
            <Skeleton className="h-96 w-full" />
          )}
        </section>
        {selected && (
          <div className="flex flex-wrap items-stretch gap-4">
            <div className="flex min-w-0 flex-[3_1_560px]">
              <GroupDrillDown group={selected} query={group} />
            </div>
            <div className="flex min-w-0 flex-[2_1_340px]">
              <OutlierList group={selected} query={group} />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
