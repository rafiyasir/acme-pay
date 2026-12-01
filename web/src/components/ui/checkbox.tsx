import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { Check } from 'lucide-react';
import type { ComponentProps } from 'react';

// shadcn/ui Checkbox, restyled to the ink tick of the filter mockup.
export function Checkbox(props: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className="flex size-[18px] shrink-0 items-center justify-center rounded border-[1.5px] border-ink bg-surface data-[state=checked]:bg-ink data-[state=checked]:text-surface"
      {...props}
    >
      <CheckboxPrimitive.Indicator>
        <Check aria-hidden="true" size={13} strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
