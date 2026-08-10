import { useRequestEditor, type RequestEditorParameterKind } from "@/modules/requests/context";
import { GenericButton } from "@/components/generic-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { EnvironmentVariableInput } from "@/components/environment-variable-input";
import { PlusIcon } from "lucide-react";

export function RequestEditorParameters() {
  const {
    draft,
    environment,
    highlightedParameters,
    updateParameter,
    updateParameterDefinition,
    addParameter,
    removeParameter,
  } = useRequestEditor();

  const renderParameters = (kind: RequestEditorParameterKind, label: string) => {
    const parameters = draft[kind] ?? [];
    return (
      <>
        <div className="flex items-center justify-between">
          <strong>{label}</strong>
          <GenericButton
            variant="ghost"
            icon={<PlusIcon />}
            className="h-7 w-7 p-0"
            aria-label={`Add ${kind === "pathParameters" ? "path" : "query"} parameter`}
            title={`Add ${kind === "pathParameters" ? "path" : "query"} parameter`}
            onClick={() => addParameter(kind)}
          />
        </div>
        {parameters.length === 0 ? (
          <div className="rounded-md border border-dashed border-slate-700 px-3 py-4 text-center text-xs text-slate-400">
            No {kind === "pathParameters" ? "path" : "query"} parameters added
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-400">
              <tr><th className="p-2">Name</th><th className="p-2">Value</th><th className="p-2">Active</th><th /></tr>
            </thead>
            <tbody>
              {parameters.map((parameter, index) => {
                const highlighted = highlightedParameters.includes(`${kind}:${parameter.name}`);
                return (
                  <tr key={`${kind}-${index}`} className={`border-t border-slate-800 ${highlighted ? "animate-pulse" : ""}`}>
                    <td className="p-2"><Input className={highlighted ? "ring-2 ring-emerald-400" : undefined} value={parameter.name} onChange={(event) => updateParameterDefinition(kind, index, "name", event.target.value)} /></td>
                    <td className="p-2"><EnvironmentVariableInput className={highlighted ? "ring-2 ring-emerald-400" : undefined} environment={environment} value={parameter.value ?? ""} placeholder={parameter.active === false ? "inactive" : "value"} onChange={(value) => updateParameter(kind, index, value)} /></td>
                    <td className="p-2"><div className="flex items-center justify-center"><Checkbox aria-label={`Activate ${parameter.name} ${kind === "pathParameters" ? "path" : "query"} parameter`} checked={parameter.active !== false} onCheckedChange={(checked) => updateParameterDefinition(kind, index, "active", checked)} /></div></td>
                    <td className="p-2"><GenericButton variant="secondary" onClick={() => removeParameter(kind, index)}>Remove</GenericButton></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </>
    );
  };

  return (
    <div className="grid gap-4">
      {renderParameters("pathParameters", "Path parameters")}
      {renderParameters("queryParameters", "Query parameters")}
    </div>
  );
}
