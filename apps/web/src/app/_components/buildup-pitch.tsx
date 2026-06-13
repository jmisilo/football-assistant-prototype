"use client";

import type { AskBuildup, AskBuildupAction } from "@football-assistant/schemas";
import { type FC } from "react";

// StatsBomb pitch is 120×80. Render vertically with the attack pointing up
// (x = 120 at the top goal line), so screenX = y, screenY = 120 − x.
const toScreen = (x: number, y: number): [number, number] => [y, 120 - x];

const GOAL_CENTER: [number, number] = [120, 40];

const MARKING = "#d4d4d8"; // zinc-300 — visible on the white pitch box
const PASS = "#27272a"; // zinc-800
const CARRY = "#a1a1aa"; // zinc-400
const SHOT = "#18181b"; // zinc-900

interface BuildupPitchProps {
  buildup: AskBuildup;
}

const ChainSegment: FC<{ action: AskBuildupAction; to: [number, number] }> = ({ action, to }) => {
  const [x1, y1] = toScreen(action.startX, action.startY);
  const [x2, y2] = toScreen(to[0], to[1]);
  const isCarry = action.type === "Carry";
  const isShot = action.type === "Shot";

  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={isCarry ? CARRY : isShot ? SHOT : PASS}
      strokeWidth={isShot ? 1.5 : isCarry ? 1 : 1.2}
      strokeLinecap="round"
      strokeDasharray={isCarry ? "1.6 1.8" : undefined}
      markerEnd={isCarry ? undefined : "url(#buildup-arrow)"}
    />
  );
};

const ChainNode: FC<{ action: AskBuildupAction }> = ({ action }) => {
  const [cx, cy] = toScreen(action.startX, action.startY);

  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={3.6} fill="#18181b" stroke="#ffffff" strokeWidth={0.7} />
      <text
        textAnchor="middle"
        dy="1.25"
        fill="#fafafa"
        fontSize="3.6"
        fontWeight={600}
        fontFamily="var(--font-inter-display), sans-serif"
      >
        {action.order}
      </text>
    </g>
  );
};

const BuildupPitch: FC<BuildupPitchProps> = ({ buildup }) => {
  const [goalX, goalY] = toScreen(GOAL_CENTER[0], GOAL_CENTER[1]);

  return (
    <div className="aspect-[90/132] w-44 shrink-0 overflow-hidden rounded-[14px] bg-white shadow-[0_1px_2px_rgba(24,24,27,0.05)]">
      <svg viewBox="-5 -6 90 132" preserveAspectRatio="xMidYMid meet" className="block size-full">
        <defs>
          <marker
            id="buildup-arrow"
            viewBox="0 -5 10 10"
            refX={8}
            refY={0}
            markerWidth={5}
            markerHeight={5}
            orient="auto"
          >
            <path d="M0,-4L8,0L0,4" fill={SHOT} />
          </marker>
        </defs>

        {/* Pitch markings */}
        <g fill="none" stroke={MARKING} strokeWidth={0.6}>
          <rect x={0} y={0} width={80} height={120} rx={1.5} />
          <line x1={0} y1={60} x2={80} y2={60} />
          <circle cx={40} cy={60} r={10} />
          <circle cx={40} cy={60} r={0.8} fill={MARKING} stroke="none" />
          {/* attacking third (top) */}
          <rect x={18} y={0} width={44} height={18} />
          <rect x={30} y={0} width={20} height={6} />
          <circle cx={40} cy={12} r={0.8} fill={MARKING} stroke="none" />
          <path d="M 32 18 A 10 10 0 0 0 48 18" />
          {/* own third (bottom) */}
          <rect x={18} y={102} width={44} height={18} />
          <rect x={30} y={114} width={20} height={6} />
          {/* goal mouth */}
          <rect x={36} y={-1.4} width={8} height={1.4} fill={MARKING} stroke="none" />
        </g>

        {/* Action chain (static) */}
        <g>
          {buildup.actions.map((action) => (
            <ChainSegment
              key={`seg-${action.order}`}
              action={action}
              to={action.type === "Shot" ? GOAL_CENTER : [action.endX, action.endY]}
            />
          ))}
          {buildup.actions.map((action) => (
            <ChainNode key={`node-${action.order}`} action={action} />
          ))}

          {/* Goal marker */}
          <g transform={`translate(${goalX} ${goalY})`}>
            <circle r={3.4} fill="none" stroke={SHOT} strokeWidth={0.7} />
            <circle r={1.5} fill={SHOT} />
          </g>
        </g>
      </svg>
    </div>
  );
};

export default BuildupPitch;
