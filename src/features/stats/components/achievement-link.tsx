import { toast } from '@/lib/toast';
import { setAchievement } from '@/lib/ui';

export function AchievementLink({ id, text }: { id: string; text: string }) {
  const open = () => {
    setAchievement(id);
    toast.dismiss(`achievement-${id}`);
  };

  return (
    <a
      href="#/settings/stats"
      draggable={false}
      onClick={open}
      className="text-inherit no-underline outline-none after:absolute after:inset-0 after:rounded-(--radius-panel) focus-visible:after:ring-2 focus-visible:after:ring-ring"
    >
      {text}
    </a>
  );
}
