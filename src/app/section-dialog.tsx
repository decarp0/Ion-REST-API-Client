import { GenericButton } from "@/components/generic-button";
import { Input } from "@/components/ui/input";
import { GenericDialog } from "@/components/generic-dialog";

export function SectionDialog({
  section,
  onChange,
  onCancel,
  onConfirm,
}: {
  section: { name: string; section?: unknown };
  onChange: (name: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <GenericDialog
      open
      onOpenChange={(open) => !open && onCancel()}
      title={section.section ? "Rename Section" : "Name section"}
      footer={
        <>
          <GenericButton variant="secondary" onClick={onCancel}>Cancel</GenericButton>
          <GenericButton onClick={onConfirm}>{section.section ? "Rename Section" : "Create Section"}</GenericButton>
        </>
      }
    >
        <Input
          autoFocus
          aria-label="Section name"
          value={section.name}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") onConfirm();
            if (event.key === "Escape") onCancel();
          }}
        />
    </GenericDialog>
  );
}
