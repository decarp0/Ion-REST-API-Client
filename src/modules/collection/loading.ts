import { useEffect } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { Collection, Environment } from "@/domain";
import {
  importCollectionResource,
  importEnvironmentResource,
  parseCollectionFiles,
  parseEnvironment,
} from "@/modules/collection/import";
import { loadNativeCollectionDirectory } from "@/modules/collection/storage";
import {
  clearSelection,
  loadSelection,
  saveSelection,
  selectionRestorePolicy,
} from "@/modules/storage/selection-storage";
import { updateCollectionEnvironment, upsertEnvironment } from "@/modules/environment/environment-controller";

export interface CollectionLoadingInput {
  collection: Collection;
  environment?: Environment;
  selectedId: string;
  setCollection: (value: Collection | ((current: Collection) => Collection)) => void;
  setEnvironment: (value: Environment | undefined) => void;
  setEnvironments: (value: Environment[] | ((current: Environment[]) => Environment[])) => void;
  setSelectedId: (value: string) => void;
  selectRequest: (request: Collection["requests"][number]) => void;
  setMessage: (value: string) => void;
  collectionFile?: File;
  environmentFile?: File;
  collectionSource: string;
  collectionDirectory: string;
  environmentSource: string;
  setCollectionFile: (value: File | undefined) => void;
  setEnvironmentFile: (value: File | undefined) => void;
  setCollectionSource: (value: string) => void;
  setCollectionDirectory: (value: string) => void;
  setEnvironmentSource: (value: string) => void;
  setSelectionReady: (value: boolean) => void;
  selectionReady: boolean;
}

