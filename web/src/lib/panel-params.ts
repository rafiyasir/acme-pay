export type FormMode = 'add' | 'edit';

// What sits beside the table: the card of one employee, or the form. The spec 09 parameters
// describe the list, these two describe the side panel.
export interface PanelParams {
  employee: string | null;
  form: FormMode | null;
}

export function readPanelParams(query: URLSearchParams): PanelParams {
  const employee = query.get('employee') || null;
  const form = query.get('form');

  return {
    employee,
    // Editing needs someone to edit. Any other value is ignored, so a bad link still opens.
    form: form === 'add' || (form === 'edit' && employee) ? form : null,
  };
}
