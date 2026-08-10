import { useRequestEditor } from "@/modules/requests/context";
import { Input } from "@/components/ui/input";

export function RequestEditorDocs() {
  const { draft, updateField } = useRequestEditor();
  return (
    <div className="grid gap-3">
      <label>
        Service
        <Input
          value={draft.service ?? ""}
          onChange={(event) => updateField("service", event.target.value)}
        />
      </label>
      <label>
        Domain
        <Input
          value={draft.domain ?? ""}
          onChange={(event) => updateField("domain", event.target.value)}
        />
      </label>
      <label>
        Resource
        <Input
          value={draft.resource ?? ""}
          onChange={(event) => updateField("resource", event.target.value)}
        />
      </label>
      <label>
        Folder
        <Input
          value={draft.folder ?? ""}
          onChange={(event) => updateField("folder", event.target.value)}
        />
      </label>
    </div>
  );
}
