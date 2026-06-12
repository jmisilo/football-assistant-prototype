/**
 * Type definitions for d3-soccer (v0.3.0)
 *
 * Hand-written types based on the library source:
 * https://github.com/probberechts/d3-soccer
 *
 * d3-soccer follows Mike Bostock's "reusable chart" convention: every chart is a
 * function that is applied to a d3 selection to render, and exposes getter/setter
 * methods. Each accessor returns the current value when called with no arguments,
 * or sets the value and returns the chart (for chaining) when called with one.
 */
declare module "d3-soccer" {
  import type { BaseType, Selection } from "d3-selection";
  import type { ScaleSequential } from "d3-scale";

  /** A d3 selection a chart can be rendered into (`chart(selection)`). */
  type AnySelection = Selection<BaseType, unknown, BaseType, unknown>;

  /** `[[left, top], [right, bottom]]` bounding box in pitch coordinates. */
  type Clip = [[number, number], [number, number]];

  /** Map of team identifier -> CSS color string. */
  type TeamColors = Record<string, string>;

  // ---------------------------------------------------------------------------
  // pitch
  // ---------------------------------------------------------------------------

  /**
   * A configured pitch. Render it by passing a selection (`pitch(g)`), and pass
   * the pitch itself to the overlay charts (`heatmap`, `actions`, ...).
   */
  interface Pitch {
    (selection: AnySelection): void;

    /** Overall height in px (default `300`). The width follows from the clip aspect ratio. */
    height(): number;
    height(height: number): Pitch;

    /** Computed render width in px. Getter only. */
    width(): number;

    /** Rotate the pitch 90° (default `false`). */
    rotate(): boolean;
    rotate(rotate: boolean): Pitch;

    /** Draw the direction-of-play arrow (default `false`). */
    showDirOfPlay(): boolean;
    showDirOfPlay(show: boolean): Pitch;

    /** Shade the middle third of the pitch (default `false`). */
    shadeMiddleThird(): boolean;
    shadeMiddleThird(shade: boolean): Pitch;

    /** Stroke width of the pitch markings (default `0.5`). */
    pitchStrokeWidth(): number;
    pitchStrokeWidth(width: number): Pitch;

    /** Goal rendering style: `"line"` (default), `"box"`, or a custom draw function. */
    goals(): "line" | "box" | ((selection: AnySelection) => void);
    goals(goals: "line" | "box" | ((selection: AnySelection) => void)): Pitch;

    /**
     * Visible region in pitch coordinates
     * (default `[[0, 0], [pitchLength, pitchWidth]]`).
     */
    clip(): Clip;
    clip(clip: Clip): Pitch;
  }

  export function pitch(): Pitch;

  // ---------------------------------------------------------------------------
  // heatmap
  // ---------------------------------------------------------------------------

  /** A heatmap cell: `[x, y]` lower-left corner plus a `value`, sized `dx`×`dy`. */
  interface HeatmapCell {
    x: number;
    y: number;
    dx: number;
    dy: number;
    value: number;
  }

  /** Rendered by `heatmap(pitch)` and applied to a selection bound to cell data. */
  interface Heatmap {
    (selection: AnySelection): void;

    /** Color scale mapping cell value -> color (default sequential Greens). */
    colorScale(): ScaleSequential<string>;
    colorScale(scale: ScaleSequential<string>): Heatmap;

    /** Currently selected `[x, y]` cell (default `[undefined, undefined]`). */
    selected(): [number | undefined, number | undefined];
    selected(selected: [number | undefined, number | undefined]): Heatmap;

    /** Enable hover/click interaction (default `false`). */
    enableInteraction(): boolean;
    enableInteraction(enable: boolean): Heatmap;

    /** Render the numeric value inside each cell (default `false`). */
    showValues(): boolean;
    showValues(show: boolean): Heatmap;

    /** Format a cell value for display (default identity). */
    valueFormatter(): (value: number) => string | number;
    valueFormatter(formatter: (value: number) => string | number): Heatmap;

    /** Font size for in-cell values given the cell height (default `(h) => h * 0.2 + "px"`). */
    valueFontSize(): (cellHeight: number) => string;
    valueFontSize(fontSize: (cellHeight: number) => string): Heatmap;

    /** Smoothly interpolate between cells instead of hard edges (default `false`). */
    interpolate(): boolean;
    interpolate(interpolate: boolean): Heatmap;

    /** CSS selector for the tooltip's parent element (default `"body"`). */
    parent_el(): string;
    parent_el(selector: string): Heatmap;

    /** Called when a cell is selected. */
    onSelect(): (x: number, y: number) => void;
    onSelect(handler: (x: number, y: number) => void): Heatmap;

    /** Called when the current cell is deselected. */
    onDeselect(): () => void;
    onDeselect(handler: () => void): Heatmap;
  }

  export function heatmap(pitch: Pitch): Heatmap;

  /** Turn a 2D `value[x][y]` array into a flat list of heatmap cells. */
  interface Grid {
    (data: number[][]): HeatmapCell[];
  }

  export function grid(): Grid;

  /** Bin an array of points into rectangular pitch cells. */
  interface RectBin<T = [number, number]> {
    (points: T[]): HeatmapCell[];

    /** x accessor (default `(d) => d[0]`). */
    x(): (d: T) => number;
    x(accessor: (d: T) => number): RectBin<T>;

