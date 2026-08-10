import type { Environment } from "@/domain";
import { GenericMenubarItem } from "@/components/generic-menubar";
import { DownloadIcon } from "lucide-react";

export function ExportEnvironmentItem({ environment, download }: { environment: Environment; download: (name: string, data: unknown) => void }) {
  return <GenericMenubarItem disabled onSelect={() => download(`${environment.name}.json`, environment)}><DownloadIcon />Export Environment</GenericMenubarItem>;
}
