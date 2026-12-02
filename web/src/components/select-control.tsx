import { ChevronDown, Lock } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { selectClass } from './form-field';

// A native select, so phones and keyboards work, with the chevron of the design drawn over it.
export function SelectControl({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <div className="relative">
      <select className={cn(selectClass, className)} {...props}>
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        size={18}
        className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-on-dark-muted"
      />
    </div>
  );
}

// A value the form sets itself, like the department. It looks locked and cannot be tabbed into.
export function LockedControl({ className, ...props }: ComponentProps<'input'>) {
  return (
    <div className="relative">
      <input
        readOnly
        tabIndex={-1}
        aria-readonly="true"
        className={cn(selectClass, 'cursor-default text-on-dark-muted', className)}
        {...props}
      />
      <Lock
        aria-hidden="true"
        size={14}
        className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-on-dark-muted"
      />
    </div>
  );
}
