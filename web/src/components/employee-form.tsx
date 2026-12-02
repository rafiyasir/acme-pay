import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { isGone } from '@/api/client';
import type { EmployeeDetail } from '@/api/employees';
import type { ReferenceData } from '@/api/reference-data';
import {
  changesOf,
  employeeFormSchema,
  type EmployeeFormValues,
  type FieldMessage,
} from '@/lib/employee-form';
import { groupDigits } from '@/lib/format';
import { useEmployee } from '@/lib/use-employee';
import { useIsMobile } from '@/lib/use-is-mobile';
import { usePanel } from '@/lib/use-panel';
import { useReferenceData } from '@/lib/use-reference-data';
import { ConfirmDialog } from './confirm-dialog';
import { EmployeeFields } from './employee-fields';
import { ErrorBanner } from './error-banner';
import { NoLongerExists } from './no-longer-exists';
import { Sheet, SheetContent, SheetTitle } from './ui/sheet';
import { Skeleton } from './ui/skeleton';
import { useSaveEmployee } from './use-save-employee';

interface EmployeeFormProps {
  // The employee being edited, or none for a new one.
  employeeId: string | null;
  onClose: () => void;
  // Opens the card of an employee that was just added.
  onView: (id: string) => void;
}

// The same form adds and edits. It sits beside the table, or fills a sheet on a narrow screen.
export function EmployeeForm({ employeeId, onClose, onView }: EmployeeFormProps) {
  const isMobile = useIsMobile();
  const title = employeeId ? 'Edit employee' : 'Add employee';
  const body = (
    <FormLoader employeeId={employeeId} title={title} onClose={onClose} onView={onView} />
  );

  if (!isMobile) {
    return <div className="rounded-card bg-ink p-6 text-on-dark">{body}</div>;
  }
  return (
    <Sheet open>
      {/* The form decides what Escape does, as it may have to ask first. */}
      <SheetContent
        onEscapeKeyDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        className="inset-x-0 top-14 bottom-0 max-h-none rounded-b-none pb-0"
      >
        <SheetTitle className="sr-only">{title}</SheetTitle>
        {body}
      </SheetContent>
    </Sheet>
  );
}

// Waits for the lists, and for the employee when editing, so the form opens filled.
function FormLoader({ employeeId, title, onClose, onView }: EmployeeFormProps & { title: string }) {
  const reference = useReferenceData();
  const employee = useEmployee(employeeId);
  const isLoading = reference.isPending || (employeeId !== null && employee.isPending);
  const panel = usePanel();
  const queryClient = useQueryClient();

  if (isGone(employee.error)) {
    return (
      <NoLongerExists
        onBack={() => {
          queryClient.invalidateQueries({ queryKey: ['employees'] });
          panel.closeCard();
        }}
      />
    );
  }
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
      onView={onView}
    />
  );
}

interface FormBodyProps {
  title: string;
  reference: ReferenceData;
  employee?: EmployeeDetail;
  onClose: () => void;
  onView: (id: string) => void;
}

function valuesOf(employee?: EmployeeDetail): EmployeeFormValues {
  return {
    fullName: employee?.fullName ?? '',
    email: employee?.email ?? '',
    jobTitle: employee?.jobTitle ?? '',
    country: employee?.country ?? '',
    employmentType: employee?.employmentType ?? 'full-time',
    hireDate: employee?.hireDate ?? '',
    salary: employee ? groupDigits(employee.salary.amount, employee.salary.currency) : '',
  };
}

function FormBody({ title, reference, employee, onClose, onView }: FormBodyProps) {
  const resolver = useMemo(() => zodResolver(employeeFormSchema(reference)), [reference]);
  const form = useForm<EmployeeFormValues>({ defaultValues: valuesOf(employee), resolver });
  // Read while rendering, or the form does not track it.
  const { isDirty } = form.formState;
  const panel = usePanel();
  const queryClient = useQueryClient();
  const [isGoneNow, setIsGoneNow] = useState(false);
  const [isAskingToDiscard, setIsAskingToDiscard] = useState(false);

  const save = useSaveEmployee({
    employee,
    onSaved: onClose,
    onView,
    onGone: () => setIsGoneNow(true),
    // The first message takes the focus.
    onFieldMessages: (messages: FieldMessage[]) =>
      messages.forEach((item, index) =>
        form.setError(item.field, { message: item.message }, { shouldFocus: index === 0 }),
      ),
  });

  function submit(values: EmployeeFormValues) {
    // Nothing to send is not an error: the form just closes.
    if (employee && Object.keys(changesOf(values, employee)).length === 0) {
      onClose();
      return;
    }
    save.mutate(values);
  }

  // A form with something typed in it asks before it is thrown away.
  function leave() {
    if (isDirty) {
      setIsAskingToDiscard(true);
    } else {
      onClose();
    }
  }

  if (isGoneNow) {
    return (
      <NoLongerExists
        onBack={() => {
          queryClient.invalidateQueries({ queryKey: ['employees'] });
          panel.closeCard();
        }}
      />
    );
  }

  return (
    <form
      aria-labelledby="employee-form-title"
      noValidate
      onSubmit={form.handleSubmit(submit)}
      onKeyDown={(event) => {
        // The question has its own Escape, which closes only the question.
        if (event.key === 'Escape' && !isAskingToDiscard) {
          leave();
        }
      }}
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
          onClick={leave}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-white/18"
        >
          <X aria-hidden="true" size={18} />
        </button>
      </div>

      <EmployeeFields form={form} reference={reference} employee={employee} />

      <div className="sticky bottom-0 -mx-5 mt-auto flex gap-2.5 border-t border-white/8 bg-ink px-5 pt-3.5 pb-5 sm:static sm:mx-0 sm:border-0 sm:p-0">
        <button
          type="button"
          onClick={leave}
          className="min-h-[52px] rounded-full border border-white/22 px-5.5"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={save.isPending}
          className="min-h-[52px] flex-1 rounded-full bg-lime font-medium text-ink disabled:opacity-75"
        >
          {save.isPending ? 'Saving' : employee ? 'Save changes' : 'Save employee'}
        </button>
      </div>
      {isAskingToDiscard && (
        <ConfirmDialog
          title="Discard changes?"
          description="What you typed will be lost."
          confirmLabel="Discard"
          cancelLabel="Keep editing"
          onConfirm={onClose}
          onCancel={() => setIsAskingToDiscard(false)}
        />
      )}
    </form>
  );
}
