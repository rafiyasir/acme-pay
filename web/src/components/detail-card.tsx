import { useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { isGone } from '@/api/client';
import type { EmployeeDetail } from '@/api/employees';
import { formatAmount, formatDeduction, formatDelta, positionWord } from '@/lib/format';
import { COUNTRY_NAMES } from '@/lib/options';
import { useEmployee } from '@/lib/use-employee';
import { useIsMobile } from '@/lib/use-is-mobile';
import { cn } from '@/lib/utils';
import { Avatar } from './avatar';
import { BandBar } from './band-bar';
import { CornerNotchCard } from './corner-notch-card';
import { DeleteEmployeeButton } from './delete-employee-button';
import { ErrorBanner } from './error-banner';
import { NoLongerExists } from './no-longer-exists';
import { Sheet, SheetContent, SheetTitle } from './ui/sheet';
import { Skeleton } from './ui/skeleton';

// The lowest and highest salary of a smaller group say little, so no range is drawn (P6).
const MIN_PEOPLE_FOR_RANGE = 5;

interface DetailCardProps {
  id: string;
  onClose: () => void;
  onEdit: () => void;
}

// The employee beside the table, or in a bottom sheet on a narrow screen.
export function DetailCard({ id, onClose, onEdit }: DetailCardProps) {
  const isMobile = useIsMobile();
  const employee = useEmployee(id);
  const body = <DetailBody employee={employee} onClose={onClose} onEdit={onEdit} />;

  if (!isMobile) {
    return (
      <CornerNotchCard
        label="Employee details"
        action={
          employee.data && (
            <button
              type="button"
              aria-label="Open edit form"
              onClick={onEdit}
              className="flex size-12 items-center justify-center rounded-full bg-lime text-ink"
            >
              <Pencil aria-hidden="true" size={20} />
            </button>
          )
        }
      >
        {body}
      </CornerNotchCard>
    );
  }
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent>
        <SheetTitle className="sr-only">{employee.data?.fullName ?? 'Employee details'}</SheetTitle>
        {body}
      </SheetContent>
    </Sheet>
  );
}

interface DetailBodyProps {
  employee: UseQueryResult<EmployeeDetail>;
  onClose: () => void;
  onEdit: () => void;
}

function DetailBody({ employee, onClose, onEdit }: DetailBodyProps) {
  const queryClient = useQueryClient();
  const [wasDeletedElsewhere, setWasDeletedElsewhere] = useState(false);

  if (employee.isPending) {
    return <DetailSkeleton />;
  }

  if (wasDeletedElsewhere || isGone(employee.error)) {
    return (
      <NoLongerExists
        onBack={() => {
          queryClient.invalidateQueries({ queryKey: ['employees'] });
          queryClient.invalidateQueries({ queryKey: ['filter-options'] });
          onClose();
        }}
      />
    );
  }

  if (employee.isError) {
    return (
      <ErrorBanner
        title="Could not load this employee"
        message="The server did not respond."
        onRetry={() => employee.refetch()}
      />
    );
  }

  return (
    <EmployeeFacts
      employee={employee.data}
      onClose={onClose}
      onEdit={onEdit}
      onAlreadyGone={() => setWasDeletedElsewhere(true)}
    />
  );
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading employee" className="flex flex-col gap-5">
      <div className="flex items-center gap-3.5">
        <Skeleton className="size-[52px] bg-white/10" />
        <Skeleton className="h-4 flex-1 bg-white/10" />
      </div>
      <Skeleton className="h-14 w-32 bg-white/10" />
      <Skeleton className="h-28 rounded-[20px] bg-white/10" />
    </div>
  );
}

interface FactsProps {
  employee: EmployeeDetail;
  onClose: () => void;
  onEdit: () => void;
  onAlreadyGone: () => void;
}

function EmployeeFacts({ employee, onClose, onEdit, onAlreadyGone }: FactsProps) {
  const deduction = formatDeduction(employee.deduction);
  const isAtMedian = employee.payPosition === 'at';
  const isBigGroup = employee.groupHeadcount >= MIN_PEOPLE_FOR_RANGE;
  // When everyone earns the same there is no range to draw.
  const hasRange = isBigGroup && employee.groupMax.amount > employee.groupMin.amount;

  return (
    <>
      <div className="flex items-center gap-3.5 pr-12">
        <Avatar name={employee.fullName} code={employee.code} className="size-[52px] text-[17px]" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-xl font-normal">{employee.fullName}</h2>
          <p className="text-[13.5px] text-on-dark-muted">
            {`${employee.jobTitle} · ${COUNTRY_NAMES[employee.country]}`}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <p className="flex items-baseline gap-2.5">
          <span
            className={cn(
              'text-[56px] leading-none font-light tracking-tight',
              employee.payPosition === 'above' && 'text-lime',
              employee.payPosition === 'below' && 'text-sky',
            )}
          >
            {formatDelta(employee.payPosition, employee.vsMedianPercent)}
          </span>
          {!isAtMedian && (
            <span className="text-on-dark-muted">{positionWord(employee.payPosition)}</span>
          )}
        </p>
        <p className="text-[13.5px] text-on-dark-muted">
          {`Among ${employee.groupHeadcount.toLocaleString('en-US')} people in the same role and country`}
        </p>
        {hasRange ? (
          <>
            <BandBar
              salary={employee.salary}
              median={employee.groupMedian}
              min={employee.groupMin}
              max={employee.groupMax}
            />
            <div className="flex justify-between gap-2 text-[12.5px] text-on-dark-muted">
              <span>{formatAmount(employee.groupMin)}</span>
              <span>{`median ${formatAmount(employee.groupMedian)}`}</span>
              <span>{formatAmount(employee.groupMax)}</span>
            </div>
          </>
        ) : (
          <>
            <p className="text-[13.5px] text-on-dark-muted">
              {isBigGroup ? 'Everyone in this group earns the same' : 'Too few people for a range'}
            </p>
            <p className="text-[12.5px] text-on-dark-muted">
              {`median ${formatAmount(employee.groupMedian)}`}
            </p>
          </>
        )}
      </div>

      <dl className="flex flex-col gap-2.5 rounded-[20px] bg-white/6 px-[18px] py-4">
        <Line label="Gross annual" value={formatAmount(employee.salary)} />
        <Line label={deduction.label} value={deduction.amount} muted />
        <div className="flex justify-between gap-3 border-t border-white/12 pt-2.5">
          <dt>Net annual</dt>
          <dd className="text-[21px] text-lime">{formatAmount(employee.netSalary)}</dd>
        </div>
        <Line label="Net monthly" value={formatAmount(employee.netMonthlySalary)} muted small />
      </dl>

      <div className="flex gap-2.5">
        <button
          type="button"
          data-edit-employee
          onClick={onEdit}
          className="min-h-[50px] flex-1 rounded-full bg-lime font-medium text-ink"
        >
          Edit
        </button>
        <DeleteEmployeeButton
          employee={employee}
          onDeleted={onClose}
          onAlreadyGone={onAlreadyGone}
        />
        <button
          type="button"
          onClick={onClose}
          className="min-h-[50px] rounded-full border border-white/22 px-[18px]"
        >
          Close
        </button>
      </div>
    </>
  );
}

function Line({
  label,
  value,
  muted,
  small,
}: {
  label: string;
  value: string | null;
  muted?: boolean;
  small?: boolean;
}) {
  return (
    <div className={cn('flex justify-between gap-3', small && 'text-[13.5px]')}>
      <dt className="text-on-dark-muted">{label}</dt>
      {value && <dd className={cn(muted && 'text-on-dark-muted')}>{value}</dd>}
    </div>
  );
}
