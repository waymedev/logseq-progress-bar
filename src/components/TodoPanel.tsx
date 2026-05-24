import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createTodo,
  isDbGraph,
  listTodos,
  toggleTodoStatus,
  type TodoBlock,
  type TodoBucket,
} from "../lib";
import { getDefaultBucketFilter, onSettingsChanged } from "../settings";
import { FilterBar, type FilterValue } from "./FilterBar";
import { NewTodoInput } from "./NewTodoInput";
import { TodoList } from "./TodoList";

declare const logseq: any;

interface State {
  loading: boolean;
  onDb: boolean | null;
  todos: TodoBlock[];
  filter: FilterValue;
  err: string | null;
}

const BUCKETS_FOR: Record<FilterValue, TodoBucket[] | undefined> = {
  all: undefined,
  open: ["later", "now"],
  later: ["later"],
  now: ["now"],
  done: ["done"],
};

export function TodoPanel({ onClose }: { onClose: () => void }) {
  const [state, setState] = useState<State>(() => ({
    loading: true,
    onDb: null,
    todos: [],
    filter: getDefaultBucketFilter() as FilterValue,
    err: null,
  }));

  const refresh = useCallback(async (filter: FilterValue) => {
    setState((s) => ({ ...s, loading: true, err: null }));
    try {
      const onDb = await isDbGraph();
      if (!onDb) {
        setState((s) => ({ ...s, loading: false, onDb: false, todos: [] }));
        return;
      }
      const todos = await listTodos({ buckets: BUCKETS_FOR[filter] });
      setState((s) => ({
        ...s,
        loading: false,
        onDb: true,
        todos,
        err: null,
      }));
    } catch (err) {
      setState((s) => ({
        ...s,
        loading: false,
        err: err instanceof Error ? err.message : String(err),
      }));
    }
  }, []);

  useEffect(() => {
    void refresh(state.filter);
  }, [refresh, state.filter]);

  useEffect(() => {
    let cancelled = false;
    const onDbChange = () => {
      if (!cancelled) void refresh(state.filter);
    };
    try {
      logseq?.DB?.onChanged?.(onDbChange);
    } catch {
      // ignore
    }
    onSettingsChanged((next) => {
      if (next?.defaultBucketFilter) {
        setState((s) => ({ ...s, filter: next.defaultBucketFilter as FilterValue }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [refresh, state.filter]);

  const onToggle = useCallback(
    async (uuid: string) => {
      const next = await toggleTodoStatus(uuid);
      if (next) void refresh(state.filter);
    },
    [refresh, state.filter],
  );

  const onJump = useCallback(async (uuid: string) => {
    try {
      await logseq?.Editor?.scrollToBlockInPage?.(undefined, uuid);
    } catch {
      try {
        await logseq?.App?.pushState?.("page", { name: uuid });
      } catch {
        // best effort
      }
    }
  }, []);

  const onCreate = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      const block = await createTodo(trimmed);
      if (block) void refresh(state.filter);
    },
    [refresh, state.filter],
  );

  const visibleCounts = useMemo(() => {
    const counts: Record<TodoBucket, number> = { later: 0, now: 0, done: 0 };
    for (const t of state.todos) {
      if (t.bucket) counts[t.bucket]! += 1;
    }
    return counts;
  }, [state.todos]);

  if (state.onDb === false) {
    return (
      <div className="tdb-panel tdb-panel--error">
        <header className="tdb-panel__header">
          <h2>TODO Master (DB)</h2>
          <button type="button" onClick={onClose}>
            ✕
          </button>
        </header>
        <p className="tdb-panel__warning">
          This plugin only works on Logseq DB graphs. Switch to a DB graph, or
          install the original <code>logseq-plugin-todo-master</code> for file
          graphs.
        </p>
      </div>
    );
  }

  return (
    <div className="tdb-panel">
      <header className="tdb-panel__header">
        <h2>Todo</h2>
        <button type="button" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </header>

      <NewTodoInput onSubmit={onCreate} />

      <FilterBar
        value={state.filter}
        counts={visibleCounts}
        onChange={(filter) => setState((s) => ({ ...s, filter }))}
      />

      {state.err ? (
        <p className="tdb-panel__warning">Error: {state.err}</p>
      ) : null}

      {state.loading ? (
        <p className="tdb-panel__hint">Loading…</p>
      ) : state.todos.length === 0 ? (
        <p className="tdb-panel__hint">No todos match the current filter.</p>
      ) : (
        <TodoList todos={state.todos} onToggle={onToggle} onJump={onJump} />
      )}
    </div>
  );
}
