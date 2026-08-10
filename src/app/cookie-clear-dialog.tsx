import { GenericButton } from "@/components/generic-button";
import { GenericDialog } from "@/components/generic-dialog";

export function CookieClearDialog({
  open,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <GenericDialog
      open={open}
      onOpenChange={(nextOpen) => !nextOpen && onCancel()}
      title="Clear all cookies?"
      description="This removes every session cookie for the active Collection and Environment."
      footer={
        <>
          <GenericButton variant="secondary" onClick={onCancel}>Cancel</GenericButton>
          <GenericButton onClick={onConfirm}>Clear cookies</GenericButton>
        </>
      }
    />
  );
}
