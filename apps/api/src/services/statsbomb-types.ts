export type StatsBombNamedRef = {
  id: number;
  name: string;
};

export type StatsBombEvent = {
  id: string;
  index: number;
  period: number;
  timestamp: string;
  minute: number;
  second: number;
  type: StatsBombNamedRef;
  team?: StatsBombNamedRef;
  possession_team?: StatsBombNamedRef;
  play_pattern?: StatsBombNamedRef;
  player?: StatsBombNamedRef;
  location?: [number, number];
  pass?: {
    recipient?: StatsBombNamedRef;
    end_location?: [number, number];
    outcome?: StatsBombNamedRef;
    type?: StatsBombNamedRef;
  };
  carry?: {
    end_location?: [number, number];
  };
  shot?: {
    statsbomb_xg?: number;
    outcome?: StatsBombNamedRef;
    body_part?: StatsBombNamedRef;
  };
  dribble?: {
    outcome?: StatsBombNamedRef;
  };
  duel?: {
    outcome?: StatsBombNamedRef;
    type?: StatsBombNamedRef;
  };
  interception?: {
    outcome?: StatsBombNamedRef;
  };
};

export type StatsBombLineupTeam = {
  team_id: number;
  team_name: string;
  lineup: {
    player_id: number;
    player_name: string;
    player_nickname?: string | null;
    jersey_number: number;
    positions: {
      position_id: number;
      position: string;
      from: string;
      to: string | null;
      start_reason?: string;
      end_reason?: string;
    }[];
  }[];
};

export type StatsBombMatch = {
  match_id: number;
  match_date: string;
  kick_off: string;
  competition: {
    competition_name: string;
  };
  season: {
    season_name: string;
  };
  home_team: {
    home_team_id: number;
    home_team_name: string;
    managers?: { name: string }[];
  };
  away_team: {
    away_team_id: number;
    away_team_name: string;
    managers?: { name: string }[];
  };
  home_score: number;
  away_score: number;
  stadium?: {
    name: string;
  };
};
