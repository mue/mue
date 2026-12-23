import { Page } from '@/features/main-modal/components/page';
import { Added } from '@/features/marketplace/views/added';

function Library() {
  return (
    <Page className="mx-auto box-border flex min-h-full w-full shrink-0 max-w-[1100px] flex-col gap-6">
      <Added />
    </Page>
  );
}

export default Library;
