import { GenericMenubarItem } from "@/components/generic-menubar";
import { RefreshCwIcon } from "lucide-react";

export function ReloadEnvironmentItem({ environmentFile, reload }: { environmentFile?: File; reload: (file: File | undefined, kind: "environment") => void }) {
  return <GenericMenubarItem onSelect={() => reload(environmentFile, "environment")}><RefreshCwIcon />Reload Environment</GenericMenubarItem>;
}
