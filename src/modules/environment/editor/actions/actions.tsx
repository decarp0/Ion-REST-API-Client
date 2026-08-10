import { GenericButton } from "@/components/generic-button";
import { SaveIcon, Trash2Icon } from "lucide-react";

export function Actions({
  save,
  deleteEnvironment,
}: {
  save: () => void;
  deleteEnvironment: () => void;
}) {
  return (
    <div className="flex justify-end gap-2">
      <GenericButton variant="secondary" icon={<Trash2Icon />} onClick={deleteEnvironment}>
        Delete
      </GenericButton>
      <GenericButton icon={<SaveIcon />} onClick={save}>
        Save
      </GenericButton>
    </div>
  );
}
