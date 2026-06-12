"use client";

import { useQuery } from "@tanstack/react-query";
import { type FC, useState } from "react";
import { orpc } from "../_utils/api-client";
import AnalysisColumn from "./analysis-column";
import type { VizType } from "./pitch";
import Sidebar from "./sidebar";
import SquadColumn from "./squad-column";

const MatchView: FC = () => {
  const matchQuery = useQuery(orpc.visualizations.getMatch.queryOptions());
  const matchStatsQuery = useQuery(orpc.visualizations.getMatchStats.queryOptions());

  const [activeTeamId, setActiveTeamId] = useState<number | null>(null);
  const [vizType, setVizType] = useState<VizType>("pass-network");

  if (matchQuery.isLoading) {
    return (
      <div className="flex h-screen items-center justify-center text-[13px] text-zinc-400">
        Loading match…
      </div>
    );
  }

  if (matchQuery.isError || !matchQuery.data) {
    return (
      <div className="flex h-screen items-center justify-center text-[13px] text-zinc-500">
        Couldn&rsquo;t load the match. Is the API running on :4000?
      </div>
    );
  }

  const match = matchQuery.data;
  const resolvedTeamId = activeTeamId ?? match.defaults.teamId;
  const activeTeam = match.teams.find((team) => team.id === resolvedTeamId) ?? match.teams[0];

  return (
    <main className="flex h-screen overflow-hidden bg-zinc-100">
      <Sidebar />

      <div className="flex flex-1 gap-3.5 py-3.5 pr-3.5">
        <SquadColumn match={match} activeTeamId={activeTeam.id} onTeamChange={setActiveTeamId} />
        <AnalysisColumn
          match={match}
          matchStats={matchStatsQuery.data}
          activeTeamId={activeTeam.id}
          activeTeamName={activeTeam.name}
          vizType={vizType}
          onVizChange={setVizType}
        />
      </div>
    </main>
  );
};

export default MatchView;
