import type { ComponentProps } from "react";
import { SuggestionInput } from "@/components/suggestion-input";

export function HeaderNameInput({
  value,
  onChange,
  ...props
}: Omit<ComponentProps<typeof SuggestionInput>, "suggestions">) {
  const suggestions = [
    "Accept",
    "Accept-Language",
    "Authorization",
    "Cache-Control",
    "Content-Type",
    "If-None-Match",
    "Origin",
    "Referer",
    "User-Agent",
    "X-API-Key",
    "X-Correlation-ID",
    "X-Request-ID",
  ];
  return (
    <SuggestionInput {...props} value={value} onChange={onChange} suggestions={suggestions} />
  );
}
