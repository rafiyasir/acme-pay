import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import type { EmployeeDetail } from '@/api/employees';
import type { ReferenceData } from '@/api/reference-data';
import {
  currencyOf,
  departmentOf,
  employeeFormSchema,
  EMPLOYMENT_TYPES,
  parseSalary,
  type EmployeeFormValues,
} from '@/lib/employee-form';
import { groupDigits } from '@/lib/format';
import { COUNTRY_NAMES, EMPLOYMENT_TYPE_NAMES } from '@/lib/options';
import { useEmployee } from '@/lib/use-employee';
import { useIsMobile } from '@/lib/use-is-mobile';
import { useReferenceData } from '@/lib/use-reference-data';
import { ErrorBanner } from './error-banner';
import { controlClass, FormField } from './form-field';
import { MoneyInput } from './money-input';
import { SegmentedChoice } from './segmented-choice';
import { Sheet, SheetContent, SheetTitle } from './ui/sheet';
import { Skeleton } from './ui/skeleton';

interface EmployeeFormProps {
  // The employee being edited, or none for a new one.
  employeeId: string | null;
  onClose: () => void;
}

// The same form adds and edits. It sits beside the table, or fills a sheet on a narrow screen.
export function EmployeeForm({ employeeId, onClose }: EmployeeFormProps) {
  const isMobile = useIsMobile();
  const title = employeeId ? 'Edit employee' : 'Add employee';
  const body = <FormLoader employeeId={employeeId} title={title} onClose={onClose} />;

  if (!isMobile) {
    return <div className="rounded-card bg-ink p-6 text-on-dark">{body}</div>;
  }
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="inset-x-0 top-14 bottom-0 max-h-none rounded-b-none pb-0">
        <SheetTitle className="sr-only">{title}</SheetTitle>
        {body}
      </SheetContent>
    </Sheet>
  );
}

// Waits for the lists, and for the employee when editing, so the form opens filled.
function FormLoader({ employeeId, title, onClose }: EmployeeFormProps & { title: string }) {
  const reference = useReferenceData();
  const employee = useEmployee(employeeId);
  const isLoading = reference.isPending || (employeeId !== null && employee.isPending);

  if (reference.isError || (employeeId !== null && employee.isError)) {
    return (
      <ErrorBanner
        title="Could not load the form"
        message="The server did not respond."
        onRetry={() => {
          reference.refetch();
          if (employeeId) {
            employee.refetch();
          }
        }}
      />
    );
  }
  if (isLoading || !reference.data) {
    return (
      <div role="status" aria-label="Loading form" className="flex flex-col gap-4">
        <Skeleton className="h-6 w-40 bg-white/10" />
        <Skeleton className="h-12 rounded-[14px] bg-white/10" />
        <Skeleton className="h-12 rounded-[14px] bg-white/10" />
      </div>
    );
  }
  return (
    <FormBody
      title={title}
      reference={reference.data}
      employee={employeeId ? employee.data : undefined}
      onClose={onClose}
    />
  );
}

interface FormBodyProps {
  title: string;
  reference: ReferenceData;
  employee?: EmployeeDetail;
  onClose: () => void;
}

function emptyValues(): EmployeeFormValues {
  return {
    fullName: '',
    email: '',
    jobTitle: '',
    country: '',
    employmentType: 'full-time',
    hireDate: '',
    salary: '',
  };
}

function valuesOf(employee: EmployeeDetail): EmployeeFormValues {
  return {
    fullName: employee.fullName,
    email: employee.email,
    jobTitle: employee.jobTitle,
    country: employee.country,
    employmentType: employee.employmentType,
    hireDate: employee.hireDate,
    salary: groupDigits(employee.salary.amount, employee.salary.currency),
  };
}

