import { useSearchParams } from 'react-router';
import { readPanelParams, type FormMode } from './panel-params';

// Which employee's card or which form is open, kept in the URL next to the list's own view.
export function usePanel() {
  const [query, setQuery] = useSearchParams();
  const panel = readPanelParams(query);

  function update(changes: { employee?: string | null; form?: FormMode | null }) {
    const next = new URLSearchParams(query);
    for (const [name, value] of Object.entries(changes)) {
      if (value) {
        next.set(name, value);
      } else {
        next.delete(name);
      }
    }
    setQuery(next);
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
      update({ form: null });
      // Back to what opened it: the add button, or the Edit button of the card.
      const opener = panel.form === 'add' ? '[data-add-employee]' : '[data-edit-employee]';
      setTimeout(() => document.querySelector<HTMLElement>(opener)?.focus(), 0);
    },
  };
}
