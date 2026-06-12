"use client";

import { cn } from "@football-assistant/utilities/cn";
import { useQuery } from "@tanstack/react-query";
import { type FC } from "react";
import { orpc } from "../_utils/api-client";
import Pitch, { type VizType } from "./pitch";

const tabs: { id: VizType; label: string }[] = [
  { id: "pass-network", label: "Passing network" },
  { id: "shot-map", label: "Shots map" },
  { id: "player-actions", label: "Action map" },
];

interface LegendDotProps {
  className: string;
}

const LegendDot: FC<LegendDotProps> = ({ className }) => (
  <span className={cn("size-2.5 shrink-0 rounded-full", className)} />
);

interface PitchLegendProps {
  vizType: VizType;
  subject?: string;
}

const PitchLegend: FC<PitchLegendProps> = ({ vizType, subject }) => {
  if (vizType === "pass-network") {
    return (
      <div className="flex items-center gap-5 px-1 pt-3 text-[11.5px] text-zinc-500">
        <span className="flex items-center gap-2">
          <span className="flex items-end gap-0.75">
            <span className="size-2 rounded-full bg-zinc-900" />
            <span className="size-3.5 rounded-full bg-zinc-900" />
          </span>
          Touches
        </span>
        <span className="flex items-center gap-2">
          <span className="flex flex-col gap-0.75">
            <span className="h-1 w-4 rounded-full bg-zinc-300" />
            <span className="h-1 w-4 rounded-full bg-zinc-900" />
          </span>
          Pass volume
        </span>
        <span className="ml-auto text-zinc-400">Avg. positions · completed passes</span>
      </div>
    );
  }

  if (vizType === "shot-map") {
    return (
      <div className="flex items-center gap-4 px-1 pt-3 text-[11.5px] text-zinc-500">
        <span className="flex items-center gap-1.5">
          <LegendDot className="bg-zinc-900" />
          Goal
        </span>
        <span className="flex items-center gap-1.5">
          <LegendDot className="bg-zinc-500" />
          Saved
        </span>
        <span className="flex items-center gap-1.5">
          <LegendDot className="bg-zinc-300" />
          Blocked
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 shrink-0 rounded-full border border-zinc-400 bg-zinc-100" />
          Off target
        </span>
        <span className="ml-auto text-zinc-400">Size = xG</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4 px-1 pt-3 text-[11.5px] text-zinc-500">
      <span className="flex items-center gap-1.5">
        <span className="h-0.5 w-5 rounded-full bg-zinc-800" />
        Pass
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-0 w-5 border-t-2 border-dotted border-zinc-400" />
        Carry
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rotate-45 bg-zinc-400" />
        Duel / other
      </span>
      <span className="ml-auto truncate text-zinc-400">
        {subject ? `${subject} · all actions` : "All actions"}
      </span>
    </div>
  );
};

interface PitchPanelProps {
  activeTeamId: number;
  activeTeamName: string;
  vizType: VizType;
  onVizChange: (viz: VizType) => void;
}

const PitchPanel: FC<PitchPanelProps> = ({ activeTeamId, activeTeamName, vizType, onVizChange }) => {
  const passNetworkQuery = useQuery(
    orpc.visualizations.getPassNetwork.queryOptions({ input: { teamId: activeTeamId, minEdgeCount: 3 } }),
  );
  const shotMapQuery = useQuery(
    orpc.visualizations.getShotMap.queryOptions({ input: { teamId: activeTeamId } }),
  );

  // Action map focuses on the team's most-involved player (derived from the network).
  const subjectPlayer = passNetworkQuery.data?.nodes[0];
  const playerActionsQuery = useQuery({
    ...orpc.visualizations.getPlayerActions.queryOptions({
      input: { playerId: subjectPlayer?.playerId ?? 0 },
    }),
    enabled: vizType === "player-actions" && Boolean(subjectPlayer),
  });

  const isLoading =
    (vizType === "pass-network" && passNetworkQuery.isLoading) ||
    (vizType === "shot-map" && shotMapQuery.isLoading) ||
    (vizType === "player-actions" && (passNetworkQuery.isLoading || playerActionsQuery.isLoading));

  return (
    <div className="flex flex-1 flex-col gap-3.5 overflow-hidden px-5.5 py-4.5">
      <div className="flex shrink-0 items-center justify-between">
        <span className="text-[15px] font-semibold tracking-[-0.01em] text-zinc-900">Pitch view</span>
        <span className="text-[12px] font-medium text-zinc-900">{activeTeamName} ›</span>
      </div>

      <div className="flex shrink-0 items-center gap-0.75 rounded-[10px] bg-zinc-100 p-0.75">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onVizChange(tab.id)}
            className={cn(
              "flex-1 rounded-lg px-1.5 py-1.75 text-[12px]",
              vizType === tab.id
                ? "bg-white font-semibold text-zinc-900 shadow-[0_1px_2px_rgba(24,24,27,0.10)]"
                : "font-medium text-zinc-500",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <Pitch
          vizType={vizType}
          passNetwork={passNetworkQuery.data}
          shotMap={shotMapQuery.data}
          playerActions={playerActionsQuery.data}
        />
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-[14px] bg-zinc-100/70 text-[12px] text-zinc-400">
            Loading…
          </div>
        )}
      </div>

      <PitchLegend vizType={vizType} subject={subjectPlayer?.shortName} />
    </div>
  );
};

export default PitchPanel;
