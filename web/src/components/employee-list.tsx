import type { ListedEmployee } from '@/api/employees';
import { Avatar } from './avatar';
import { DeltaPill } from './delta-pill';

// The People table on a narrow screen.
export function EmployeeList({ employees }: { employees: ListedEmployee[] }) {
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
