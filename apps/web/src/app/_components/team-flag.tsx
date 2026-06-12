import { cn } from "@football-assistant/utilities/cn";
import * as Flags from "country-flag-icons/react/3x2";
import { type FC } from "react";
import { getCountryCode, getCrestMark } from "../_utils/football";

type FlagComponent = FC<{ title?: string; className?: string; preserveAspectRatio?: string }>;

interface TeamFlagProps {
  name: string;
  /** Sizing/rounding for the wrapper box. */
  className?: string;
  /** Fallback crest letter sizing when no flag is available. */
  fallbackClassName?: string;
}

const TeamFlag: FC<TeamFlagProps> = ({ name, className, fallbackClassName }) => {
  const code = getCountryCode(name);
  const Flag = code ? (Flags as Record<string, FlagComponent>)[code] : undefined;

  if (!Flag) {
    return (
      <span className={cn("flex items-center justify-center", className, fallbackClassName)}>
        {getCrestMark(name)}
      </span>
    );
  }

  return (
    <span className={cn("overflow-hidden", className)}>
      <Flag title={name} preserveAspectRatio="xMidYMid slice" className="size-full" />
    </span>
  );
};

export default TeamFlag;
