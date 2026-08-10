import { SaveIcon } from "lucide-react";
import { GenericMenubarItem } from "@/components/generic-menubar";

interface SaveCollectionItemProps {
  collectionId: string;
  saveCollection: () => Promise<void>;
}

export function SaveCollectionItem({
  collectionId,
  saveCollection,
}: SaveCollectionItemProps) {
  return (
    <GenericMenubarItem
      disabled={!collectionId}
      onSelect={() => void saveCollection()}
    >
      <SaveIcon />Save Collection
    </GenericMenubarItem>
  );
}
