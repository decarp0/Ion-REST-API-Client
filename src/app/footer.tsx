import { ThemeToggle } from "@/components/theme-toggle";
import { SelectEnvironmentItem } from "@/modules/resource/toolbar/environment/select/item";
import type { Environment } from "@/domain";

export function AppFooter({
  message,
  collectionName,
  environment,
  environments,
  selectEnvironment,
}: {
  message: string;
  collectionName: string;
  environment?: Environment;
  environments: Environment[];
  selectEnvironment: (name: string) => void;
}) {
  return (
    <footer className="sticky bottom-0 z-10 flex shrink-0 items-center justify-between gap-3 border-t border-border bg-background/95 px-2 py-1 text-xs text-muted-foreground backdrop-blur">
      <span className="min-w-0 truncate">
        {message || (environment ? `Active: ${collectionName} / ${environment.name}` : `Active: ${collectionName} / no Environment`)}
      </span>
      <div className="flex items-center gap-2">
        {environments.length > 0 && (
          <SelectEnvironmentItem
            name={environment?.name}
            environments={environments}
            selectEnvironment={selectEnvironment}
            compact
          />
        )}
        <ThemeToggle />
      </div>
    </footer>
  );
}
