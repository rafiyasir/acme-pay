import { Link } from 'react-router';
import { CountryFigures } from '@/components/country-figures';
import { ErrorBanner } from '@/components/error-banner';
import { GroupDrillDown } from '@/components/group-drill-down';
import { MatrixLegend } from '@/components/matrix-legend';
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
import { SlowLoadingNote } from '@/components/slow-loading-note';
import { usePrefetchPeople } from '@/lib/use-prefetch';
import { useSlowLoading } from '@/lib/use-slow-loading';

export function PayBandsPage() {
  const bands = usePayBands();
  const reference = useReferenceData();
  const params = usePayBandsParams();
  const isMobile = useIsMobile();
  usePrefetchPeople();
  const isSlow = useSlowLoading(bands.isPending || reference.isPending);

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
        {isSlow && <SlowLoadingNote />}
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
    const country = params.country ?? bands.data.countries[0]!.country;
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
          <MatrixLegend
            roles={reference.data.jobTitles.length}
            countries={reference.data.countries.length}
          />
          <PayBandMatrix
            bands={bands.data}
            reference={reference.data}
            selected={selected}
            onSelect={(tile) => params.select(tile.country, tile.jobTitle)}
          />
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
