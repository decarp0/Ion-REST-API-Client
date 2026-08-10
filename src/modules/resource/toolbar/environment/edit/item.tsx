import { GenericMenubarItem } from "@/components/generic-menubar";
import { PencilIcon } from "lucide-react";

export function EditEnvironmentItem({
  setActiveView,
}: {
  setActiveView: (view: "request" | "environment") => void;
}) {
  return (
    <GenericMenubarItem onSelect={() => setActiveView("environment")}>
      <PencilIcon />
      Edit Environments
    </GenericMenubarItem>
  );
}
