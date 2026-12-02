import type { ReactNode } from 'react';

// What a control needs to point at its label and its message.
export interface FieldAria {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  children: (aria: FieldAria) => ReactNode;
}

// A label above a control, with its error or hint below, on the dark form.
export function FormField({ id, label, error, hint, children }: FormFieldProps) {
  const messageId = `${id}-message`;
  const hasMessage = Boolean(error || hint);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] text-on-dark-muted">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': hasMessage ? messageId : undefined,
      })}
      {hasMessage && (
        <p
          id={messageId}
          className={
            error ? 'text-[12.5px] text-danger-on-dark' : 'text-[12.5px] text-on-dark-muted'
          }
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

// The look of a text input, a select and a date input on the dark form.
export const controlClass =
  'min-h-12 w-full min-w-0 rounded-[14px] border border-white/16 bg-white/6 px-4 text-on-dark aria-invalid:border-[1.5px] aria-invalid:border-danger-on-dark aria-invalid:bg-danger-on-dark/8';
