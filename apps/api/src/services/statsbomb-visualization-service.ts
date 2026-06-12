import eventsJson from "@/data/statsbomb/events-3869685.json" with { type: "json" };
import lineupsJson from "@/data/statsbomb/lineups-3869685.json" with { type: "json" };
import matchesJson from "@/data/statsbomb/matches-3869685.json" with { type: "json" };
import type {
  StatsBombEvent,
  StatsBombLineupTeam,
  StatsBombMatch,
  StatsBombNamedRef,
} from "./statsbomb-types";

const MATCH_ID = 3869685;
const DEFAULT_PASS_EDGE_THRESHOLD = 3;
const PENALTY_SHOOTOUT_PERIOD = 5;
// Showcase focuses on France's maps and Mbappé's actions by default.
const SHOWCASE_TEAM_ID = 771;
const SHOWCASE_PLAYER_ID = 3009;

const events = eventsJson as StatsBombEvent[];
const lineups = lineupsJson as StatsBombLineupTeam[];
const matches = matchesJson as StatsBombMatch[];

type PlayerInfo = {
  id: number;
  name: string;
  shortName: string;
  jerseyNumber: number;
  teamId: number;
  teamName: string;
  position?: string;
  squadRole: "starter" | "bench";
  substitutionOnMinute?: number;
  substitutionOffMinute?: number;
};

const toMatchMinute = (timestamp: string | null | undefined) => {
  if (!timestamp) return undefined;

  const [minute] = timestamp.split(":");
  const parsedMinute = Number(minute);

  return Number.isFinite(parsedMinute) ? parsedMinute + 1 : undefined;
};

const playersById = new Map<number, PlayerInfo>(
  lineups.flatMap((team) =>
    team.lineup.map((player) => [
      player.player_id,
      {
        id: player.player_id,
        name: player.player_name,
        shortName: player.player_nickname ?? player.player_name,
        jerseyNumber: player.jersey_number,
        teamId: team.team_id,
        teamName: team.team_name,
        position: player.positions[0]?.position,
        squadRole: player.positions.some((position) => position.start_reason === "Starting XI")
          ? "starter"
          : "bench",
        substitutionOnMinute: toMatchMinute(
          player.positions.find((position) => position.start_reason?.startsWith("Substitution - On"))
            ?.from,
        ),
        substitutionOffMinute: toMatchMinute(
          player.positions.find((position) => position.end_reason?.startsWith("Substitution - Off"))?.to,
        ),
      },
    ]),
  ),
);

const match = matches.find((item) => item.match_id === MATCH_ID);

const coachByTeamId = new Map<number, string>();
if (match) {
  const homeCoach = match.home_team.managers?.[0]?.name;
  const awayCoach = match.away_team.managers?.[0]?.name;
  if (homeCoach) coachByTeamId.set(match.home_team.home_team_id, homeCoach);
  if (awayCoach) coachByTeamId.set(match.away_team.away_team_id, awayCoach);
}

/** Tally penalty shootout goals (period 5) and resolve the winner, if any. */
const getPenaltyShootout = () => {
  if (!match) return undefined;

  const tally = new Map<number, number>([
    [match.home_team.home_team_id, 0],
    [match.away_team.away_team_id, 0],
  ]);

  for (const event of events) {
    if (event.period !== PENALTY_SHOOTOUT_PERIOD) continue;
    if (event.type.name !== "Shot" || event.shot?.outcome?.name !== "Goal" || !event.team) continue;

    tally.set(event.team.id, (tally.get(event.team.id) ?? 0) + 1);
  }

  const home = tally.get(match.home_team.home_team_id) ?? 0;
  const away = tally.get(match.away_team.away_team_id) ?? 0;

  if (home === 0 && away === 0) return undefined;

  return {
    home,
    away,
    winnerTeamId: home >= away ? match.home_team.home_team_id : match.away_team.away_team_id,
  };
};

