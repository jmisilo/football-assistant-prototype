"use client";

import type { PassNetworkData, PlayerActionsData, ShotMapData } from "@football-assistant/schemas";
import * as d3 from "d3";
import * as d3Soccer from "d3-soccer";
import { type FC, useEffect, useRef } from "react";

export type VizType = "pass-network" | "shot-map" | "player-actions";

type PitchPoint = (x: number, y: number) => [number, number];

type SoccerPitch = {
  (selection: d3.Selection<HTMLDivElement, unknown, null, undefined>): void;
  height(value: number): SoccerPitch;
  width(): number;
  clip(value: [[number, number], [number, number]]): SoccerPitch;
  goals(value: "line" | "box"): SoccerPitch;
  pitchStrokeWidth(value: number): SoccerPitch;
  rotate(value: boolean): SoccerPitch;
  showDirOfPlay(value: boolean): SoccerPitch;
};

const pitchFactory = () => {
  const candidate =
    (d3Soccer as { pitch?: () => SoccerPitch }).pitch ??
    (d3 as unknown as { pitch: () => SoccerPitch }).pitch;

  return candidate();
};

// Monochrome zinc shot encoding: darker + ringed = more decisive outcome.
const shotStyle = (outcome: string): { fill: string; stroke: string } => {
  if (outcome === "Goal") return { fill: "#18181b", stroke: "#18181b" };
  if (outcome === "Saved") return { fill: "#71717a", stroke: "#71717a" };
  if (outcome === "Blocked") return { fill: "#d4d4d8", stroke: "#a1a1aa" };
  return { fill: "#f4f4f5", stroke: "#a1a1aa" };
};

const drawPassNetwork = (
  marks: d3.Selection<SVGGElement, unknown, null, undefined>,
  data: PassNetworkData,
  toPitchPoint: PitchPoint,
) => {
  const nodesById = new Map(data.nodes.map((node) => [node.playerId, node]));
  const maxPasses = d3.max(data.nodes, (node) => node.passCount) ?? 1;
  const maxEdge = d3.max(data.edges, (edge) => edge.count) ?? 1;
  const radius = d3.scaleSqrt().domain([1, maxPasses]).range([1.9, 5]);
  // Stronger connections read as blacker (not wider): constant width, varying opacity.
  const strength = d3
    .scaleLinear()
    .domain([data.minEdgeCount, maxEdge])
    .range([0.12, 0.95])
    .clamp(true);

  marks
    .append("g")
    .selectAll("line")
    .data(data.edges)
    .join("line")
    .attr(
      "x1",
      (edge) => toPitchPoint(nodesById.get(edge.from)?.x ?? 0, nodesById.get(edge.from)?.y ?? 0)[0],
    )
    .attr(
      "y1",
      (edge) => toPitchPoint(nodesById.get(edge.from)?.x ?? 0, nodesById.get(edge.from)?.y ?? 0)[1],
    )
    .attr(
      "x2",
      (edge) => toPitchPoint(nodesById.get(edge.to)?.x ?? 0, nodesById.get(edge.to)?.y ?? 0)[0],
    )
    .attr(
      "y2",
      (edge) => toPitchPoint(nodesById.get(edge.to)?.x ?? 0, nodesById.get(edge.to)?.y ?? 0)[1],
    )
    .attr("stroke", "#18181b")
    .attr("stroke-width", 0.7)
    .attr("stroke-opacity", (edge) => strength(edge.count))
    .attr("stroke-linecap", "round");

  const node = marks
    .append("g")
    .selectAll("g")
    .data(data.nodes)
    .join("g")
    .attr("transform", (item) => {
      const [x, y] = toPitchPoint(item.x, item.y);
      return `translate(${x},${y})`;
    });

  node
    .append("circle")
    .attr("r", (item) => radius(item.passCount))
    .attr("fill", "#18181b")
    .attr("stroke", "#f4f4f5")
    .attr("stroke-width", 0.7);

  node
    .append("text")
    .attr("text-anchor", "middle")
    .attr("dy", 0.9)
    .attr("fill", "#fafafa")
    .attr("font-size", 2.3)
    .attr("font-weight", 600)
    .text((item) => item.jerseyNumber);

  node.append("title").text((item) => `${item.name}: ${item.passCount} completed passes`);
};

const drawShotMap = (
  marks: d3.Selection<SVGGElement, unknown, null, undefined>,
  data: ShotMapData,
  toPitchPoint: PitchPoint,
) => {
  const size = d3.scaleSqrt().domain([0, 0.4]).range([1.4, 5.2]);

  marks
    .append("g")
    .selectAll("circle")
    .data(data.shots)
    .join("circle")
    .attr("cx", (shot) => toPitchPoint(shot.x, shot.y)[0])
    .attr("cy", (shot) => toPitchPoint(shot.x, shot.y)[1])
    .attr("r", (shot) => size(shot.xg))
    .attr("fill", (shot) => shotStyle(shot.outcome).fill)
    .attr("fill-opacity", 0.9)
    .attr("stroke", (shot) => shotStyle(shot.outcome).stroke)
    .attr("stroke-width", (shot) => (shot.outcome === "Goal" ? 0.9 : 0.5))
    .append("title")
    .text(
      (shot) =>
        `${shot.minute}' ${shot.playerShortName} — ${shot.outcome}. xG ${shot.xg.toFixed(3)} · ${shot.bodyPart}`,
    );
};

