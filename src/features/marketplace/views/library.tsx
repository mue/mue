import { cn } from 'cn';

import { PackSettings } from '@/features/marketplace/components/settings/pack-settings';
import { packFromPath } from '@/features/marketplace/pack-path';
import { Added } from '@/features/marketplace/views/added';

const page = 'box-border flex min-h-full w-full shrink-0 flex-col gap-6';

function Library({ pack }: { pack: string | null }) {
  return (
    <div className={cn(page, pack ? 'max-w-[860px] pb-6' : 'max-w-[1100px]')}>
      {pack ? <PackSettings id={packFromPath(pack)} /> : <Added />}
    </div>
  );
}

export default Library;
