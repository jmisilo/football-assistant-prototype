import type { MatchData, MatchStatsData } from "@football-assistant/schemas";
import { type FC } from "react";
import AskBar from "./ask-bar";
import MatchHeader from "./match-header";
import MatchStats from "./match-stats";
import type { VizType } from "./pitch";
import PitchPanel from "./pitch-panel";

interface AnalysisColumnProps {
  match: MatchData;
  matchStats?: MatchStatsData;
  activeTeamId: number;
  activeTeamName: string;
  vizType: VizType;
  onVizChange: (viz: VizType) => void;
}

const AnalysisColumn: FC<AnalysisColumnProps> = ({
  match,
  matchStats,
  activeTeamId,
  activeTeamName,
  vizType,
  onVizChange,
}) => {
  return (
    <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_1px_3px_rgba(24,24,27,0.04),0_12px_32px_rgba(24,24,27,0.06)]">
      <MatchHeader match={match} matchStats={matchStats} />

      <div className="flex min-h-0 flex-1 flex-row">
        {matchStats && <MatchStats matchStats={matchStats} />}
        <div className="flex min-w-0 flex-1 border-l border-zinc-100">
          <PitchPanel
            activeTeamId={activeTeamId}
            activeTeamName={activeTeamName}
            vizType={vizType}
            onVizChange={onVizChange}
          />
        </div>
      </div>

      <AskBar />
    </div>
  );
};

export default AnalysisColumn;
