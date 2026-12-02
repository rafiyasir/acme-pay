import { Lock } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

interface MoneyInputProps extends ComponentProps<'input'> {
  // Set by the country. It is never edited here (S2).
  currency?: string;
  // The country changed, so the amount must be entered again (S5).
  needsNewAmount?: boolean;
}

export function MoneyInput({ currency, needsNewAmount, className, ...props }: MoneyInputProps) {
  return (
    <div
      className={cn(
        'flex min-h-[52px] overflow-hidden rounded-[14px] border border-white/16 bg-white/6',
        needsNewAmount && 'border-[1.5px] border-lime bg-transparent',
        props['aria-invalid'] && 'border-[1.5px] border-danger-on-dark',
      )}
    >
      <span
        className={cn(
          'flex items-center gap-1.5 border-r border-white/12 px-3.5 text-[13.5px] text-on-dark-muted',
          needsNewAmount && 'text-lime',
        )}
      >
        <Lock aria-hidden="true" size={13} strokeWidth={2} />
        {currency ?? '—'}
      </span>
      <input
        inputMode="numeric"
        autoComplete="off"
        className={cn(
          'min-w-0 flex-1 bg-transparent px-3.5 text-[18px] text-on-dark placeholder:text-on-dark-muted',
          className,
        )}
        {...props}
      />
    </div>
  );
}
