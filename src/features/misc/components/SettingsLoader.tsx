import { cn } from 'cn';

const shimmer =
  "relative overflow-hidden rounded-[6px] bg-black/4 after:absolute after:inset-0 after:animate-[shimmer_2s_ease-in-out_infinite] after:bg-[linear-gradient(90deg,transparent_0%,rgb(0_0_0/8%)_50%,transparent_100%)] after:content-[''] dark:bg-white/4 dark:after:bg-[linear-gradient(90deg,transparent_0%,rgb(255_255_255/8%)_50%,transparent_100%)]";

function Bar({ className }: { className: string }) {
  return <div className={cn(shimmer, className)} />;
}

const rows = [
  { description: true, control: 'h-6 w-11 rounded-[12px]' },
  { description: true, control: 'h-6 w-11 rounded-[12px]' },
  { description: false, control: 'h-10 w-[200px] rounded-[6px]' },
  { description: false, control: 'h-1.5 w-[280px] rounded-[3px]' },
];

export function SettingsLoader() {
  return (
    <div className="w-full animate-[fadeIn_0.3s_ease-in] p-0">
      <div className="mb-5 flex items-center justify-between border-0 border-b border-solid border-black/8 px-[30px] py-[25px] dark:border-white/8">
        <Bar className="h-8 w-[180px]" />
        <div className="flex gap-2.5">
          <Bar className="h-9 w-[110px] rounded-[8px]" />
          <Bar className="h-9 w-[110px] rounded-[8px]" />
        </div>
      </div>
      <div className="mb-[25px] px-[30px] py-5">
        <Bar className="mb-2 h-[22px] w-[220px]" />
        <Bar className="h-4 w-[420px] opacity-70" />
      </div>
      <div className="flex flex-col gap-7 px-[30px] pt-0 pb-[30px]">
        {rows.map(({ description, control }, index) => (
          <div key={index} className="flex min-h-11 items-center justify-between">
            <div className="flex max-w-[65%] flex-1 flex-col gap-1.5">
              <Bar className="h-[18px] w-40" />
              {description && <Bar className="h-3.5 w-80 opacity-60" />}
            </div>
            <Bar className={control} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default SettingsLoader;
