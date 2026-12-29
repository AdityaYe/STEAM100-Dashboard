import {
  Check,
  Clock,
  Minus,
  X,
} from "lucide-react";

import { getVerdict, type VerdictTone } from "../../lib/verdict";
import type { StoreFacts } from "../../types/api";

interface Props {
  game: StoreFacts;
  compact?: boolean;
  className?: string;
}

export const VerdictToneIcon = ({
  tone,
  size = 13,
}: {
  tone: VerdictTone;
  size?: number;
}) => {
  switch (tone) {
    case "good":
      return <Check size={size} aria-hidden="true" />;
    case "wait":
      return <Clock size={size} aria-hidden="true" />;
    case "bad":
      return <X size={size} aria-hidden="true" />;
    case "neutral":
      return <Minus size={size} aria-hidden="true" />;
  }
};

const VerdictBadge = ({
  game,
  compact = false,
  className = "",
}: Props) => {
  const verdict = getVerdict(game);
  const iconSize = compact ? 11 : 13;

  return (
    <span
      className={`discover-verdict discover-verdict--${verdict.tone}${
        compact ? " discover-verdict--compact" : ""
      }${className ? ` ${className}` : ""}`}
      title={verdict.reasons.join(". ")}
    >
      <VerdictToneIcon tone={verdict.tone} size={iconSize} />
      <span>{verdict.label}</span>
    </span>
  );
};

export default VerdictBadge;
