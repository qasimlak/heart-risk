import { memo } from "react";

export interface IconArray100Props {
  highlightedCount: number;
  horizonYears: 10 | 30;
}

const INDICES = Array.from({ length: 100 }, (_, i) => i);

/**
 * Accessible 100-person icon array rendered as a single lightweight SVG grid
 * using the calm slate accent colour for highlighted estimates.
 */
export const IconArray100 = memo(function IconArray100({
  highlightedCount,
  horizonYears,
}: IconArray100Props) {
  const clampedCount = Math.max(0, Math.min(100, Math.round(highlightedCount)));
  const withoutEventCount = 100 - clampedCount;

  return (
    <div className="stack-sm">
      <div
        className="icon-array"
        role="img"
        aria-label={`Visual representation showing ${String(clampedCount)} out of 100 people estimated to experience a cardiovascular event over ${String(horizonYears)} years`}
      >
        <svg
          viewBox="0 0 200 260"
          className="icon-array__svg"
          aria-hidden="true"
        >
          {INDICES.map((index) => {
            const col = index % 10;
            const row = Math.floor(index / 10);
            const isHighlighted = index < clampedCount;
            return (
              <g
                key={index}
                transform={`translate(${String(col * 20 + 2)}, ${String(row * 26 + 1)})`}
                data-person-index={index}
                className={
                  isHighlighted
                    ? "icon-person icon-person--highlighted"
                    : "icon-person icon-person--baseline"
                }
              >
                <circle cx="8" cy="4.5" r="3" />
                <path d="M3 11.5C3 9.567 4.567 8 6.5 8h3C11.433 8 13 9.567 13 11.5V16h-2v6H5v-6H3v-4.5Z" />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="icon-legend tabular-nums">
        <span className="icon-legend__item">
          <span
            className="icon-swatch icon-swatch--highlighted"
            aria-hidden="true"
          />
          Estimated event ({clampedCount} in 100)
        </span>
        <span className="icon-legend__item">
          <span
            className="icon-swatch icon-swatch--baseline"
            aria-hidden="true"
          />
          Remaining ({withoutEventCount} in 100)
        </span>
      </div>
    </div>
  );
});
