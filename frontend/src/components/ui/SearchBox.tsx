import { useId, useState } from "react";
import { Button } from "./Button";

interface Props {
  label: string;
  placeholder?: string;
  initial?: string;
  onSearch: (value: string) => void;
}

export function SearchBox({ label, placeholder, initial = "", onSearch }: Props) {
  const id = useId();
  const [value, setValue] = useState(initial);
  return (
    <form
      role="search"
      className="flex w-full max-w-md gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(value.trim());
      }}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          setValue(e.target.value);
          if (e.target.value === "") onSearch("");
        }}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
      />
      <Button type="submit" variant="secondary">
        Найти
      </Button>
    </form>
  );
}
