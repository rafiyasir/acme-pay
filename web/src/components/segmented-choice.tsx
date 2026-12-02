import type { ComponentProps } from 'react';

interface SegmentedChoiceProps {
  label: string;
  options: { value: string; label: string }[];
  // The props of react-hook-form's `register`, which every radio shares.
  field: Omit<ComponentProps<'input'>, 'type' | 'value'>;
}

// Radio buttons drawn as pills. The chosen one is lime.
export function SegmentedChoice({ label, options, field }: SegmentedChoiceProps) {
  const labelId = `${field.name}-label`;

  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-[13px] text-on-dark-muted">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="flex gap-1.5 rounded-full bg-white/6 p-1"
      >
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-full has-checked:bg-lime has-checked:font-medium has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-on-dark"
          >
            <input type="radio" value={option.value} className="sr-only" {...field} />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
}
