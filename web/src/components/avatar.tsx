import { AVATAR_COLOURS } from '@/lib/avatar-colours';
import { cn } from '@/lib/utils';

// First letters of the first and last word of a name.
function initials(name: string) {
  const words = name.split(/\s+/);
  const ends = words.length > 1 ? [words[0], words.at(-1)!] : words;
  return ends.map((word) => [...word][0]!.toUpperCase()).join('');
}

// The colour follows the employee code, so a person keeps it when the list is sorted again.
export function Avatar({
  name,
  code,
  className,
}: {
  name: string;
  code: string;
  className?: string;
}) {
  const number = Number(code.replace(/\D/g, ''));

  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-[38px] shrink-0 items-center justify-center rounded-full text-[13px] font-medium text-ink',
        AVATAR_COLOURS[number % AVATAR_COLOURS.length]!.className,
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
