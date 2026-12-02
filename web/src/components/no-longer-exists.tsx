// The employee was deleted, for example in another tab. Shown on the dark card or form.
export function NoLongerExists({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-[19px] font-light">This employee no longer exists</p>
      <p className="text-[13.5px] text-on-dark-muted">
        They may have been deleted in another tab. The list has been refreshed.
      </p>
      <button
        type="button"
        className="mt-4 min-h-11.5 self-start rounded-full bg-lime px-5 font-medium text-ink"
        onClick={onBack}
      >
        Back to people
      </button>
    </div>
  );
}
