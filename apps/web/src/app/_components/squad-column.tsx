import type { MatchData } from "@football-assistant/schemas";
import { cn } from "@football-assistant/utilities/cn";
import { type FC } from "react";
import { getInitials, getPositionAbbreviation, getPositionLabel } from "../_utils/football";
import TeamFlag from "./team-flag";

type Team = MatchData["teams"][number];
type Player = Team["players"][number];

interface TeamToggleButtonProps {
  team: Team;
  isActive: boolean;
  onClick: () => void;
}

const TeamToggleButton: FC<TeamToggleButtonProps> = ({ team, isActive, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "flex flex-1 items-center justify-center gap-2 rounded-lg px-2.5 py-2 text-[13px]",
      isActive
        ? "bg-white font-semibold text-zinc-900 shadow-[0_1px_2px_rgba(24,24,27,0.08)]"
        : "font-medium text-zinc-500",
    )}
  >
    <TeamFlag
      name={team.name}
      className="size-4 shrink-0 rounded-[3px]"
      fallbackClassName={cn(
        "text-[9px] font-bold",
        isActive ? "bg-zinc-900 text-white" : "bg-zinc-300 text-zinc-600",
      )}
    />
    {team.name}
  </button>
);

interface PlayerRowProps {
  player: Player;
}

const PlayerRow: FC<PlayerRowProps> = ({ player }) => (
  <div className="flex items-center gap-3 rounded-[10px] px-2 py-1.5">
    <span className="w-5.5 shrink-0 text-center text-[13px] font-medium tabular-nums text-zinc-400">
      {player.jerseyNumber}
    </span>
    <span className="flex size-7.5 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[11px] font-semibold text-zinc-500">
      {getInitials(player.shortName)}
    </span>
    <div className="flex min-w-0 flex-1 flex-col">
      <span className="truncate text-[14px] font-medium text-zinc-900">{player.shortName}</span>
      <span className="truncate text-[11.5px] text-zinc-400">{getPositionLabel(player.position)}</span>
    </div>
    <span className="flex w-9.5 shrink-0 items-center justify-center rounded-md bg-zinc-100 py-0.75 text-[11px] font-medium text-zinc-500">
      {getPositionAbbreviation(player.position)}
    </span>
  </div>
);

interface BenchChipProps {
  player: Player;
}

const BenchChip: FC<BenchChipProps> = ({ player }) => (
  <div className="flex items-center gap-2 rounded-[9px] bg-zinc-50 px-2 py-1.5">
    <span className="w-4.5 shrink-0 text-center text-[11px] font-medium tabular-nums text-zinc-400">
      {player.jerseyNumber}
    </span>
    <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-zinc-700">
      {player.shortName}
    </span>
    <span className="shrink-0 text-[10px] font-medium text-zinc-400">
      {getPositionAbbreviation(player.position)}
    </span>
  </div>
);

interface SquadColumnProps {
  match: MatchData;
  activeTeamId: number;
  onTeamChange: (teamId: number) => void;
}

const SquadColumn: FC<SquadColumnProps> = ({ match, activeTeamId, onTeamChange }) => {
  const teams = [...match.teams].sort((a, b) =>
    a.id === match.homeTeam.id ? -1 : b.id === match.homeTeam.id ? 1 : 0,
  );
  const activeTeam = match.teams.find((team) => team.id === activeTeamId) ?? match.teams[0];
  const starters = activeTeam.players.filter((player) => player.squadRole === "starter");
  const bench = activeTeam.players.filter((player) => player.squadRole === "bench");
  const coach = activeTeam.coach ?? "—";

  return (
    <div className="flex w-100 shrink-0 flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_1px_3px_rgba(24,24,27,0.04),0_12px_32px_rgba(24,24,27,0.06)]">
      <div className="flex shrink-0 flex-col gap-3.5 px-5 pb-4 pt-5">
        <div className="flex items-center justify-between">
          <span className="text-[18px] font-semibold tracking-[-0.01em] text-zinc-900">Squads</span>
          {activeTeam.formation && (
            <span className="rounded-lg bg-zinc-100 px-2.5 py-1.25 text-[12px] font-medium tabular-nums text-zinc-700">
              {activeTeam.formation}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-[11px] bg-zinc-100 p-1">
          {teams.map((team) => (
            <TeamToggleButton
              key={team.id}
              team={team}
              isActive={team.id === activeTeam.id}
              onClick={() => onTeamChange(team.id)}
            />
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-4">
        <div className="flex items-center justify-between px-2 pb-2.5 pt-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-400">
            Starting XI
          </span>
          <span className="text-[11px] font-medium tabular-nums text-zinc-400">{starters.length}</span>
        </div>

        {starters.map((player) => (
          <PlayerRow key={player.id} player={player} />
        ))}

        <div className="mt-1.5 flex flex-col gap-2 border-t border-zinc-100 px-2 pb-1.5 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-400">
              Bench
            </span>
            <span className="text-[11px] font-medium tabular-nums text-zinc-400">{bench.length}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {bench.map((player) => (
              <BenchChip key={player.id} player={player} />
            ))}
          </div>
        </div>

        <div className="mt-2 flex items-center gap-3 border-t border-zinc-100 px-2 pb-1 pt-3">
          <div className="flex size-8.5 shrink-0 items-center justify-center rounded-[9px] bg-zinc-900 text-[11px] font-semibold text-white">
            {getInitials(coach)}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[14px] font-medium text-zinc-900">{coach}</span>
            <span className="text-[11.5px] text-zinc-400">Head coach</span>
          </div>
          <span className="shrink-0 rounded-md bg-zinc-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-500">
            Coach
          </span>
        </div>
      </div>
    </div>
  );
};

export default SquadColumn;