const getPlayer = (id: number, fallbackName?: string): PlayerInfo => {
  return (
    playersById.get(id) ?? {
      id,
      name: fallbackName ?? `Player ${id}`,
      shortName: fallbackName ?? `Player ${id}`,
      jerseyNumber: 0,
      teamId: 0,
      teamName: "Unknown",
      squadRole: "bench",
    }
  );
};

const isCompletedPass = (event: StatsBombEvent) => {
  return event.type.name === "Pass" && event.pass?.recipient && !event.pass.outcome;
};

const round = (value: number, precision = 2) => Number(value.toFixed(precision));

const getOutcomeName = (ref: StatsBombNamedRef | undefined) => ref?.name ?? "Unknown";

const SHOTS_ON_TARGET_OUTCOMES = new Set(["Goal", "Saved", "Saved to Post"]);

const getOutfieldLine = (position?: string): "def" | "mid" | "fwd" | null => {
  if (!position) return null;

  const lower = position.toLowerCase();

  if (lower.includes("goalkeeper")) return null;
  if (lower.includes("back")) return "def";
  if (lower.includes("midfield")) return "mid";
  if (lower.includes("wing") || lower.includes("forward") || lower.includes("striker")) {
    return "fwd";
  }

  return "mid";
};

const computeFormation = (players: PlayerInfo[]) => {
  const lines = { def: 0, mid: 0, fwd: 0 };

  for (const player of players) {
    if (player.squadRole !== "starter") continue;

    const line = getOutfieldLine(player.position);

    if (line) lines[line] += 1;
  }

  if (lines.def + lines.mid + lines.fwd === 0) return undefined;

  return `${lines.def}-${lines.mid}-${lines.fwd}`;
};

export class StatsBombVisualizationService {
  static getMatch() {
    if (!match) {
      throw new Error(`Match ${MATCH_ID} was not found in vendored StatsBomb data.`);
    }

    return {
      id: match.match_id,
      date: match.match_date,
      kickOff: match.kick_off,
      competition: match.competition.competition_name,
      season: match.season.season_name,
      stadium: match.stadium?.name,
      homeTeam: {
        id: match.home_team.home_team_id,
        name: match.home_team.home_team_name,
        score: match.home_score,
      },
      awayTeam: {
        id: match.away_team.away_team_id,
        name: match.away_team.away_team_name,
        score: match.away_score,
      },
      teams: lineups.map((team) => {
        const players = team.lineup
          .map((player) => getPlayer(player.player_id, player.player_name))
          .sort((a, b) => a.jerseyNumber - b.jerseyNumber);

        return {
          id: team.team_id,
          name: team.team_name,
          coach: coachByTeamId.get(team.team_id),
          formation: computeFormation(players),
          players,
        };
      }),
      penaltyShootout: getPenaltyShootout(),
      defaults: {
        teamId: SHOWCASE_TEAM_ID,
        playerId: SHOWCASE_PLAYER_ID,
      },
    };
  }

