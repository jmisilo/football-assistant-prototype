"use client";

import { cn } from "@football-assistant/utilities/cn";
import { AnimatePresence, motion } from "motion/react";
import { type FC, useEffect, useState } from "react";

const ANIMATION_INTERVAL_DURATION = 750; // ms

interface LoadingTextProps {
  children: string;
  active?: boolean;
  totalAmountOfDots?: number;
  className?: string;
}

/** Stable label with a gradient sweep overlay while work is in progress. */
const LoadingText: FC<LoadingTextProps> = ({
  children,
  active = true,
  totalAmountOfDots = 3,
  className,
}) => {
  const [amountOfDots, setAmountOfDots] = useState(0);

  useEffect(() => {
    if (!active) return;

    const interval = setInterval(() => {
      setAmountOfDots((prev) => (prev < totalAmountOfDots ? prev + 1 : 0));
    }, ANIMATION_INTERVAL_DURATION);

    return () => clearInterval(interval);
  }, [active, totalAmountOfDots]);

  const dots = Array.from({ length: totalAmountOfDots }).map((_, index) => (
    <span
      key={`dot-${index}`}
      className={cn("tracking-wide", { "opacity-0": index >= amountOfDots })}
    >
      .
    </span>
  ));

  return (
    <span className={cn("relative inline-flex font-medium text-zinc-500", className)}>
      <span>{children}</span>
      <span aria-hidden className="tracking-wide opacity-0">
        {".".repeat(totalAmountOfDots)}
      </span>

      <AnimatePresence initial={false}>
        {active && (
          <motion.span
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="animated-gradient-text absolute left-0 top-0 whitespace-nowrap"
            style={{
              animationDuration: `${2 * ANIMATION_INTERVAL_DURATION * (totalAmountOfDots + 1)}ms`,
            }}
          >
            <span>{children}</span>
            {dots}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
};

export default LoadingText;
