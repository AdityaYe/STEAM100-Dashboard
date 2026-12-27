import { memo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import type { GameHistoryItem } from "../../types/api";

type Props = {
  data: GameHistoryItem[];
  color: string;
  title: string;
};

const chartMargin = {
  top: 10,
  right: 10,
  left: -10,
  bottom: 10,
};

const axisTick = {
  fill: "var(--text-secondary)",
  fontSize: 10,
};

const compactNumber = new Intl.NumberFormat("en", {
  notation: "compact",
});

const tooltipStyle = {
  background: "var(--panel)",
  border: "1px solid var(--border)",
  color: "var(--text-primary)",
};

const SingleMetricChart =({
  data,
  color,
  title,
}: Props) => {
  return (
    <div className="p-4 rounded-xl chart-container">
      <div className="w-full h-full">
        <ResponsiveContainer
          width="100%"
          height="100%"
        >
          <LineChart
            data={data}
            margin={chartMargin}
          >
            <XAxis
              dataKey="date"
              hide
            />

            <YAxis
              stroke="var(--text-secondary)"
              tick={axisTick}
              tickFormatter={(value: number) =>
                compactNumber.format(value)
              }
            />

            <Tooltip
              labelFormatter={(date) =>
                new Date(
                  String(date)
                ).toLocaleDateString()
              }
              formatter={(value) =>
                Number(value).toLocaleString()
              }
              contentStyle={
                tooltipStyle
              }
            />

            <Line
              type="monotone"
              dataKey="ccu"
              name="Players"
              stroke={color}
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>

        <div className="chart-label">
          {title.toUpperCase()}
        </div>
      </div>
    </div>
  );
};

export default memo(SingleMetricChart);