    /** y accessor (default `(d) => d[1]`). */
    y(): (d: T) => number;
    y(accessor: (d: T) => number): RectBin<T>;

    /** Bin width in pitch units (default `0.1`). */
    dx(): number;
    dx(dx: number): RectBin<T>;

    /** Bin height in pitch units (default `0.1`). */
    dy(): number;
    dy(dy: number): RectBin<T>;
  }

  export function rectbin<T = [number, number]>(): RectBin<T>;

  // ---------------------------------------------------------------------------
  // actions
  // ---------------------------------------------------------------------------

  /** Renders SPADL action sequences. Created via `actions(pitch)`. */
  interface Actions {
    (selection: AnySelection): void;

    /** Show a tooltip on hover; pass `false` (default) or an `actionTooltip` instance. */
    showTooltip(): boolean | ActionTooltip;
    showTooltip(tooltip: boolean | ActionTooltip): Actions;

    /** Symbol scale factor (default `4`). */
    scale(): number;
    scale(scale: number): Actions;

    /** Allow dragging actions to reposition them (default `false`). */
    draggable(): boolean;
    draggable(draggable: boolean): Actions;

    /** Map of team id -> color (default `{}`). */
    teamColors(): TeamColors;
    teamColors(colors: TeamColors): Actions;

    /** Called after a draggable action is moved. */
    onUpdate(): (...args: unknown[]) => void;
    onUpdate(handler: (...args: unknown[]) => void): Actions;
  }

  export function actions(pitch: Pitch): Actions;

  // ---------------------------------------------------------------------------
  // actionsTable
  // ---------------------------------------------------------------------------

  /** Column header labels for the actions table. */
  interface ActionsTableColumns {
    symbol?: string;
    team_name?: string;
    player_name?: string;
    type_id?: string;
    result_id?: string;
  }

  /** Renders a table of actions. Applied to a selection bound to action data. */
  interface ActionsTable {
    (selection: AnySelection): void;

    /**
     * Column header labels (default
     * `{ symbol: "", team_name: "Team", player_name: "Player", type_id: "Type", result_id: "Result" }`).
     */
    tableColumns(): ActionsTableColumns;
    tableColumns(columns: ActionsTableColumns): ActionsTable;

    /** Action symbol scale factor (default `9`). */
    scale(): number;
    scale(scale: number): ActionsTable;

    /** Map of team id -> color (default `{}`). */
    teamColors(): TeamColors;
    teamColors(colors: TeamColors): ActionsTable;
  }

  export function actionsTable(): ActionsTable;

  // ---------------------------------------------------------------------------
  // actionTooltip
  // ---------------------------------------------------------------------------

  /** Tooltip used by `actions`. Initialize via `actionTooltip()(selection)`. */
  interface ActionTooltip {
    (selection: AnySelection): void;

    /** Show the tooltip for event `e` and datum `d`. Returns itself for chaining. */
    show(e: unknown, d: unknown): ActionTooltip;

    /** Hide the tooltip. Returns itself for chaining. */
    hide(): ActionTooltip;
  }

  export function actionTooltip(): ActionTooltip;

  // ---------------------------------------------------------------------------
  // scoreline
  // ---------------------------------------------------------------------------

  /** A team entry in the scoreline. */
  interface ScorelineTeam {
    label: string;
    color: string;
  }

  /** Renders a compact scoreboard (teams, score, clock). */
  interface Scoreline {
    (selection: AnySelection): void;

    /** Height in px (default `23`). */
    height(): number;
    height(height: number): Scoreline;

    /**
     * The two teams (default
     * `[{ label: "H", color: "#87CEEB" }, { label: "A", color: "#FDB913" }]`).
     */
    teams(): [ScorelineTeam, ScorelineTeam];
    teams(teams: [ScorelineTeam, ScorelineTeam]): Scoreline;

    /** `[home, away]` score (default `[0, 0]`). */
    score(): [number, number];
    score(score: [number, number]): Scoreline;

    /** Match clock in seconds (default `0`). */
    clock(): number;
    clock(clock: number): Scoreline;
  }

  export function scoreline(): Scoreline;

  // ---------------------------------------------------------------------------
  // header
  // ---------------------------------------------------------------------------

  /** Renders a heading/subheading with a circular image. */
  interface Header {
    (selection: AnySelection): void;

    /** Heading text. */
    hed(): string;
    hed(hed: string): Header;

    /** Subheading text. */
    subhed(): string;
    subhed(subhed: string): Header;

    /** Image URL. */
    img(): string;
    img(img: string): Header;
  }

  export function header(): Header;

  // ---------------------------------------------------------------------------
  // matchHeader
  // ---------------------------------------------------------------------------

  /** Renders a match scoreboard header with two team logos. */
  interface MatchHeader {
    (selection: AnySelection): void;

    /** Headline text (default `"Premier League"`). */
    hed(): string;
    hed(hed: string): MatchHeader;

    /** Home team logo URL. */
    logoHome(): string;
    logoHome(logo: string): MatchHeader;

    /** Away team logo URL. */
    logoAway(): string;
    logoAway(logo: string): MatchHeader;

    /** `[home, away]` score (default `[0, 0]`). */
    score(): [number, number];
    score(score: [number, number]): MatchHeader;
  }

  export function matchHeader(): MatchHeader;
}
