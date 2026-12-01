export function PageTitle({ children }: { children: string }) {
  return (
    <h1 className="mt-2 text-[clamp(40px,5vw,58px)] leading-none font-light tracking-[-0.02em]">
      {children}
    </h1>
  );
}
