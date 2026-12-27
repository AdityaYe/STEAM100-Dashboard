import { memo } from "react";

import type { GameHistoryItem } from "../../types/api";

interface Props {
  data: GameHistoryItem[];
}

const Sparkline = ({ data }: Props) => {
  const values = data.map((item) => item.ccu);
  const max = Math.max(...values);
  const min = Math.min(...values);

  const points =
    values.length > 1 && max !== min
      ? values
          .map((value, index) => {
            const x = (index / (values.length - 1)) * 100;
            const y = 90 - ((value - min) / (max - min)) * 80;

            return `${x},${y}`;
          })
          .join(" ")
      : // no variation to plot yet: draw a flat line
        "0,50 100,50";

  return (
    <div className="sparkline-container">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polyline
          points={points}
          fill="none"
          stroke="var(--sparkline-color)"
          strokeWidth="8"
          strokeOpacity="0.2"
          vectorEffect="non-scaling-stroke"
        />

        <polyline
          points={points}
          fill="none"
          stroke="var(--sparkline-color)"
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
};

export default memo(Sparkline);
