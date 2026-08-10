import { useRequestEditor } from "@/modules/requests/context";
import { EnvironmentVariableInput } from "@/components/environment-variable-input";
import { Select } from "@/components/ui/select";

export function RequestEditorAuthentication() {
  const { draft, environment, setAuthentication } = useRequestEditor();
  const authentication = draft.authentication;

  return (
    <div className="grid gap-3">
      <label>Authorization type
        <Select value={authentication.mode === "bearer" ? "bearer" : "none"} onChange={(event) => setAuthentication(event.target.value === "bearer" ? { mode: "bearer", token: authentication.token ?? "" } : { mode: "none" })}>
          <option value="none">No authorization</option>
          <option value="bearer">Bearer token</option>
        </Select>
      </label>
      {authentication.mode === "bearer" && <label>Bearer token
        <EnvironmentVariableInput type="password" environment={environment} value={authentication.token ?? ""} placeholder="Token or {{environment.variable}}" onChange={(value) => setAuthentication({ ...authentication, mode: "bearer", token: value })} />
      </label>}
    </div>
  );
}