  static getMatchStats() {
    if (!match) {
      throw new Error(`Match ${MATCH_ID} was not found in vendored StatsBomb data.`);
    }

    const teamIds = [match.home_team.home_team_id, match.away_team.away_team_id];

    const perTeam = new Map(
      teamIds.map((id) => [
        id,
        { possession: 0, shots: 0, shotsOnTarget: 0, xg: 0, passes: 0, passesCompleted: 0, corners: 0 },
      ]),
    );

    type Goal = { minute: number; scorer: string; teamId: number };
    const goals: Goal[] = [];

    for (const event of events) {
      // The penalty shootout (period 5) is not part of match stats or the goal timeline.
      if (event.period >= PENALTY_SHOOTOUT_PERIOD) continue;

      const possessionTeamStats = event.possession_team && perTeam.get(event.possession_team.id);
      if (possessionTeamStats) possessionTeamStats.possession += 1;

      const teamStats = event.team && perTeam.get(event.team.id);
      if (!teamStats) continue;

      if (event.type.name === "Pass") {
        teamStats.passes += 1;
        if (!event.pass?.outcome) teamStats.passesCompleted += 1;
        if (event.pass?.type?.name === "Corner") teamStats.corners += 1;
      }

      if (event.type.name === "Shot") {
        teamStats.shots += 1;
        teamStats.xg += event.shot?.statsbomb_xg ?? 0;

        const outcome = event.shot?.outcome?.name;
        if (outcome && SHOTS_ON_TARGET_OUTCOMES.has(outcome)) teamStats.shotsOnTarget += 1;
        if (outcome === "Goal" && event.team) {
          goals.push({
            minute: event.minute,
            scorer: getPlayer(event.player?.id ?? 0, event.player?.name).shortName,
            teamId: event.team.id,
          });
        }
      }
    }

    const home = perTeam.get(match.home_team.home_team_id)!;
    const away = perTeam.get(match.away_team.away_team_id)!;

    const possessionTotal = home.possession + away.possession || 1;
    const accuracy = (team: typeof home) =>
      team.passes === 0 ? 0 : round((team.passesCompleted / team.passes) * 100, 0);

    const stats = [
      { key: "shots", label: "Shots", home: home.shots, away: away.shots, format: "int" as const },
      {
        key: "shotsOnTarget",
        label: "Shots on target",
        home: home.shotsOnTarget,
        away: away.shotsOnTarget,
        format: "int" as const,
      },
      {
        key: "xg",
        label: "Expected goals (xG)",
        home: round(home.xg, 2),
        away: round(away.xg, 2),
        format: "decimal" as const,
      },
      { key: "passes", label: "Passes", home: home.passes, away: away.passes, format: "int" as const },
      {
        key: "passAccuracy",
        label: "Pass accuracy",
        home: accuracy(home),
        away: accuracy(away),
        format: "percent" as const,
      },
      { key: "corners", label: "Corners", home: home.corners, away: away.corners, format: "int" as const },
    ];

    return {
      home: {
        teamId: match.home_team.home_team_id,
        name: match.home_team.home_team_name,
        score: match.home_score,
      },
      away: {
        teamId: match.away_team.away_team_id,
        name: match.away_team.away_team_name,
        score: match.away_score,
      },
      possession: {
        home: round((home.possession / possessionTotal) * 100, 0),
        away: round((away.possession / possessionTotal) * 100, 0),
      },
      stats,
      goals: goals.sort((a, b) => a.minute - b.minute),
    };
  }

  static getPassNetwork({ teamId, minEdgeCount = DEFAULT_PASS_EDGE_THRESHOLD }: {
    teamId: number;
    minEdgeCount?: number;
  }) {
    const nodeAccumulator = new Map<
      number,
      { playerId: number; name: string; shortName: string; jerseyNumber: number; passCount: number; xTotal: number; yTotal: number }
    >();
    const edgeAccumulator = new Map<string, { from: number; to: number; count: number }>();

    for (const event of events) {
      if (event.team?.id !== teamId || !event.player || !event.location || !isCompletedPass(event)) {
        continue;
      }

      const recipient = event.pass?.recipient;

      if (!recipient) {
        continue;
      }

      const passer = getPlayer(event.player.id, event.player.name);
      const node = nodeAccumulator.get(passer.id) ?? {
        playerId: passer.id,
        name: passer.name,
        shortName: passer.shortName,
        jerseyNumber: passer.jerseyNumber,
        passCount: 0,
        xTotal: 0,
        yTotal: 0,
      };

      node.passCount += 1;
      node.xTotal += event.location[0];
      node.yTotal += event.location[1];
      nodeAccumulator.set(passer.id, node);

      const edgeKey = `${passer.id}:${recipient.id}`;
      const edge = edgeAccumulator.get(edgeKey) ?? {
        from: passer.id,
        to: recipient.id,
        count: 0,
      };
      edge.count += 1;
      edgeAccumulator.set(edgeKey, edge);
    }

    const nodes = [...nodeAccumulator.values()]
      .map((node) => ({
        playerId: node.playerId,
        name: node.name,
        shortName: node.shortName,
        jerseyNumber: node.jerseyNumber,
        x: round(node.xTotal / node.passCount),
        y: round(node.yTotal / node.passCount),
        passCount: node.passCount,
      }))
      .sort((a, b) => b.passCount - a.passCount);
    const nodeIds = new Set(nodes.map((node) => node.playerId));
    const edges = [...edgeAccumulator.values()]
      .filter((edge) => edge.count >= minEdgeCount && nodeIds.has(edge.from) && nodeIds.has(edge.to))
      .sort((a, b) => b.count - a.count);

    return {
      teamId,
      minEdgeCount,
      nodes,
      edges,
      summary: {
        completedPasses: nodes.reduce((total, node) => total + node.passCount, 0),
        visibleEdges: edges.length,
        mostInvolvedPlayer: nodes[0] ?? null,
      },
    };
  }

