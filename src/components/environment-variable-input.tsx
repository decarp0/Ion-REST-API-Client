import { useMemo, type InputHTMLAttributes } from "react";
import type { Environment } from "@/domain";
import { SuggestionInput } from "@/components/suggestion-input";

type EnvironmentVariableInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  environment?: Environment;
  onChange: (value: string) => void;
};

export function EnvironmentVariableInput({
  environment,
  ...props
}: EnvironmentVariableInputProps) {
  const suggestions = useMemo(
    () => [
      ...new Set([
        ...Object.keys(environment?.variables ?? {}),
        ...Object.keys(environment?.overrides ?? {}),
        ...Object.entries(environment?.variableMetadata ?? {})
          .filter(([, metadata]) => metadata.secret === true || metadata.secretRef === true)
          .map(([name]) => name),
      ]),
    ],
    [environment],
  );

  return <SuggestionInput {...props} suggestions={suggestions} mode="template" />;
}
