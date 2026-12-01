import { Upload } from 'lucide-react';
import { exportUrl } from '@/api/employees';
import { useIsMobile } from '@/lib/use-is-mobile';
import { usePeopleParams } from '@/lib/use-people-params';
import { cn } from '@/lib/utils';

// A plain link: the browser saves the file as it arrives and the page holds none of it.
export function ExportLink() {
  const [params] = usePeopleParams();
  const isMobile = useIsMobile();

  return (
    <a
      href={exportUrl(params)}
      aria-label={isMobile ? 'Export' : undefined}
      className={cn(
        'flex min-h-12 items-center justify-center gap-2 rounded-full bg-glass',
        isMobile ? 'min-w-12' : 'px-[18px]',
      )}
    >
      <Upload aria-hidden="true" size={17} strokeWidth={1.7} />
      {!isMobile && 'Export'}
    </a>
  );
}