  static getShotMap({ teamId }: { teamId: number }) {
    const shots = events
      .filter((event) => event.team?.id === teamId && event.type.name === "Shot" && event.location)
      .map((event) => {
        const player = getPlayer(event.player?.id ?? 0, event.player?.name);

        return {
          id: event.id,
          playerId: player.id,
          playerName: player.name,
          playerShortName: player.shortName,
          x: event.location?.[0] ?? 0,
          y: event.location?.[1] ?? 0,
          xg: round(event.shot?.statsbomb_xg ?? 0, 4),
          outcome: getOutcomeName(event.shot?.outcome),
          minute: event.minute,
          bodyPart: getOutcomeName(event.shot?.body_part),
        };
      })
      .sort((a, b) => a.minute - b.minute);

    return {
      teamId,
      shots,
      summary: {
        shots: shots.length,
        goals: shots.filter((shot) => shot.outcome === "Goal").length,
        totalXg: round(
          shots.reduce((total, shot) => total + shot.xg, 0),
          3,
        ),
        topXgShot: [...shots].sort((a, b) => b.xg - a.xg)[0] ?? null,
      },
    };
  }

  static getPlayerActions({ playerId }: { playerId: number }) {
    const actionTypes = new Set([
      "Pass",
      "Carry",
      "Shot",
      "Dribble",
      "Duel",
      "Pressure",
      "Interception",
      "Tackle",
      "Ball Recovery",
      "Dispossessed",
    ]);

    const player = getPlayer(playerId);
    const actions = events
      .filter((event) => event.player?.id === playerId && event.location && actionTypes.has(event.type.name))
      .map((event) => {
        const endLocation = event.pass?.end_location ?? event.carry?.end_location;
        const outcome =
          event.type.name === "Pass"
            ? event.pass?.outcome?.name ?? "Complete"
            : event.shot?.outcome?.name ??
              event.dribble?.outcome?.name ??
              event.duel?.outcome?.name ??
              event.interception?.outcome?.name;

        return {
          id: event.id,
          type: event.type.name,
          x: event.location?.[0] ?? 0,
          y: event.location?.[1] ?? 0,
          endX: endLocation?.[0],
          endY: endLocation?.[1],
          outcome,
          minute: event.minute,
          period: event.period,
        };
      })
      .sort((a, b) => a.minute - b.minute);

    const countsByType = actions.reduce<Record<string, number>>((acc, action) => {
      acc[action.type] = (acc[action.type] ?? 0) + 1;
      return acc;
    }, {});

    return {
      player,
      actions,
      summary: {
        actions: actions.length,
        countsByType,
        completedPasses: actions.filter((action) => action.type === "Pass" && action.outcome === "Complete")
          .length,
        shots: actions.filter((action) => action.type === "Shot").length,
      },
    };
  }
}
