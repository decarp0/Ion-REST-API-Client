import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/components/workspace-context";
import {
  type Environment,
  nestEnvironmentValues,
  normalizeJsonText,
  validateEnvironment,
} from "@/domain";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GenericButton } from "@/components/generic-button";
import { EyeIcon, EyeOffIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Actions } from "@/modules/environment/editor/actions/actions";
import { Header } from "@/modules/environment/editor/editor/header";
import { Variables } from "@/modules/environment/editor/editor/variables";
import { Empty } from "@/modules/environment/editor/empty/empty";
import { List } from "@/modules/environment/editor/list/list";
import { getSecret, secretScope, setSecret, deleteSecret } from "@/modules/secrets/store";

export function EnvironmentEditor() {
  const {
    collection,
    environment,
    environments,
    activeView,
    updateEnvironmentJson,
    saveEnvironment,
    deleteEnvironment,
    setMessage,
    setActiveView,
    selectEnvironment,
    createEnvironment,
  } = useWorkspace();
  const [variablesJson, setVariablesJson] = useState("{}");
  const [name, setName] = useState("");
  const [secretRows, setSecretRows] = useState<Array<{ id: string; name: string; value: string; visible: boolean }>>([]);
  const secretCache = useRef(new Map<string, string>());

  useEffect(() => {
    let cancelled = false;
    setVariablesJson(environment ? JSON.stringify(nestEnvironmentValues(environment.variables), null, 2) : "{}");
    setName(environment?.name ?? "");
    if (environment) {
      void Promise.all(
        Object.entries(environment.variableMetadata ?? {})
          .filter(([, metadata]) => metadata.secret === true || metadata.secretRef === true)
          .map(async ([variableName]) => [
            { id: variableName, name: variableName, value: "",
              visible: false },
            await (async () => {
              const scope = secretScope(collection.id, environment.name, variableName);
              const value = await getSecret(scope);
              if (value !== undefined) secretCache.current.set(scope, value);
              return value ?? secretCache.current.get(scope);
            })(),
          ] as const),
      ).then((entries) => {
        if (!cancelled) {
          setSecretRows(entries.map(([row, value]) => ({ ...row, value: value ?? "" })));
        }
      });
    } else {
      setSecretRows([]);
    }
    return () => {
      cancelled = true;
    };
  }, [collection.id, environment?.name]);

  if (activeView !== "environment") return null;
  if (!environment) return   <Empty createEnvironment={createEnvironment} />;

  const save = async () => {
    try {
      const variables = JSON.parse(normalizeJsonText(variablesJson)) as Record<string, unknown>;
      const existingMetadata = environment.variableMetadata ?? {};
      const secretNames = new Set<string>();
      const variableMetadata: Environment["variableMetadata"] = {};
      Object.entries(existingMetadata).forEach(([variableName, metadata]) => {
        if (metadata.secret !== true && metadata.secretRef !== true) {
          variableMetadata[variableName] = metadata;
        }
      });
      secretRows.forEach((row) => {
        const variableName = row.name.trim();
        if (!variableName || secretNames.has(variableName)) return;
        secretNames.add(variableName);
        variableMetadata[variableName] = {
          type: "string",
          required: false,
          secret: true,
        };
        delete variables[variableName];
      });
      const result = validateEnvironment({ ...environment, name, variables, variableMetadata });
      if (!result.ok) {
        updateEnvironmentJson(JSON.stringify({ ...environment, name, variables, variableMetadata }));
        return;
      }
      await Promise.all(
        Object.entries(result.value.variableMetadata ?? {})
          .filter(([, metadata]) => metadata.secret === true || metadata.secretRef === true)
          .map(([variableName]) => {
            const value = secretRows.find((row) => row.name.trim() === variableName)?.value ?? "";
            const scope = secretScope(collection.id, result.value.name, variableName);
            if (value) secretCache.current.set(scope, value);
            return value ? setSecret(scope, value) : deleteSecret(scope);
          }),
      );
      await Promise.all(
        Object.entries(existingMetadata)
          .filter(([, metadata]) => metadata.secret === true || metadata.secretRef === true)
          .filter(([variableName]) => !secretNames.has(variableName))
          .map(([variableName]) => deleteSecret(secretScope(collection.id, result.value.name, variableName))),
      );
      updateEnvironmentJson(JSON.stringify(result.value));
      setMessage("Saving Environment...");
      void saveEnvironment(result.value);
    } catch {
      updateEnvironmentJson(variablesJson);
    }
  };

  return (
    <section className="grid min-h-[600px] grid-cols-[13rem_1fr] overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
      <List
        environments={environments}
        activeName={environment.name}
        createEnvironment={createEnvironment}
        selectEnvironment={selectEnvironment}
      />
      <div className="flex flex-col gap-4 p-5">
        <Header backToRequest={() => setActiveView("request")} />
        <div className="grid grid-cols-2 gap-3">
          <label>
            Name
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label>
            Schema version
            <Input value={environment.schemaVersion} readOnly />
          </label>
        </div>
        <Tabs defaultValue="variables" className="flex min-h-0 flex-1 flex-col">
          <TabsList>
            <TabsTrigger value="variables">Variables</TabsTrigger>
            <TabsTrigger value="secrets">Secrets</TabsTrigger>
          </TabsList>
          <TabsContent value="variables" className="flex-1">
            <Variables value={variablesJson} onChange={setVariablesJson} />
          </TabsContent>
          <TabsContent value="secrets" className="grid gap-3">
            {secretRows.length > 0 && (
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase text-slate-400">
                  <tr><th className="p-2">Name</th><th className="p-2">Value</th><th className="p-2">Show</th><th /></tr>
                </thead>
                <tbody>
                  {secretRows.map((row, index) => (
                    <tr key={row.id} className="border-t border-slate-800">
                      <td className="p-2"><Input aria-label={`Secret ${index + 1} name`} value={row.name} onChange={(event) => setSecretRows((rows) => rows.map((item) => item.id === row.id ? { ...item, name: event.target.value } : item))} /></td>
                      <td className="p-2"><Input aria-label={`Secret ${index + 1} value`} type={row.visible ? "text" : "password"} value={row.value} onChange={(event) => setSecretRows((rows) => rows.map((item) => item.id === row.id ? { ...item, value: event.target.value } : item))} /></td>
                      <td className="p-2"><GenericButton variant="ghost" icon={row.visible ? <EyeOffIcon /> : <EyeIcon />} onClick={() => setSecretRows((rows) => rows.map((item) => item.id === row.id ? { ...item, visible: !item.visible } : item))}>{row.visible ? "Hide" : "Show"}</GenericButton></td>
                      <td className="p-2"><GenericButton variant="secondary" icon={<Trash2Icon />} onClick={() => setSecretRows((rows) => rows.filter((item) => item.id !== row.id))}>Remove</GenericButton></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <GenericButton variant="secondary" icon={<PlusIcon />} onClick={() => setSecretRows((rows) => [...rows, { id: `new-${Date.now()}`, name: "", value: "", visible: false }])}>Add secret</GenericButton>
          </TabsContent>
        </Tabs>
        <Actions
          save={save}
          deleteEnvironment={() => void deleteEnvironment()}
        />
      </div>
    </section>
  );
}
