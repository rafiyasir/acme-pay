import { Upload } from 'lucide-react';
import { exportUrl } from '@/api/employees';
import { usePeopleParams } from '@/lib/use-people-params';

// A plain link: the browser saves the file as it arrives and the page holds none of it.
export function ExportLink() {
  const [params] = usePeopleParams();

  return (
    <a
      href={exportUrl(params)}
      className="flex min-h-12 items-center gap-2 rounded-full bg-glass px-[18px]"
    >
      <Upload aria-hidden="true" size={17} strokeWidth={1.7} />
      Export
    </a>
  );
}
