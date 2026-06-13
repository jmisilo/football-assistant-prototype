"use client";

import type { AskWorkflowStep } from "@football-assistant/schemas";
import { AnimatePresence, motion } from "motion/react";
import { Brain, Check, LoaderCircle } from "lucide-react";
import { type FC, useEffect, useState } from "react";
import LoadingText from "./loading-text";

// Brief beat before the spinner resolves to a check, so the completion reads.
const CHECK_DELAY_MS = 200;

type DisplayedIcon = "brain" | "spinner" | "check";

const resolveIcon = (step: AskWorkflowStep): DisplayedIcon => {
  if (step.icon === "brain") return "brain";
  return step.status === "loading" ? "spinner" : "check";
};

const ICON_SIZE = 13;

interface StepIconProps {
  icon: DisplayedIcon;
}

const StepIcon: FC<StepIconProps> = ({ icon }) => {
  // scale 0.25 → 1, opacity 0 → 1, blur 4 → 0 (skill: contextual icon swap).
  const crossfade = {
    initial: { opacity: 0, scale: 0.25, filter: "blur(4px)" },
    animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
    exit: { opacity: 0, scale: 0.25, filter: "blur(4px)" },
    transition: { type: "spring" as const, duration: 0.3, bounce: 0 },
  };

  return (
    <span className="relative flex size-3.5 shrink-0 items-center justify-center text-zinc-500">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={icon} className="absolute" {...crossfade}>
          {icon === "spinner" ? (
            <LoaderCircle size={ICON_SIZE} strokeWidth={2} className="motion-safe:animate-spin" />
          ) : icon === "check" ? (
            <Check size={ICON_SIZE} strokeWidth={2.25} />
          ) : (
            <motion.span
              className="flex"
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
            >
              <Brain size={ICON_SIZE} strokeWidth={2} />
            </motion.span>
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

interface WorkflowStepRowProps {
  step: AskWorkflowStep;
}

const WorkflowStepRow: FC<WorkflowStepRowProps> = ({ step }) => {
  // Hold the spinner briefly before resolving to a check; other icon changes
  // (brain/spinner) apply immediately. `checkReady` only flips via the timeout,
  // so no synchronous setState happens inside the effect.
  const resolved = resolveIcon(step);
  const [checkReady, setCheckReady] = useState(resolved === "check");

  useEffect(() => {
    if (resolved !== "check") return;
    const timer = setTimeout(() => setCheckReady(true), CHECK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [resolved]);

  const shownIcon: DisplayedIcon = resolved === "check" && !checkReady ? "spinner" : resolved;
  const isTextLoading = step.status === "loading" || shownIcon === "spinner";

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="flex items-center gap-1.5"
    >
      <StepIcon icon={shownIcon} />
      <LoadingText active={isTextLoading} className="text-[11.5px] leading-none">
        {step.label}
      </LoadingText>
    </motion.div>
  );
};

export default WorkflowStepRow;
