import { GenericMenubarItem } from "@/components/generic-menubar";
import { RefreshCwIcon } from "lucide-react";

export function ReloadCollectionItem({ collectionFile, reload }: { collectionFile?: File; reload: (file: File | undefined, kind: "collection") => void }) {
  return <GenericMenubarItem onSelect={() => reload(collectionFile, "collection")}><RefreshCwIcon />Reload Collection</GenericMenubarItem>;
}
