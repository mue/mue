import { cn } from 'cn';

import { Page } from '@/features/main-modal/components/page';
import { PackSettings } from '@/features/marketplace/components/pack-settings';
import { packFromPath } from '@/features/marketplace/pack-path';
import { Added } from '@/features/marketplace/views/added';

const page = 'mx-auto box-border flex min-h-full w-full shrink-0 flex-col gap-6';

function Library({ pack }: { pack: string | null }) {
  return (
    <Page path={pack} className={cn(page, pack ? 'max-w-[860px] pb-6' : 'max-w-[1100px]')}>
      {pack ? <PackSettings id={packFromPath(pack)} /> : <Added />}
    </Page>
  );
}

export default Library;
