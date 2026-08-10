import {
  Collection,
  Environment,
  validateEnvironment,
} from "@/domain";
import {
  deleteNativeCollectionEnvironment,
  saveNativeCollectionEnvironment,
} from "@/modules/collection/storage";
import {
  nextEnvironmentName,
  removeEnvironment,
  replaceEnvironment,
  replaceCollectionEnvironment,
  updateCollectionEnvironment,
  upsertEnvironment,
} from "@/modules/environment/environment-controller";

export interface EnvironmentWorkflowInput {
  collection: Collection;
  environment?: Environment;
  environments: Environment[];
  collectionDirectory: string;
  setCollection: (value: Collection | ((current: Collection) => Collection)) => void;
  setEnvironment: (value: Environment | undefined) => void;
  setEnvironments: (value: Environment[] | ((current: Environment[]) => Environment[])) => void;
  setEnvironmentSource: (value: string) => void;
  setActiveView: (value: "request" | "environment") => void;
  setMessage: (value: string) => void;
}

export function useEnvironmentWorkflow({
  collection,
  environment,
  environments,
  collectionDirectory,
  setCollection,
  setEnvironment,
  setEnvironments,
  setEnvironmentSource,
  setActiveView,
  setMessage,
}: EnvironmentWorkflowInput) {
  const selectEnvironment = (name: string) => {
    const next = environments.find((item) => item.name === name);
    if (!next) return;
    setEnvironment(next);
    setEnvironmentSource(`environments/${next.name}.json`);
    setMessage(`Environment switched to ${next.name}`);
  };

  const updateEnvironmentOverrides = (value: string) => {
    const overrides = Object.fromEntries(
      value.split("\n").filter(Boolean).map((line) => {
        const [name, ...rest] = line.split("=");
        return [name.trim(), rest.join("=").trim()];
      }),
    );
    if (!environment) return;
    const next = { ...environment, overrides };
    setEnvironment(next);
    setEnvironments((current) => replaceEnvironment(current, next));
    setCollection((current) => replaceCollectionEnvironment(current, next));
  };

  const updateEnvironmentVariables = (value: string) => {
    const variables = Object.fromEntries(
      value.split("\n").filter(Boolean).map((line) => {
        const [name, ...rest] = line.split("=");
        return [name.trim(), rest.join("=").trim()];
      }),
    );
    if (!environment) return;
    const next = { ...environment, variables };
    setEnvironment(next);
    setEnvironments((current) => replaceEnvironment(current, next));
    setCollection((current) => replaceCollectionEnvironment(current, next));
  };

  const updateEnvironmentJson = (value: string) => {
    if (!environment) {
      setMessage("No Environment is selected");
      return;
    }
    try {
      const parsed: unknown = JSON.parse(value);
      const result = validateEnvironment(parsed);
      if (!result.ok) {
        setMessage(result.errors.join("; "));
        return;
      }
      setEnvironment(result.value);
      setEnvironments((current) =>
        replaceEnvironment(current, result.value, environment.name),
      );
      setCollection((current) =>
        updateCollectionEnvironment(current, result.value, environment.name),
      );
      setMessage(`Environment ${result.value.name} updated`);
    } catch (error) {
      setMessage(`Invalid Environment JSON: ${String(error)}`);
    }
  };

  const saveEnvironment = async (environmentToSave = environment) => {
    if (!environmentToSave) {
      setMessage("No Environment is selected");
      return;
    }
    if (!collectionDirectory) {
      setMessage(
        "Environment updated in memory; open a native Collection folder to save it",
      );
      return;
    }
    try {
      const currentName = environment?.name;
      const duplicateName = (environments ?? []).some(
        (item) => item.name === environmentToSave.name && item.name !== currentName,
      );
      if (duplicateName) {
        setMessage(`Could not save Environment: name "${environmentToSave.name}" is already in use`);
        return;
      }
      const nextCollection = {
        ...collection,
        environments: [
          ...(collection.environments ?? []).filter(
            (item) => item.name !== environmentToSave.name,
          ),
          environmentToSave,
        ],
      };
      await saveNativeCollectionEnvironment(
        collectionDirectory,
        nextCollection,
        environmentToSave,
        environment,
      );
      setMessage(`Environment ${environmentToSave.name} saved`);
    } catch (error) {
      setMessage(`Could not save Environment: ${String(error)}`);
    }
  };

  const createEnvironment = () => {
    const name = nextEnvironmentName(environments);
    const next: Environment = { schemaVersion: "1.0", name, variables: {} };
    setEnvironment(next);
    setEnvironments((current) => [...current, next]);
    setCollection((current) => ({
      ...current,
      environments: [...(current.environments ?? []), next],
    }));
    setActiveView("environment");
  };

  const deleteEnvironment = async () => {
    if (!environment) {
      setMessage("No Environment is selected");
      return;
    }
    const remaining = removeEnvironment(environments, environment.name);
    const next = remaining[0];
    setEnvironments(remaining);
    setEnvironment(next);
    setCollection((current) => ({ ...current, environments: remaining }));
    setEnvironmentSource(next ? `environments/${next.name}.json` : "");
    if (collectionDirectory) {
      try {
        await deleteNativeCollectionEnvironment(
          collectionDirectory,
          { ...collection, environments: remaining },
          environment,
        );
        setMessage(`Environment ${environment.name} deleted`);
      } catch (error) {
        setMessage(`Could not delete Environment: ${String(error)}`);
      }
    } else {
      setMessage(`Environment ${environment.name} deleted`);
    }
  };

  return {
    selectEnvironment,
    updateEnvironmentOverrides,
    updateEnvironmentVariables,
    updateEnvironmentJson,
    saveEnvironment,
    createEnvironment,
    deleteEnvironment,
  };
}
