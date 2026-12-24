import type { CSSProperties } from 'react';

const pulse =
  'size-full animate-[skeleton-pulse_0.8s_ease-in-out_infinite] bg-[linear-gradient(-90deg,color-mix(in_srgb,var(--glass-foreground)_8%,transparent)_0%,color-mix(in_srgb,var(--glass-foreground)_24%,transparent)_50%,color-mix(in_srgb,var(--glass-foreground)_8%,transparent)_100%)] bg-size-[400%_400%]';

const block = `${pulse} text-transparent`;
const small = `subtitle ${pulse} mb-[5px] text-[14px] text-transparent`;

export function WeatherSkeleton({ type, style }: { type: number; style: CSSProperties }) {
  return (
    <div
      className="weather skeleton glass flex cursor-[initial] flex-col select-none"
      style={style}
    >
      <div className="flex flex-col justify-between gap-2.5 p-[25px]">
        <div className="flex w-full flex-row items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className={`${pulse} rounded-full`} />
            <span className={`${block} text-[34px]`}>20C</span>
          </div>

          {type >= 2 && (
            <span className="flex max-w-fit flex-col justify-evenly bg-transparent!">
              <span className={small}>min</span>
              <span className={small}>max</span>
            </span>
          )}
        </div>

        {type >= 2 && (
          <div className="flex w-full flex-row items-center justify-between gap-[25px] text-[18px]">
            <span className={block}>feels like x</span>
            <span className={block}>location</span>
          </div>
        )}
      </div>

      {type >= 3 && (
        <div className="border-t border-glass-foreground/12 px-[25px] pb-[25px] text-left">
          <span className={small}>extra information</span>

          <div className="grid grid-cols-2 gap-2.5 pt-2.5 text-[18px]">
            {[0, 1, 2].map((item) => (
              <div key={item} className="flex flex-row items-center gap-[5px]">
                <div className={`${pulse} rounded-full`} />
                <span className={block}>location</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
