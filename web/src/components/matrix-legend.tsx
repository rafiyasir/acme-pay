// The line above the matrix: its size and how to read a tile.
export function MatrixLegend({ roles, countries }: { roles: number; countries: number }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-2 pt-2 pb-4">
      <span className="text-[18px]">
        {roles} roles × {countries} countries
      </span>
      <span className="flex items-center gap-2.5 text-[13.5px] text-ink-soft">
        <span
          aria-hidden="true"
          className="relative inline-block h-2.5 w-20 rounded-full bg-skeleton"
        >
          <span className="absolute left-[30%] h-2.5 w-[38%] rounded-full bg-lime" />
          <span className="absolute -top-[3px] left-[46%] h-4 w-0.5 bg-ink" />
        </span>
        Middle 50% of pay · line is median
      </span>
      <span className="flex items-center gap-1.5 text-[13.5px] text-ink-soft">
        <span
          aria-hidden="true"
          className="rounded-full bg-amber-soft px-2 py-0.5 text-[12px] font-medium text-amber-ink"
        >
          3
        </span>
        outliers in tile
      </span>
    </div>
  );
}
