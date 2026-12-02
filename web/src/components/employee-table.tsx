import type { ListedEmployee } from '@/api/employees';
import { formatAmount } from '@/lib/format';
import { COUNTRY_NAMES } from '@/lib/options';
import type { SortField, SortOrder } from '@/lib/people-params';
import { cn } from '@/lib/utils';
import { Avatar } from './avatar';
import { DeltaPill } from './delta-pill';
import { SKELETON_ROWS, SkeletonRow } from './skeleton-row';

interface Column {
  label: string;
  // Set only where the API can sort.
  sort?: SortField;
  isNumber?: boolean;
}

const columns: Column[] = [
  { label: 'Name', sort: 'name' },
  { label: 'Job title' },
  { label: 'Department' },
  { label: 'Country' },
  { label: 'Gross salary', sort: 'salary', isNumber: true },
  { label: 'Net salary', isNumber: true },
  { label: 'vs median', sort: 'vsMedian', isNumber: true },
];

const cell = 'border-b border-row-line px-2.5 py-2';

interface Opening {
  selectedId: string | null;
  onOpen: (id: string) => void;
}

interface Sorting {
  sort: SortField;
  order: SortOrder;
  onSort: (sort: SortField, order: SortOrder) => void;
}

export function EmployeeTable({
  employees,
  selectedId,
  onOpen,
  ...sorting
}: { employees?: ListedEmployee[] } & Opening & Sorting) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] border-separate border-spacing-x-0 border-spacing-y-0.5">
        <thead>
          <tr>
            {columns.map((column) => (
              <ColumnHeader key={column.label} column={column} {...sorting} />
            ))}
          </tr>
        </thead>
        <tbody>
          {!employees &&
            SKELETON_ROWS.map((row) => (
              <tr key={row} aria-hidden="true">
                <td colSpan={columns.length}>
                  <SkeletonRow />
                </td>
              </tr>
            ))}
          {employees?.map((employee) => (
            // The click on the name button reaches the row, so a mouse can use the whole row.
            <tr
              key={employee.id}
              onClick={() => onOpen(employee.id)}
              className={cn('cursor-pointer', employee.id === selectedId && 'bg-lime-soft')}
            >
              <td className={cell}>
                <div className="flex min-h-11 items-center gap-3">
                  <Avatar name={employee.fullName} code={employee.code} />
                  <button type="button" data-employee-id={employee.id} className="font-medium">
                    {employee.fullName}
                  </button>
                </div>
              </td>
              <td className={cell}>{employee.jobTitle}</td>
              <td className={cell}>{employee.department}</td>
              <td className={cell}>{COUNTRY_NAMES[employee.country]}</td>
              <td className={`${cell} text-right whitespace-nowrap`}>
                {formatAmount(employee.salary)}
              </td>
              <td className={`${cell} text-right whitespace-nowrap`}>
                {formatAmount(employee.netSalary)}
              </td>
              <td className={`${cell} text-right`}>
                <DeltaPill position={employee.payPosition} percent={employee.vsMedianPercent} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ColumnHeader({ column, sort, order, onSort }: { column: Column } & Sorting) {
  const isSorted = column.sort === sort;
  const nextOrder = isSorted && order === 'asc' ? 'desc' : 'asc';
  const arrow = !isSorted ? '⇅' : order === 'asc' ? '↑' : '↓';

  return (
    <th
      scope="col"
      aria-sort={isSorted ? (order === 'asc' ? 'ascending' : 'descending') : undefined}
      className={`border-b-[1.5px] border-dotted border-line px-2.5 py-2 font-normal whitespace-nowrap ${column.isNumber ? 'text-right' : 'text-left'}`}
    >
      {column.sort ? (
        <button type="button" className="min-h-11" onClick={() => onSort(column.sort!, nextOrder)}>
          <span aria-hidden="true" className="mr-1.5 text-sort-arrow">
            {arrow}
          </span>
          {column.label}
        </button>
      ) : (
        column.label
      )}
    </th>
  );
}
