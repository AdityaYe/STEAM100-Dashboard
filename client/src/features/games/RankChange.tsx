import type { Game } from "../../types/api";

interface Props {
  weekly: Game["weekly"];
}

/** movement in Steam's most played chart since last week */
const RankChange = ({ weekly }: Props) => {
  if (!weekly) return <>-</>;

  const { rank, lastRank } = weekly;
  const change = lastRank === null ? null : lastRank - rank;

  const [tone, text, description] =
    change === null
      ? ["up", "New", "New in the chart this week"]
      : change > 0
      ? ["up", `▲ ${change}`, `Up ${change} places this week`]
      : change < 0
      ? ["down", `▼ ${-change}`, `Down ${-change} places this week`]
      : ["same", "Steady", "Same place as last week"];

  return (
    <span
      className={`game-rank-change game-rank-change--${tone}`}
      title={description}
    >
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">{description}</span>
    </span>
  );
};

export default RankChange;
