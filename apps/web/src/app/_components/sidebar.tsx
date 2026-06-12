import { type FC } from "react";
import { cn } from "@football-assistant/utilities/cn";

const navItems = [
  { label: "Matches", active: true },
  { label: "Search", active: false },
  { label: "Players", active: false },
  { label: "Saved", active: false },
];

const recent = [
  { label: "Argentina vs France", active: true },
  { label: "Croatia vs Morocco", active: false },
  { label: "France vs Morocco", active: false },
  { label: "Argentina vs Croatia", active: false },
];

const Sidebar: FC = () => {
  return (
    <aside className="flex w-60 shrink-0 flex-col gap-6 px-3.5 py-5">
      <div className="flex items-center gap-2.5 px-2 py-1.5">
        <div className="flex size-7 items-center justify-center rounded-[9px] bg-zinc-900">
          <div className="size-2.75 rounded-full border-2 border-white" />
        </div>
        <span className="text-[15px] font-semibold tracking-[-0.01em] text-zinc-900">
          Touchline
        </span>
      </div>

      <div className="flex flex-col gap-0.5">
        {navItems.map((item) => (
          <button
            key={item.label}
            type="button"
            className={cn(
              "flex items-center gap-2.5 rounded-[10px] px-2.5 py-2.5 text-left text-[13.5px] font-medium",
              item.active ? "bg-zinc-200 text-zinc-900" : "text-zinc-500 hover:bg-zinc-200/60",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-0.5">
        <span className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-400">
          Recent
        </span>
        {recent.map((item) => (
          <button
            key={item.label}
            type="button"
            className="flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left hover:bg-zinc-200/60"
          >
            <span
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                item.active ? "bg-zinc-900" : "bg-zinc-300",
              )}
            />
            <span
              className={cn(
                "truncate text-[13px]",
                item.active ? "text-zinc-700" : "text-zinc-500",
              )}
            >
              {item.label}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-auto flex items-center gap-2.5 rounded-xl px-2 py-2">
        <div className="flex size-7.5 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-[12px] font-semibold text-white">
          JM
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[13px] font-medium text-zinc-900">Jakub Misiło</span>
          <span className="text-[11.5px] text-zinc-400">Pro · Analyst</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
