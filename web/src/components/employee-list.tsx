import type { ListedEmployee } from '@/api/employees';
import { Avatar } from './avatar';
import { DeltaPill } from './delta-pill';
import { SKELETON_ROWS, SkeletonRow } from './skeleton-row';

// The People table on a narrow screen. Without employees they are still loading.
export function EmployeeList({ employees }: { employees?: ListedEmployee[] }) {
  if (!employees) {
    return (
      <div aria-hidden="true">
        {SKELETON_ROWS.map((row) => (
          <SkeletonRow key={row} />
        ))}
      </div>
    );
  }

  return (
    <ul aria-label="Employees" className="flex flex-col gap-0.5">
      {employees.map((employee) => (
        <li key={employee.id} className="flex items-center gap-3 py-2.5">
          <Avatar name={employee.fullName} code={employee.code} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-medium">{employee.fullName}</span>
            <span className="text-[12.5px] text-muted">{employee.jobTitle}</span>
          </div>
          <DeltaPill position={employee.payPosition} percent={employee.vsMedianPercent} />
        </li>
      ))}
    </ul>
  );
}
