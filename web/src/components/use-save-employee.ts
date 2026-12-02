import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/api/client';
import { createEmployee, updateEmployee, type EmployeeDetail } from '@/api/employees';
import {
  changesOf,
  fieldMessages,
  newEmployeeOf,
  type EmployeeFormValues,
  type FieldMessage,
} from '@/lib/employee-form';
import { markSaved } from '@/lib/fresh-after-save';
import { showFailure, showSuccess } from './toast';

interface SaveOptions {
  // The employee being edited, or none for a new one.
  employee?: EmployeeDetail;
  onSaved: () => void;
  // Opens the card of the employee that was added.
  onView: (id: string) => void;
  onFieldMessages: (messages: FieldMessage[]) => void;
  onGone: () => void;
}

// Adds or updates an employee and tells the user how it went, in the place that fits the answer.
export function useSaveEmployee({
  employee,
  onSaved,
  onView,
  onFieldMessages,
  onGone,
}: SaveOptions) {
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: (values: EmployeeFormValues) =>
      employee
        ? updateEmployee(employee.id, changesOf(values, employee))
        : createEmployee(newEmployeeOf(values)),
    async onSuccess(saved) {
      markSaved();
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['filter-options'] });
      queryClient.invalidateQueries({ queryKey: ['pay-bands'] });
      queryClient.invalidateQueries({ queryKey: ['pay-group'] });
      // The card shows the new values as it opens, so the form waits for them.
      await queryClient.invalidateQueries({ queryKey: ['employee', saved.id] });
      onSaved();
      if (employee) {
        showSuccess(`${saved.fullName} saved`, 'The list and card show the new values.');
      } else {
        showSuccess(`${saved.fullName} added`, 'They are now in the list.', {
          label: 'View',
          onClick: () => onView(saved.id),
        });
      }
    },
    onError(error, values) {
      if (error instanceof ApiError && error.status === 404) {
        onGone();
        return;
      }
      // The API says which fields are wrong. Without a field to blame, the whole save failed.
      const messages = error instanceof ApiError ? fieldMessages(error) : [];
      if (messages.length > 0) {
        onFieldMessages(messages);
        return;
      }
      const reason = error instanceof ApiError ? 'Try again in a moment.' : 'Check the connection.';
      showFailure('Could not save', `Your changes are kept. ${reason}`, () => save.mutate(values));
    },
  });

  return save;
}
