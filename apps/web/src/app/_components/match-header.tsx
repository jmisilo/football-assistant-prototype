import type { MatchData, MatchStatsData } from "@football-assistant/schemas";
import { type FC } from "react";
import TeamFlag from "./team-flag";

const formatKickOff = (date: string, season: string) => {
  const parsed = new Date(date);
  const formatted = Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  return `${season} · ${formatted}`;
};

interface MatchHeaderProps {
  match: MatchData;
  matchStats?: MatchStatsData;
}

const MatchHeader: FC<MatchHeaderProps> = ({ match, matchStats }) => {
  const xg = matchStats?.stats.find((stat) => stat.key === "xg");

  const { penaltyShootout } = match;
  const shootoutNote = penaltyShootout
    ? `${penaltyShootout.winnerTeamId === match.homeTeam.id ? match.homeTeam.name : match.awayTeam.name} won ${Math.max(penaltyShootout.home, penaltyShootout.away)}–${Math.min(penaltyShootout.home, penaltyShootout.away)} on penalties`
    : null;

  return (
    <div className="flex shrink-0 flex-col gap-4.5 px-6 py-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[12.5px]">
          <span className="font-semibold text-zinc-700">{match.competition}</span>
          <span className="text-zinc-400">
            · {formatKickOff(match.date, match.season)}
            {match.stadium ? ` · ${match.stadium}` : ""}
          </span>
        </div>
        <div className="flex items-center gap-1.5 rounded-md bg-zinc-100 px-2.5 py-1">
          <span className="size-1.25 rounded-full bg-zinc-500" />
          <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-zinc-600">
            Full time
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between px-2">
        <div className="flex flex-1 items-center gap-3.5">
          <TeamFlag
            name={match.homeTeam.name}
            className="size-14.5 shrink-0 rounded-2xl"
            fallbackClassName="bg-zinc-900 text-[22px] font-bold text-white"
          />
          <div className="flex flex-col">
            <span className="text-[21px] font-semibold tracking-[-0.01em] text-zinc-900">
              {match.homeTeam.name}
            </span>
            <span className="text-[12.5px] text-zinc-400">Home</span>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1 px-6">
          <div className="flex items-center gap-3.5">
            <span className="text-[58px] font-semibold leading-[58px] tracking-[-0.03em] tabular-nums text-zinc-900">
              {match.homeTeam.score}
            </span>
            <span className="text-[28px] font-light leading-[58px] text-zinc-300">:</span>
            <span className="text-[58px] font-semibold leading-[58px] tracking-[-0.03em] tabular-nums text-zinc-900">
              {match.awayTeam.score}
            </span>
          </div>
          {shootoutNote && (
            <span className="whitespace-nowrap rounded-md bg-zinc-100 px-2 py-0.5 text-[10.5px] font-semibold tracking-[0.01em] text-zinc-600">
              {shootoutNote}
            </span>
          )}
          {xg && (
            <span className="text-[11px] font-medium tabular-nums tracking-[0.04em] text-zinc-400">
              xG {xg.home.toFixed(1)} — {xg.away.toFixed(1)}
            </span>
          )}
        </div>

        <div className="flex flex-1 items-center justify-end gap-3.5">
          <div className="flex flex-col items-end">
            <span className="text-[21px] font-semibold tracking-[-0.01em] text-zinc-900">
              {match.awayTeam.name}
            </span>
            <span className="text-[12.5px] text-zinc-400">Away</span>
          </div>
          <TeamFlag
            name={match.awayTeam.name}
            className="size-14.5 shrink-0 rounded-2xl"
            fallbackClassName="bg-zinc-200 text-[22px] font-bold text-zinc-900"
          />
        </div>
      </div>
    </div>
  );
};

export default MatchHeader;
