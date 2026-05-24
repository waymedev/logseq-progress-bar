import type { TodoBlock, TodoBucket } from "../lib";

interface TodoItemProps {
  todo: TodoBlock;
  onToggle: (uuid: string) => Promise<void> | void;
  onJump: (uuid: string) => Promise<void> | void;
}

const BUCKET_CLASS: Record<TodoBucket, string> = {
  done: "tdb-item--done",
  now: "tdb-item--now",
  later: "tdb-item--later",
};

export function TodoItem({ todo, onToggle, onJump }: TodoItemProps) {
  const bucketClass = todo.bucket ? BUCKET_CLASS[todo.bucket] : "";
  return (
    <li className={`tdb-item ${bucketClass}`.trim()}>
      <input
        type="checkbox"
        className="tdb-item__check"
        checked={todo.bucket === "done"}
        onChange={() => void onToggle(todo.uuid)}
        aria-label={`Toggle status (current: ${todo.statusTitle ?? "unset"})`}
      />
      <button
        type="button"
        className="tdb-item__body"
        onClick={() => void onJump(todo.uuid)}
        title="Click to jump to block"
      >
        <span className="tdb-item__status" data-bucket={todo.bucket ?? "later"}>
          {todo.statusTitle ?? "Todo"}
        </span>
        <span className="tdb-item__title">{todo.title || "(empty)"}</span>
        {todo.page?.name ? (
          <span className="tdb-item__page">{todo.page.name}</span>
        ) : null}
      </button>
    </li>
  );
}
