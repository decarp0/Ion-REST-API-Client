import { useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { Input } from "@/components/ui/input";

export interface SuggestionInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  suggestions: string[];
  onChange: (value: string) => void;
  mode?: "plain" | "template";
  suggestionListClassName?: string;
  renderSuggestion?: (value: string) => ReactNode;
}

export function SuggestionInput({
  suggestions: values,
  value,
  onChange,
  mode = "plain",
  suggestionListClassName,
  renderSuggestion,
  ...props
}: SuggestionInputProps) {
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [cursorPosition, setCursorPosition] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestions = [...new Set(values)].sort();
  const text = String(value ?? "");
  const cursor = Math.min(cursorPosition, text.length);
  const open = mode === "template" ? text.lastIndexOf("{{", cursor) : 0;
  const close = mode === "template" && open >= 0 ? text.indexOf("}}", open + 2) : -1;
  const insideTemplate = mode === "template" && open >= 0 &&
    (close < 0 || cursor <= close) &&
    !text.slice(open + 2, cursor).includes("{");
  const query = mode === "template"
    ? insideTemplate ? text.slice(open + 2, cursor).replaceAll("}", "").toLowerCase() : ""
    : text.toLowerCase();
  const filteredSuggestions = (mode === "plain" || insideTemplate)
    ? suggestions.filter((name) => name.toLowerCase().includes(query))
    : [];
  const showSuggestions = focused && filteredSuggestions.length > 0;

  const selectSuggestion = (name: string) => {
    if (mode === "plain") {
      onChange(name);
      setFocused(false);
      return;
    }
    const suffixStart = close >= 0 && cursor <= close ? close + 2 : cursor;
    const nextValue = `${text.slice(0, open)}{{${name}}}${text.slice(suffixStart)}`;
    onChange(nextValue);
    setFocused(false);
    requestAnimationFrame(() => {
      const nextCursor = open + name.length + 4;
      inputRef.current?.setSelectionRange(nextCursor, nextCursor);
      inputRef.current?.focus();
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions) {
      props.onKeyDown?.(event);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % filteredSuggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + filteredSuggestions.length) % filteredSuggestions.length);
    } else if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      selectSuggestion(filteredSuggestions[activeIndex]);
    } else if (event.key === "Escape") {
      setFocused(false);
    } else {
      props.onKeyDown?.(event);
    }
  };

  return (
    <div className="relative">
      <Input
        ref={inputRef}
        {...props}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setCursorPosition(event.target.selectionStart ?? event.target.value.length);
          setActiveIndex(0);
        }}
        onSelect={(event) => setCursorPosition(event.currentTarget.selectionStart ?? 0)}
        onFocus={(event) => {
          setFocused(true);
          setCursorPosition(event.currentTarget.selectionStart ?? text.length);
          props.onFocus?.(event);
        }}
        onBlur={(event) => {
          window.setTimeout(() => setFocused(false), 100);
          props.onBlur?.(event);
        }}
        onKeyDown={handleKeyDown}
      />
      {showSuggestions && (
        <div role="listbox" className={`absolute left-0 top-full z-50 mt-1 max-h-48 w-full overflow-auto rounded-md border border-slate-700 bg-slate-900 p-1 shadow-lg ${suggestionListClassName ?? ""}`}>
          {filteredSuggestions.map((name, index) => (
            <button
              key={name}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              className={`block w-full rounded px-2 py-1.5 text-left text-xs ${
                index === activeIndex ? "bg-slate-700 text-slate-100" : "text-slate-300 hover:bg-slate-800"
              }`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectSuggestion(name)}
            >
              {renderSuggestion ? renderSuggestion(name) : mode === "template" ? `{{${name}}}` : name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
