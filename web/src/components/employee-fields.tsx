import type { UseFormReturn } from 'react-hook-form';
import type { EmployeeDetail } from '@/api/employees';
import type { ReferenceData } from '@/api/reference-data';
import {
  currencyOf,
  departmentOf,
  EMPLOYMENT_TYPES,
  parseSalary,
  type EmployeeFormValues,
} from '@/lib/employee-form';
import { groupDigits } from '@/lib/format';
import { COUNTRY_NAMES, EMPLOYMENT_TYPE_NAMES } from '@/lib/options';
import { controlClass, FormField } from './form-field';
import { MoneyInput } from './money-input';
import { LockedControl, SelectControl } from './select-control';
import { SegmentedChoice } from './segmented-choice';

interface EmployeeFieldsProps {
  form: UseFormReturn<EmployeeFormValues>;
  reference: ReferenceData;
  // The employee being edited, or none for a new one.
  employee?: EmployeeDetail;
}

// The fields of the form, in the order of the mockup.
export function EmployeeFields({ form, reference, employee }: EmployeeFieldsProps) {
  const { register, watch, setValue, clearErrors } = form;
  const { errors } = form.formState;

  const jobTitle = watch('jobTitle');
  const country = watch('country');
  const currency = currencyOf(reference, country);

  const countryField = register('country', {
    onChange: (event) => {
      if (!employee) {
        return;
      }
      // Another country means another currency, so the old amount means nothing (S5).
      const isBack = event.target.value === employee.country;
      const oldSalary = groupDigits(employee.salary.amount, employee.salary.currency);
      setValue('salary', isBack ? oldSalary : '', { shouldDirty: true });
      clearErrors('salary');
    },
  });
  const salaryField = register('salary');

  const changedFrom = employee && country !== employee.country ? employee.country : null;
  const salaryHint = changedFrom
    ? `Country changed from ${COUNTRY_NAMES[changedFrom]}. Enter the salary in ${currency}; amounts are never converted.`
    : 'Currency follows the country. Changing country asks for a new salary; amounts are never converted.';

  return (
    <>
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

      <FormField id="employee-title" label="Job title *" error={errors.jobTitle?.message}>
        {(aria) => (
          <SelectControl {...aria} {...register('jobTitle')}>
            <option value="">Select a job title</option>
            {reference.jobTitles.map((title) => (
              <option key={title.name} value={title.name}>
                {title.name}
              </option>
            ))}
          </SelectControl>
        )}
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField id="employee-department" label="Department *">
          {(aria) => (
            <LockedControl
              placeholder="From job title"
              value={departmentOf(reference, jobTitle)}
              {...aria}
            />
          )}
        </FormField>
        <FormField id="employee-country" label="Country *" error={errors.country?.message}>
          {(aria) => (
            <SelectControl {...aria} {...countryField}>
              <option value="">Select a country</option>
              {reference.countries.map((item) => (
                <option key={item.code} value={item.code}>
                  {COUNTRY_NAMES[item.code]}
                </option>
              ))}
            </SelectControl>
          )}
        </FormField>
      </div>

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
        hint={salaryHint}
      >
        {(aria) => (
          <MoneyInput
            currency={currency}
            needsNewAmount={changedFrom !== null}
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
    </>
  );
}
