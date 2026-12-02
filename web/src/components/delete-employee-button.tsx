import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ApiError } from '@/api/client';
import { deleteEmployee } from '@/api/employees';
import { markSaved } from '@/lib/fresh-after-save';
import { ConfirmDialog } from './confirm-dialog';
import { showFailure, showSuccess } from './toast';

interface DeleteEmployeeButtonProps {
  employee: { id: string; fullName: string };
  // The employee is gone and the card has nothing left to show.
  onDeleted: () => void;
  // Someone else deleted them first.
  onAlreadyGone: () => void;
}

// Delete never happens on one click: a dialog names the employee first (E9).
export function DeleteEmployeeButton({
  employee,
  onDeleted,
  onAlreadyGone,
}: DeleteEmployeeButtonProps) {
  const queryClient = useQueryClient();
  const [isAsking, setIsAsking] = useState(false);

  const remove = useMutation({
    mutationFn: () => deleteEmployee(employee.id),
    onSuccess() {
      refreshLists();
      setIsAsking(false);
      onDeleted();
      // The row that had the focus is gone, so the focus goes to a button that stays.
      setTimeout(() => document.querySelector<HTMLElement>('[data-add-employee]')?.focus(), 0);
      showSuccess(`${employee.fullName} deleted`, 'They are removed from the list.');
    },
    onError(error) {
      if (error instanceof ApiError && error.status === 404) {
        refreshLists();
        setIsAsking(false);
        onAlreadyGone();
        return;
      }
      // The dialog stays, so Retry has something to go back to.
      showFailure('Could not delete', 'Nothing was changed. Check the connection.', () =>
        remove.mutate(),
      );
    },
  });

  function refreshLists() {
    markSaved();
    queryClient.invalidateQueries({ queryKey: ['pay-bands'] });
    queryClient.invalidateQueries({ queryKey: ['pay-group'] });
    queryClient.invalidateQueries({ queryKey: ['employees'] });
    queryClient.invalidateQueries({ queryKey: ['filter-options'] });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsAsking(true)}
        className="flex min-h-[50px] items-center gap-2 rounded-full border border-white/22 px-[22px] text-danger-on-dark"
      >
        <Trash2 aria-hidden="true" size={17} />
        Delete
      </button>
      {isAsking && (
        <ConfirmDialog
          title={`Delete ${employee.fullName}?`}
          description="This removes the employee and their salary record from acme-pay. It cannot be undone."
          confirmLabel="Delete employee"
          cancelLabel="Cancel"
          destructive
          busy={remove.isPending}
          onConfirm={() => remove.mutate()}
          onCancel={() => setIsAsking(false)}
        />
      )}
    </>
  );
}
