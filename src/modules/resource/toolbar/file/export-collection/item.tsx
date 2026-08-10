import { GenericMenubarItem } from "@/components/generic-menubar";
import { ArchiveIcon } from "lucide-react";

export function ExportCollectionItem({ exportCollectionArchive, download }: { exportCollectionArchive: () => Promise<Blob>; download: (name: string, data: unknown) => void }) {
  return <GenericMenubarItem disabled onSelect={async () => download("collection.zip", await exportCollectionArchive())}><ArchiveIcon />Export Collection</GenericMenubarItem>;
}
