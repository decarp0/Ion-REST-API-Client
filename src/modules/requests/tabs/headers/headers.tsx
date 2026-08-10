import { useRequestEditor } from "@/modules/requests/context";
import { GenericButton } from "@/components/generic-button";
import { EnvironmentVariableInput } from "@/components/environment-variable-input";
import { HeaderNameInput } from "@/components/header-name-input";
import { Checkbox } from "@/components/ui/checkbox";

export function RequestEditorHeaders() {
  const { draft, environment, updateHeader, addHeader, removeHeader } = useRequestEditor();
  const headers = draft.headers;
  return (
    <div className="grid gap-3">
      {headers?.length ? (
        <table className="w-full text-sm"><thead className="text-left text-xs uppercase text-slate-400"><tr><th className="p-2">Name</th><th className="p-2">Value</th><th className="p-2">Active</th><th /></tr></thead><tbody>{headers.map((header, index) => <tr key={`header-${index}`} className="border-t border-slate-800"><td className="p-2"><HeaderNameInput aria-label={`Header ${index + 1} name`} value={header.name} onChange={(value) => updateHeader(index, "name", value)} /></td><td className="p-2"><EnvironmentVariableInput environment={environment} aria-label={`Header ${index + 1} value`} value={header.value} onChange={(value) => updateHeader(index, "value", value)} /></td><td className="p-2"><div className="flex items-center justify-center"><Checkbox aria-label={`Activate header ${index + 1}`} checked={header.active !== false} onCheckedChange={(checked) => updateHeader(index, "active", checked)} /></div></td><td className="p-2"><GenericButton variant="secondary" onClick={() => removeHeader(index)}>Remove</GenericButton></td></tr>)}</tbody></table>
      ) : (
        <div className="rounded-md border border-dashed border-slate-700 px-3 py-4 text-center text-xs text-slate-400">
          No headers added
        </div>
      )}
      <GenericButton variant="secondary" onClick={addHeader}>Add header</GenericButton>
    </div>
  );
}
