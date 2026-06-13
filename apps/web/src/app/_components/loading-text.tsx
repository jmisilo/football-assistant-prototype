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
  const running = active || amountOfDots > 0;

  useEffect(() => {
    if (!running) return;

    const timer = setTimeout(() => {
      setAmountOfDots((prev) => {
        if (prev < totalAmountOfDots) return prev + 1;
        return 0;
      });
    }, ANIMATION_INTERVAL_DURATION);

    return () => clearTimeout(timer);
  }, [running, amountOfDots, totalAmountOfDots]);

  return (
    <span className={cn("relative inline-flex font-medium text-zinc-500", className)}>
      <span>{children}</span>
      <span aria-hidden className="tracking-wide">
        {Array.from({ length: totalAmountOfDots }).map((_, index) => (
          <span
            key={`reserved-dot-${index}`}
            className={cn({ "opacity-0": !running || index >= amountOfDots })}
          >
            .
          </span>
        ))}
      </span>

      <AnimatePresence initial={false}>
        {running && (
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
            {children}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
};

export default LoadingText;
