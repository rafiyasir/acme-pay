import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

// shadcn/ui Skeleton, restyled to the grey bars of the states mockup.
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('animate-pulse rounded-full bg-skeleton motion-reduce:animate-none', className)}
      {...props}
    />
  );
}
