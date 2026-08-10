import { XIcon } from "lucide-react";
import { GenericMenubarItem } from "@/components/generic-menubar";

export function CloseCollectionItem({
  collectionId,
  closeCollection,
}: {
  collectionId: string;
  closeCollection: () => void;
}) {
  return (
    <GenericMenubarItem disabled={!collectionId} onSelect={closeCollection}>
      <XIcon />Close Collection
    </GenericMenubarItem>
  );
}
