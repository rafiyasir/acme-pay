import { Plus } from 'lucide-react';
import { useIsMobile } from '@/lib/use-is-mobile';
import { usePanel } from '@/lib/use-panel';
import { cn } from '@/lib/utils';

export function AddEmployeeButton() {
  const panel = usePanel();
  const isMobile = useIsMobile();

  return (
    <button
      type="button"
      data-add-employee
      aria-label="Add employee"
      onClick={() => panel.openForm('add')}
      className={cn(
        'flex items-center justify-center rounded-full bg-glass',
        isMobile ? 'size-11' : 'size-12',
      )}
    >
      <Plus aria-hidden="true" size={20} />
    </button>
  );
}
