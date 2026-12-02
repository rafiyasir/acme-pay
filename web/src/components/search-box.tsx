import { Search } from 'lucide-react';
import { useEffect, useEffectEvent, useState } from 'react';
import { useLocation } from 'react-router';

export const SEARCH_BOX_ID = 'people-search';

interface SearchBoxProps {
  // The search the URL holds.
  value: string;
  onSearch: (search: string) => void;
}

export function SearchBox({ value, onSearch }: SearchBoxProps) {
  // Set when the search shortcut brought the user here from another page.
  const focusOnArrival = useLocation().state?.focusSearch === true;
  const [text, setText] = useState(value);
  const [seenValue, setSeenValue] = useState(value);
  const [sent, setSent] = useState<string>();

  // The URL also changes without typing: the back button, a link or "Clear filters".
  // The box then follows it, but never overwrites typing with the echo of its own search.
  if (value !== seenValue) {
    setSeenValue(value);
    setSent(undefined);
    if (value !== sent) {
      setText(value);
    }
  }

  const send = useEffectEvent(() => {
    if (text.trim() !== value) {
      setSent(text.trim());
      onSearch(text.trim());
    }
  });

  // Waits until the typing pauses.
  useEffect(() => {
    const timer = setTimeout(send, 300);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <label className="flex min-h-11 sm:flex-[1_1_220px] items-center gap-2.5 rounded-full bg-surface px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
      <Search aria-hidden="true" size={16} strokeWidth={1.8} />
      <span className="sr-only">Search employees</span>
      <input
        id={SEARCH_BOX_ID}
        type="search"
        autoFocus={focusOnArrival}
        placeholder="Search"
        maxLength={254}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="min-w-0 flex-1 bg-transparent outline-none"
      />
    </label>
  );
}
