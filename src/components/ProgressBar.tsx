import type { StatusCount } from "../lib";
import { totalOf } from "../lib";

export interface ProgressBarProps {
  status: StatusCount;
  mode: "block" | "page";
}

const COLORS: Record<keyof StatusCount, string> = {
  done: "#22c55e",
  now: "#3b82f6",
  later: "#9ca3af",
};

export function ProgressBar({ status, mode }: ProgressBarProps) {
  const total = totalOf(status);
  const segments: Array<keyof StatusCount> = ["done", "now", "later"];
  const percentDone = total === 0 ? 0 : Math.round((status.done / total) * 100);

  if (total === 0) {
    return (
      <span className="tdb-bar tdb-bar--empty" data-mode={mode}>
        <span className="tdb-bar__track" />
        <span className="tdb-bar__label">no tasks</span>
      </span>
    );
  }

  return (
    <span className="tdb-bar" data-mode={mode}>
      <span className="tdb-bar__track">
        {segments.map((seg) => {
          const count = status[seg];
          if (count === 0) return null;
          const width = (count / total) * 100;
          return (
            <span
              key={seg}
              className={`tdb-bar__seg tdb-bar__seg--${seg}`}
              style={{ width: `${width}%`, background: COLORS[seg] }}
              data-seg={seg}
              data-count={count}
              title={`${seg}: ${count}`}
            />
          );
        })}
      </span>
      <span className="tdb-bar__label tdb-bar__label--percent">{percentDone}%</span>
      <span className="tdb-bar__label tdb-bar__label--counts">
        {mode}: {status.done}/{total}
      </span>
    </span>
  );
}

export function NotFoundBar() {
  return (
    <span className="tdb-bar tdb-bar--missing">
      <span className="tdb-bar__label tdb-bar__label--error">
        Tracking target not found.
      </span>
    </span>
  );
}

export function NotDbBar() {
  return (
    <span className="tdb-bar tdb-bar--missing">
      <span className="tdb-bar__label tdb-bar__label--error">
        TODO Master (DB) requires a Logseq DB graph.
      </span>
    </span>
  );
}