export function useCollectionLoading({
  collection,
  environment,
  selectedId,
  setCollection,
  setEnvironment,
  setEnvironments,
  setSelectedId,
  selectRequest,
  setMessage,
  collectionFile,
  environmentFile,
  collectionSource,
  collectionDirectory,
  environmentSource,
  setCollectionFile,
  setEnvironmentFile,
  setCollectionSource,
  setCollectionDirectory,
  setEnvironmentSource,
  setSelectionReady,
  selectionReady,
}: CollectionLoadingInput) {

  const loadCollectionDirectory = async (
    selected: string,
    restoringEnvironment?: string,
    restoringRequestId?: string,
  ) => {
    try {
      const files = await loadNativeCollectionDirectory(selected);
      if (files.length === 0) {
        const name = selected.split(/[\\/]/).filter(Boolean).pop() || "Collection";
        setCollection({
          schemaVersion: "1.0",
          id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "collection",
          name,
          requests: [],
        });
        setCollectionDirectory(selected);
        setCollectionSource(selected);
        setEnvironments([]);
        setEnvironment(undefined);
        setEnvironmentSource("");
        setSelectedId("");
        setMessage("Empty Collection folder opened; click New Request to create its first Request");
        return;
      }
      const result = parseCollectionFiles(files);
      if (!result.ok) {
        setMessage(result.errors.join("; "));
        return;
      }
      setCollection(result.value);
      const loadedEnvironments = files
        .filter((file) => file.path.startsWith("environments/") && file.path.toLowerCase().endsWith(".json"))
        .map((file) => parseEnvironment(file.content))
        .filter((item): item is { ok: true; value: Environment } => item.ok)
        .map((item) => item.value);
      const availableEnvironments = result.value.environments?.length
        ? result.value.environments
        : loadedEnvironments;
      if (availableEnvironments.length > 0) {
        const activeEnvironment =
          availableEnvironments.find((item) => item.name === restoringEnvironment) ??
          availableEnvironments[0];
        setEnvironments(availableEnvironments);
        setEnvironment(activeEnvironment);
        setEnvironmentSource(`environments/${activeEnvironment.name}.json`);
      } else {
        setEnvironments([]);
        setEnvironment(undefined);
        setEnvironmentSource("");
      }
      setCollectionDirectory(selected);
      setCollectionSource(selected);
      const requestToSelect =
        result.value.requests.find((request) => request.id === restoringRequestId) ??
        result.value.requests[0];
      if (requestToSelect) selectRequest(requestToSelect);
      setMessage(restoringEnvironment ? "Previous Collection restored" : "Collection folder opened");
    } catch (error) {
      setMessage(`Could not restore Collection: ${String(error)}`);
    }
  };

  useEffect(() => {
    const result = loadSelection(localStorage);
    if (!result.ok) {
      clearSelection(localStorage);
      setMessage("Saved local selection was invalid and has been cleared.");
      setSelectionReady(true);
      return;
    }

    const restore = async () => {
      if (result.value) {
        const selection = result.value;
        setCollectionSource(selection.collectionSource ?? "");
        setEnvironmentSource(selection.environmentSource ?? "");
        const policy = selectionRestorePolicy(selection, "__TAURI_INTERNALS__" in window);
        if (policy.kind === "native") {
          await loadCollectionDirectory(
            policy.collectionSource,
            policy.environmentName,
            policy.selectedRequestId,
          );
        } else if (policy.kind === "clear-relative-native-path") {
          clearSelection(localStorage);
          setCollectionSource("");
          setEnvironmentSource("");
          setMessage("Saved Collection path was not absolute and was cleared; reopen the Collection folder.");
        } else {
          setMessage("Previous local selection is available; re-import its resources to restore it.");
        }
      }
      setSelectionReady(true);
    };

    void restore();
  }, []);

  useEffect(() => {
    if (!selectionReady) return;
    saveSelection(localStorage, {
      collectionId: collection.id,
      environmentName: environment?.name,
      collectionSource,
      environmentSource,
    selectedRequestId: selectedId,
    });
  }, [collection.id, environment?.name, collectionSource, environmentSource, selectedId, selectionReady]);

  const importResource = async (source: File | File[], kind: "collection" | "environment") => {
    try {
      if (kind === "collection") {
        const files = Array.isArray(source) ? source : [source];
        const result = await importCollectionResource(source);
        if (!result.ok) {
          setMessage(result.errors.join("; "));
          return;
        }
        setCollection(result.value);
        const importedEnvironments = result.value.environments ?? [];
        setEnvironments(importedEnvironments);
        setEnvironment(importedEnvironments[0]);
        setEnvironmentSource(importedEnvironments[0] ? `environments/${importedEnvironments[0].name}.json` : "");
        setCollectionFile(files[0]);
        setCollectionSource(files.length > 1 ? "" : files[0].name);
        if (result.value.requests[0]) selectRequest(result.value.requests[0]);
      } else {
        const file = Array.isArray(source) ? source[0] : source;
        const result = await importEnvironmentResource(source);
        if (!result.ok) {
          setMessage(result.errors.join("; "));
          return;
        }
        setEnvironment(result.value);
        setEnvironments((current) => upsertEnvironment(current, result.value));
        setCollection((current) => updateCollectionEnvironment(current, result.value));
        setEnvironmentFile(file);
        setEnvironmentSource(file.name);
      }
      setMessage(`${kind === "collection" ? "Collection" : "Environment"} imported`);
    } catch (error) {
      setMessage(`Could not import ${kind}: ${String(error)}`);
    }
  };

  const reload = (file: File | undefined, kind: "collection" | "environment") => {
    if (file) void importResource(file, kind);
    else setMessage(`No ${kind} source has been imported`);
  };

  const openCollectionDirectory = async () => {
    if (!("__TAURI_INTERNALS__" in window)) {
      setMessage("Native Collection folder access is only available in the Tauri desktop app");
      return;
    }
    try {
      const selected = await open({ directory: true, multiple: false });
      if (typeof selected !== "string") return;
      await loadCollectionDirectory(selected);
    } catch (error) {
      setMessage(`Could not open Collection folder: ${String(error)}`);
    }
  };

  return {
    collectionFile,
    environmentFile,
    collectionSource,
    environmentSource,
    collectionDirectory,
    setEnvironmentSource,
    importResource,
    reload,
    openCollectionDirectory,
  };
}
