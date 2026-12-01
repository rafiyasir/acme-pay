import type { ListedEmployee } from '@/api/employees';
import { formatAmount } from '@/lib/format';
import { COUNTRY_NAMES } from '@/lib/options';
import { Avatar } from './avatar';
import { DeltaPill } from './delta-pill';

const columns = [
  { label: 'Name' },
  { label: 'Job title' },
  { label: 'Department' },
  { label: 'Country' },
  { label: 'Gross salary', isNumber: true },
  { label: 'Net salary', isNumber: true },
  { label: 'vs median', isNumber: true },
];

const cell = 'border-b border-row-line px-2.5 py-2';

export function EmployeeTable({ employees }: { employees: ListedEmployee[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] border-separate border-spacing-x-0 border-spacing-y-0.5">
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.label}
                scope="col"
                className={`border-b-[1.5px] border-dotted border-line px-2.5 pt-[18px] pb-4 font-normal ${column.isNumber ? 'text-right' : 'text-left'}`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => (
            <tr key={employee.id}>
              <td className={cell}>
                <div className="flex min-h-11 items-center gap-3">
                  <Avatar name={employee.fullName} code={employee.code} />
                  <span className="font-medium">{employee.fullName}</span>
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
