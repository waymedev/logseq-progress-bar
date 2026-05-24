import { useState } from "react";

interface NewTodoInputProps {
  onSubmit: (content: string) => Promise<void>;
}

export function NewTodoInput({ onSubmit }: NewTodoInputProps) {
  const [value, setValue] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async () => {
    const v = value.trim();
    if (!v || pending) return;
    setPending(true);
    try {
      await onSubmit(v);
      setValue("");
    } finally {
      setPending(false);
    }
  };

  return (
    <form
      className="tdb-new"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <input
        className="tdb-new__input"
        type="text"
        placeholder="New todo (Enter to add — saves to today's journal)"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        disabled={pending}
      />
      <button
        type="submit"
        className="tdb-new__btn"
        disabled={pending || value.trim().length === 0}
      >
        Add
      </button>
    </form>
  );
}
