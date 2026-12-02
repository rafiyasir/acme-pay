import { useSearchParams } from 'react-router';
import { readPanelParams, type FormMode } from './panel-params';

// Which employee's card or which form is open, kept in the URL next to the list's own view.
export function usePanel() {
  const [query, setQuery] = useSearchParams();
  const panel = readPanelParams(query);

  function update(
    changes: { employee?: string | null; form?: FormMode | null },
    options?: { replace: boolean },
  ) {
    const next = new URLSearchParams(query);
    for (const [name, value] of Object.entries(changes)) {
      if (value) {
        next.set(name, value);
      } else {
        next.delete(name);
      }
    }
    setQuery(next, options);
  }

  return {
    ...panel,
    openCard: (id: string) => update({ employee: id, form: null }),
    closeCard() {
      update({ employee: null, form: null });
      // The row that opened the card gets the keyboard back.
      const id = panel.employee;
      setTimeout(() => {
        document.querySelector<HTMLElement>(`[data-employee-id="${id}"]`)?.focus();
      }, 0);
    },
    openForm: (form: FormMode) => update({ form }),
    closeForm() {
      // Replaced, so Back does not bring a closed or saved form back.
      update({ form: null }, { replace: true });
      // Back to what opened it: the add button, or the Edit button of the card.
      const opener = panel.form === 'add' ? '[data-add-employee]' : '[data-edit-employee]';
      setTimeout(() => document.querySelector<HTMLElement>(opener)?.focus(), 0);
    },
  };
}