function FormBody({ title, reference, employee, onClose }: FormBodyProps) {
  const { register, handleSubmit, watch, setValue, clearErrors, formState } =
    useForm<EmployeeFormValues>({
      defaultValues: employee ? valuesOf(employee) : emptyValues(),
      resolver: zodResolver(employeeFormSchema(reference)),
    });
  const { errors } = formState;

  const jobTitle = watch('jobTitle');
  const country = watch('country');
  const currency = currencyOf(reference, country);
  // Another country means another currency, so the old amount means nothing (S5).
  const isCountryChanged = Boolean(employee && country !== employee.country);

  const countryField = register('country', {
    onChange: (event) => {
      if (!employee) {
        return;
      }
      const back = event.target.value === employee.country;
      setValue('salary', back ? valuesOf(employee).salary : '', { shouldDirty: true });
      clearErrors('salary');
    },
  });
  const salaryField = register('salary');

  const hint = isCountryChanged
    ? `Country changed from ${COUNTRY_NAMES[employee!.country]}. Enter the salary in ${currency}; amounts are never converted.`
    : 'Currency follows the country. Changing country asks for a new salary; amounts are never converted.';

  return (
    <form
      aria-labelledby="employee-form-title"
      noValidate
      onSubmit={handleSubmit(() => {})}
      className="flex flex-col gap-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="employee-form-title" className="text-[22px] font-normal">
            {title}
          </h2>
          <p className="text-[13.5px] text-on-dark-muted">
            {employee ? `${employee.code} · ` : ''}fields marked * are required
          </p>
        </div>
        <button
          type="button"
          aria-label="Close form"
          onClick={onClose}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-white/18"
        >
          <X aria-hidden="true" size={18} />
        </button>
      </div>

      <FormField id="employee-name" label="Full name *" error={errors.fullName?.message}>
        {(aria) => (
          <input className={controlClass} autoComplete="off" {...aria} {...register('fullName')} />
        )}
      </FormField>
      <FormField id="employee-email" label="Work email *" error={errors.email?.message}>
        {(aria) => (
          <input
            type="email"
            className={controlClass}
            autoComplete="off"
            {...aria}
            {...register('email')}
          />
        )}
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField id="employee-title" label="Job title *" error={errors.jobTitle?.message}>
          {(aria) => (
            <select
              className={`${controlClass} bg-select-on-dark`}
              {...aria}
              {...register('jobTitle')}
            >
              <option value="">Select a job title</option>
              {reference.jobTitles.map((title) => (
                <option key={title.name} value={title.name}>
                  {title.name}
                </option>
              ))}
            </select>
          )}
        </FormField>
        <FormField id="employee-department" label="Department *">
          {(aria) => (
            <input
              readOnly
              aria-readonly="true"
              className={controlClass}
              value={departmentOf(reference, jobTitle)}
              {...aria}
            />
          )}
        </FormField>
        <FormField id="employee-country" label="Country *" error={errors.country?.message}>
          {(aria) => (
            <select className={`${controlClass} bg-select-on-dark`} {...aria} {...countryField}>
              <option value="">Select a country</option>
              {reference.countries.map((item) => (
                <option key={item.code} value={item.code}>
                  {COUNTRY_NAMES[item.code]}
                </option>
              ))}
            </select>
          )}
        </FormField>
        <FormField id="employee-hire-date" label="Hire date *" error={errors.hireDate?.message}>
          {(aria) => (
            <input
              type="date"
              className={`${controlClass} scheme-dark`}
              {...aria}
              {...register('hireDate')}
            />
          )}
        </FormField>
      </div>

      <SegmentedChoice
        label="Employment type *"
        options={EMPLOYMENT_TYPES.map((type) => ({
          value: type,
          label: EMPLOYMENT_TYPE_NAMES[type],
        }))}
        field={register('employmentType')}
      />

      <FormField
        id="employee-salary"
        label="Gross annual salary *"
        error={errors.salary?.message}
        hint={hint}
      >
        {(aria) => (
          <MoneyInput
            currency={currency}
            needsNewAmount={isCountryChanged}
            {...aria}
            {...salaryField}
            onBlur={(event) => {
              salaryField.onBlur(event);
              const amount = parseSalary(event.target.value);
              if (amount !== null && currency) {
                setValue('salary', groupDigits(amount, currency));
              }
            }}
          />
        )}
      </FormField>

      <div className="sticky bottom-0 -mx-5 mt-auto flex gap-2.5 border-t border-white/8 bg-ink px-5 pt-3.5 pb-5 sm:static sm:mx-0 sm:border-0 sm:p-0">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[52px] rounded-full border border-white/22 px-5.5"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="min-h-[52px] flex-1 rounded-full bg-lime font-medium text-ink"
        >
          {employee ? 'Save changes' : 'Save employee'}
        </button>
      </div>
    </form>
  );
}