const drawPlayerActions = (
  marks: d3.Selection<SVGGElement, unknown, null, undefined>,
  data: PlayerActionsData,
  toPitchPoint: PitchPoint,
) => {
  const lineActions = data.actions.filter((a) => a.endX !== undefined && a.endY !== undefined);
  const pointActions = data.actions.filter((a) => a.endX === undefined || a.endY === undefined);

  marks
    .append("g")
    .selectAll("line")
    .data(lineActions)
    .join("line")
    .attr("x1", (a) => toPitchPoint(a.x, a.y)[0])
    .attr("y1", (a) => toPitchPoint(a.x, a.y)[1])
    .attr("x2", (a) => toPitchPoint(a.endX ?? a.x, a.endY ?? a.y)[0])
    .attr("y2", (a) => toPitchPoint(a.endX ?? a.x, a.endY ?? a.y)[1])
    .attr("stroke", (a) => (a.type === "Carry" ? "#a1a1aa" : "#27272a"))
    .attr("stroke-width", (a) => (a.type === "Carry" ? 0.6 : 0.55))
    .attr("stroke-dasharray", (a) => {
      if (a.type === "Carry") return "0.8 1.2";
      return a.outcome === "Complete" ? null : "1.5 1.1";
    })
    .attr("stroke-opacity", 0.7)
    .attr("marker-end", (a) => (a.type === "Pass" ? "url(#fa-arrow)" : null))
    .append("title")
    .text((a) => `${a.minute}' ${a.type} — ${a.outcome ?? "no outcome"}`);

  const point = marks
    .append("g")
    .selectAll("g")
    .data(pointActions)
    .join("g")
    .attr("transform", (a) => {
      const [x, y] = toPitchPoint(a.x, a.y);
      return `translate(${x},${y})`;
    });

  point
    .append("path")
    .attr("d", (a) => {
      if (a.type === "Shot") return d3.symbol(d3.symbolStar, 16)() ?? "";
      if (a.type === "Pressure") return d3.symbol(d3.symbolTriangle, 11)() ?? "";
      return d3.symbol(d3.symbolDiamond, 11)() ?? "";
    })
    .attr("fill", (a) =>
      a.type === "Shot" ? "#18181b" : a.type === "Pressure" ? "#71717a" : "#a1a1aa",
    )
    .attr("stroke", "#f4f4f5")
    .attr("stroke-width", 0.35)
    .attr("fill-opacity", 0.92);

  point.append("title").text((a) => `${a.minute}' ${a.type} — ${a.outcome ?? "no outcome"}`);
};

const drawPitch = (
  container: HTMLDivElement,
  vizType: VizType,
  data: { passNetwork?: PassNetworkData; shotMap?: ShotMapData; playerActions?: PlayerActionsData },
) => {
  const root = d3.select(container);
  root.selectAll("*").remove();

  const bounds = container.getBoundingClientRect();
  const height = Math.max(420, Math.min(620, bounds.height || bounds.width * (105 / 68)));
  const pitch = pitchFactory()
    .clip([
      [0, 0],
      [105, 68],
    ])
    .height(height)
    .goals("box")
    .pitchStrokeWidth(0.3)
    .rotate(true)
    .showDirOfPlay(false);

  root.call(pitch);

  const svg = root.select<SVGSVGElement>("svg");
  const verticalWidth = height * (68 / 105);
  const fieldX = d3.scaleLinear().domain([0, 120]).range([0, 105]);
  const fieldY = d3.scaleLinear().domain([0, 80]).range([0, 68]);
  const toPitchPoint: PitchPoint = (eventX, eventY) => [fieldY(eventY), 105 - fieldX(eventX)];

  svg
    .attr("width", verticalWidth)
    .attr("height", height)
    .attr("viewBox", "-2 -2 72 109")
    .attr("preserveAspectRatio", "xMidYMid meet")
    .classed("football-pitch-svg", true)
    .style("width", "100%")
    .style("height", "100%");

  svg
    .selectAll<SVGElement, unknown>("path,line,rect,circle,ellipse")
    .attr("vector-effect", "non-scaling-stroke")
    .attr("stroke", "#52525b")
    .attr("stroke-opacity", 0.9)
    .attr("fill", "none");

  const defs = svg.append("defs");
  defs
    .append("marker")
    .attr("id", "fa-arrow")
    .attr("viewBox", "0 -5 10 10")
    .attr("refX", 9)
    .attr("refY", 0)
    .attr("markerWidth", 4)
    .attr("markerHeight", 4)
    .attr("orient", "auto")
    .append("path")
    .attr("d", "M0,-5L10,0L0,5")
    .attr("fill", "#27272a");

  const marks = svg.append("g").attr("class", "fa-marks");

  if (vizType === "pass-network" && data.passNetwork)
    drawPassNetwork(marks, data.passNetwork, toPitchPoint);
  if (vizType === "shot-map" && data.shotMap) drawShotMap(marks, data.shotMap, toPitchPoint);
  if (vizType === "player-actions" && data.playerActions)
    drawPlayerActions(marks, data.playerActions, toPitchPoint);
};

interface PitchProps {
  vizType: VizType;
  passNetwork?: PassNetworkData;
  shotMap?: ShotMapData;
  playerActions?: PlayerActionsData;
}

const Pitch: FC<PitchProps> = ({ vizType, passNetwork, shotMap, playerActions }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;

    const render = () => drawPitch(container, vizType, { passNetwork, shotMap, playerActions });
    render();

    const resizeObserver = new ResizeObserver(render);
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, [vizType, passNetwork, shotMap, playerActions]);

  return (
    <div
      ref={ref}
      className="flex h-[566px] w-full items-center justify-center overflow-hidden rounded-[14px] bg-zinc-100"
    />
  );
};

export default Pitch;
