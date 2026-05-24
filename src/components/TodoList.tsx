import type { TodoBlock } from "../lib";
import { TodoItem } from "./TodoItem";

interface TodoListProps {
  todos: TodoBlock[];
  onToggle: (uuid: string) => Promise<void> | void;
  onJump: (uuid: string) => Promise<void> | void;
}

export function TodoList({ todos, onToggle, onJump }: TodoListProps) {
  return (
    <ul className="tdb-list">
      {todos.map((t) => (
        <TodoItem key={t.uuid} todo={t} onToggle={onToggle} onJump={onJump} />
      ))}
    </ul>
  );
}
