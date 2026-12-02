import { Link } from 'react-router';
import { CountryFigures } from '@/components/country-figures';
import { ErrorBanner } from '@/components/error-banner';
import { GroupDrillDown } from '@/components/group-drill-down';
import { OutlierList } from '@/components/outlier-list';
import { PageTitle } from '@/components/page-title';
import { PayBandMatrix } from '@/components/pay-band-matrix';
import { PayBandsPhone } from '@/components/pay-bands-phone';
import { Skeleton } from '@/components/ui/skeleton';
import { largestGroup } from '@/lib/pay-groups';
import { usePayBands, usePayGroup } from '@/lib/use-pay-bands';
import { usePayBandsParams } from '@/lib/use-pay-bands-params';
import { useIsMobile } from '@/lib/use-is-mobile';
import { useReferenceData } from '@/lib/use-reference-data';

export function PayBandsPage() {
  const bands = usePayBands();
  const reference = useReferenceData();
  const params = usePayBandsParams();
  const isMobile = useIsMobile();

  // The URL names a tile. On a wide screen the largest group is opened when it does not, so the
  // cards are never empty. A phone opens a sheet only when asked.
  const named =
    params.country && params.jobTitle
      ? { country: params.country, jobTitle: params.jobTitle }
      : null;
  const fallback =
    !isMobile && bands.data && reference.data ? largestGroup(bands.data, reference.data) : null;
  const selected =
    named ?? (fallback ? { country: fallback.country, jobTitle: fallback.jobTitle } : null);

  const group = usePayGroup(selected);

  const title = (
    <div className="flex max-w-[720px] flex-col gap-3">
      <PageTitle>Pay bands</PageTitle>
      <p className="max-w-[64ch] text-[16.5px] leading-relaxed text-ink-soft">
        Gross annual salary for every role in every country, in local currency. Each country has its
        own scale, so compare roles within a country, never across. Choose a role to see its range
        and who is paid unusually high or low.
      </p>
    </div>
  );

  if (bands.isError || reference.isError) {
    return (
      <>
        {title}
        <ErrorBanner
          title="Could not load pay bands"
          message="The server did not respond."
          onRetry={() => {
            // Only what failed, so a list that arrived is not asked for again.
            if (bands.isError) void bands.refetch();
            if (reference.isError) void reference.refetch();
          }}
        />
      </>
    );
  }

  if (!bands.data || !reference.data) {
    return (
      <>
        {title}
        <Skeleton data-testid="matrix-skeleton" className="h-96 w-full rounded-panel" />
      </>
    );
  }

  if (bands.data.groups.length === 0) {
    return (
      <>
        {title}
        <div className="flex flex-col items-start gap-3 rounded-panel bg-card p-6">
          <p className="text-[19px] font-light">No employees yet</p>
          <Link to="/people" className="rounded-full bg-ink px-5 py-3 text-surface">
            Go to People
          </Link>
        </div>
      </>
    );
  }

  if (isMobile) {
    const country = params.country ?? bands.data.countries[0]?.country ?? 'IN';
    return (
      <>
        {title}
        <PayBandsPhone
          bands={bands.data}
          reference={reference.data}
          country={country}
          open={named}
          group={group}
          onTab={(code) => params.select(code, null)}
          // Pushed, so Back closes the sheet.
          onOpen={(tile) => params.select(tile.country, tile.jobTitle, { replace: false })}
          onClose={() => params.select(country, null)}
        />
      </>
    );
  }

  return (
    <>
      {title}
      <CountryFigures countries={bands.data.countries} />
      <div className="flex flex-col gap-4 rounded-panel bg-card p-3 sm:p-4">
        <section aria-label="Pay band matrix">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-2 pt-2 pb-4">
            <span className="text-[18px]">
              {reference.data.jobTitles.length} roles × {reference.data.countries.length} countries
            </span>
            <span className="flex items-center gap-2.5 text-[13.5px] text-ink-soft">
              <span
                aria-hidden="true"
                className="relative inline-block h-2.5 w-20 rounded-full bg-skeleton"
              >
                <span className="absolute left-[30%] h-2.5 w-[38%] rounded-full bg-lime" />
                <span className="absolute -top-[3px] left-[46%] h-4 w-0.5 bg-ink" />
              </span>
              Middle 50% of pay · line is median
            </span>
            <span className="flex items-center gap-1.5 text-[13.5px] text-ink-soft">
              <span
                aria-hidden="true"
                className="rounded-full bg-amber-soft px-2 py-0.5 text-[12px] font-medium text-amber-ink"
              >
                3
              </span>
              outliers in tile
            </span>
          </div>
          <PayBandMatrix
            bands={bands.data}
            reference={reference.data}
            selected={selected}
            onSelect={(tile) => params.select(tile.country, tile.jobTitle)}
          />
        </section>
        {selected && (
          <div className="flex flex-wrap items-stretch gap-4">
            <div className="flex min-w-0 flex-[3_1_560px] *:flex-1">
              <GroupDrillDown group={selected} query={group} />
            </div>
            <div className="flex min-w-0 flex-[2_1_340px] *:flex-1">
              <OutlierList group={selected} query={group} />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
