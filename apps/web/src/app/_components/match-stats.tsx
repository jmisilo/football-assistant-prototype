import type { MatchStatsData } from "@football-assistant/schemas";
import { cn } from "@football-assistant/utilities/cn";
import { type FC } from "react";
import { formatStatValue } from "../_utils/football";

const toHomePercent = (home: number, away: number) => {
  const total = home + away;
  if (total <= 0) return 50;
  return (home / total) * 100;
};

interface StatRowProps {
  stat: MatchStatsData["stats"][number];
}

const StatRow: FC<StatRowProps> = ({ stat }) => {
  const homePercent = toHomePercent(stat.home, stat.away);

  return (
    <div className="flex flex-col gap-1.75">
      <div className="flex items-center justify-between">
        <span className="w-11.5 text-[14px] font-medium tabular-nums text-zinc-900">
          {formatStatValue(stat.home, stat.format)}
        </span>
        <span className="text-[12.5px] text-zinc-500">{stat.label}</span>
        <span className="w-11.5 text-right text-[14px] font-medium tabular-nums text-zinc-900">
          {formatStatValue(stat.away, stat.format)}
        </span>
      </div>
      <div className="flex h-1.5 items-center gap-1">
        <div className="flex flex-1 justify-end">
          <div className="h-1.5 rounded-full bg-zinc-800" style={{ width: `${homePercent}%` }} />
        </div>
        <div className="flex flex-1 justify-start">
          <div className="h-1.5 rounded-full bg-zinc-300" style={{ width: `${100 - homePercent}%` }} />
        </div>
      </div>
    </div>
  );
};

interface MatchStatsProps {
  matchStats: MatchStatsData;
}

const MatchStats: FC<MatchStatsProps> = ({ matchStats }) => {
  return (
    <div className="flex w-78 shrink-0 flex-col gap-4.5 overflow-y-auto px-5.5 py-5">
      <div className="flex items-center justify-between">
        <span className="text-[15px] font-semibold tracking-[-0.01em] text-zinc-900">Match stats</span>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-zinc-900" />
            <span className="text-[11px] font-medium text-zinc-500">
              {matchStats.home.name.slice(0, 3).toUpperCase()}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-zinc-400" />
            <span className="text-[11px] font-medium text-zinc-500">
              {matchStats.away.name.slice(0, 3).toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[17px] font-semibold tabular-nums text-zinc-900">
            {matchStats.possession.home}%
          </span>
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-zinc-400">
            Possession
          </span>
          <span className="text-[17px] font-semibold tabular-nums text-zinc-400">
            {matchStats.possession.away}%
          </span>
        </div>
        <div className="flex h-2 items-center gap-0.75">
          <div
            className="h-full rounded-full bg-zinc-800"
            style={{ width: `${matchStats.possession.home}%` }}
          />
          <div className="h-full flex-1 rounded-full bg-zinc-300" />
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-zinc-100 pt-4">
        {matchStats.stats.map((stat) => (
          <StatRow key={stat.key} stat={stat} />
        ))}
      </div>

      {matchStats.goals.length > 0 && (
        <div className="flex flex-col gap-3 border-t border-zinc-100 pt-4.5">
          <span className="text-[13px] font-semibold tracking-[-0.01em] text-zinc-900">Goals</span>
          {matchStats.goals.map((goal, index) => (
            <div key={`${goal.minute}-${index}`} className="flex items-center gap-3">
              <span className="w-8.5 shrink-0 text-[12px] font-medium tabular-nums text-zinc-400">
                {goal.minute}&rsquo;
              </span>
              <span
                className={cn(
                  "size-1.75 shrink-0 rounded-sm",
                  goal.teamId === matchStats.home.teamId ? "bg-zinc-900" : "bg-zinc-400",
                )}
              />
              <span className="flex-1 truncate text-[13px] font-medium text-zinc-900">{goal.scorer}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MatchStats;
