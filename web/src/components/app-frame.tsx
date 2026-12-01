import type { ReactNode } from 'react';
import { TopBar } from './top-bar';

// Below 640px there is no frame: the gradient fills the whole screen.
export function AppFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh sm:p-4">
      <div className="mx-auto flex min-h-dvh max-w-[1400px] flex-col gap-[22px] bg-(image:--frame) p-[18px] sm:min-h-[calc(100dvh-32px)] sm:rounded-frame sm:px-[clamp(14px,2.4vw,28px)] sm:pt-[22px] sm:pb-7">
        <TopBar />
        <main className="flex flex-col gap-[22px]">{children}</main>
      </div>
    </div>
  );
}
