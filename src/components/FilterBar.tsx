import type { TodoBucket } from "../lib";

export type FilterValue = "all" | "open" | "later" | "now" | "done";

const LABELS: Record<FilterValue, string> = {
  all: "All",
  open: "Open",
  later: "Later",
  now: "Now",
  done: "Done",
};

const ORDER: FilterValue[] = ["open", "later", "now", "done", "all"];

interface FilterBarProps {
  value: FilterValue;
  counts: Record<TodoBucket, number>;
  onChange: (next: FilterValue) => void;
}

export function FilterBar({ value, counts, onChange }: FilterBarProps) {
  return (
    <nav className="tdb-filter" aria-label="Filter todos">
      {ORDER.map((v) => {
        const active = v === value;
        const count =
          v === "all"
            ? counts.later + counts.now + counts.done
            : v === "open"
              ? counts.later + counts.now
              : counts[v as TodoBucket];
        return (
          <button
            key={v}
            type="button"
            className={
              active ? "tdb-filter__btn tdb-filter__btn--active" : "tdb-filter__btn"
            }
            aria-pressed={active}
            onClick={() => onChange(v)}
          >
            {LABELS[v]}
            {value === v ? ` (${count})` : ""}
          </button>
        );
      })}
    </nav>
  );
}
