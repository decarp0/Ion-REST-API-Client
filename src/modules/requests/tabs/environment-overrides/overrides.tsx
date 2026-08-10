import { Textarea } from "@/components/ui/textarea";
import { useRequestEditor } from "@/modules/requests/context";

export function RequestEditorEnvironmentOverrides() {
  const { environment, updateEnvironmentOverrides } = useRequestEditor();
  return (
    <label>
      Environment overrides
      <Textarea
        disabled={!environment}
        placeholder={environment ? "name=value" : "Create or select an Environment first"}
        value={Object.entries(environment?.overrides ?? {}).map(([name, value]) => `${name}=${value}`).join("\n")}
        onChange={(event) => updateEnvironmentOverrides(event.target.value)}
      />
    </label>
  );
}
