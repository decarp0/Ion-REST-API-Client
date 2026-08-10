import {
  Collection,
  CollectionSection,
  RequestDefinition,
  RequestLocation,
} from "@/domain";
import {
  addSection,
  createRequest as createRequestPlan,
  deleteRequest as deleteRequestPlan,
  deleteSection as deleteSectionPlan,
  renameSection as renameSectionPlan,
} from "@/modules/collection/controller";
import {
  deleteNativeCollectionRequest,
  deleteNativeCollectionRequestFile,
  saveNativeCollectionManifest,
  saveNativeCollectionRequest,
  saveNativeCollectionSection,
} from "@/modules/collection/storage";
import type { CollectionSectionDialog } from "@/app/workspace-store";
export type { CollectionSectionDialog } from "@/app/workspace-store";

export interface CollectionWorkflowInput {
  collection: Collection;
  draft: RequestDefinition;
  selectedId: string;
  collectionDirectory: string;
  setCollection: (value: Collection | ((current: Collection) => Collection)) => void;
  setDraft: (value: RequestDefinition) => void;
  setSelectedId: (value: string) => void;
  setResponse: (value: string) => void;
  setResponseHeaders: (value: Record<string, string>) => void;
  setMessage: (value: string) => void;
  setSectionDialog: (value: CollectionSectionDialog | undefined) => void;
}

export function useCollectionWorkflow({
  collection,
  draft,
  selectedId,
  collectionDirectory,
  setCollection,
  setDraft,
  setSelectedId,
  setResponse,
  setResponseHeaders,
  setMessage,
  setSectionDialog,
}: CollectionWorkflowInput) {
  const selectRequest = (request: RequestDefinition) => {
    setSelectedId(request.id);
    setDraft(structuredClone(request));
    setResponse("");
    setResponseHeaders({});
    setMessage("");
  };

  const saveDraft = async (): Promise<boolean> => {
    if (
      !selectedId ||
      !collection.requests.some((request) => request.id === selectedId)
    ) {
      setMessage(
        "No Request is selected in the active Collection; click New Request or select an existing Request",
      );
      return false;
    }
    try {
      const nextCollection = {
        ...collection,
        requests: collection.requests.map((request) =>
          request.id === selectedId ? draft : request,
        ),
      };
      setCollection(nextCollection);
      if (collectionDirectory) {
        const requestPath = await saveNativeCollectionRequest(
          collectionDirectory,
          nextCollection,
          draft.id,
          collection,
        );
        setMessage(`Request saved to ${requestPath}`);
        return true;
      }
      setMessage(
        "Edit applied in memory; open a native Collection folder to save directly",
      );
      return true;
    } catch (error) {
      setMessage(`Could not save Request: ${String(error)}`);
      return false;
    }
  };

  const createRequest = (location: RequestLocation = {}) => {
    const { request, collection: nextCollection } = createRequestPlan(
      collection,
      draft,
      location,
    );
    setCollection(nextCollection);
    selectRequest(request);
    setMessage(
      "New Request created in memory; export the Collection to save it",
    );
    if (collectionDirectory) {
      void (async () => {
        const nextCollection = {
          ...collection,
          requests: [...collection.requests, request],
        };
        await saveNativeCollectionRequest(
          collectionDirectory,
          nextCollection,
          request.id,
        );
        setMessage(`Request "${request.name}" saved`);
      })().catch((error) =>
        setMessage(`Could not save Request: ${String(error)}`),
      );
    }
  };

  const createSection = (location: RequestLocation = {}) => {
    const fallback = `New Section ${(collection.sections?.length ?? 0) + 1}`;
    setSectionDialog({ location, name: fallback });
  };

  const saveCollectionManifest = async (nextCollection: Collection) => {
    if (!collectionDirectory) return;
    await saveNativeCollectionManifest(collectionDirectory, nextCollection);
  };

  const deleteRequest = async (request: RequestDefinition) => {
    if (!window.confirm(`Delete Request "${request.name}"?`)) return;
    const nextCollection = deleteRequestPlan(collection, request.id);
    setCollection(nextCollection);
    if (selectedId === request.id) {
      const nextRequest = nextCollection.requests[0];
      if (nextRequest) selectRequest(nextRequest);
      else setSelectedId("");
    }
    if (!collectionDirectory) {
      setMessage(
        `Request "${request.name}" deleted in memory; export the Collection to save it`,
      );
      return;
    }
    try {
      await deleteNativeCollectionRequest(
        collectionDirectory,
        collection,
        request.id,
        nextCollection,
      );
      setMessage(`Request "${request.name}" deleted`);
    } catch (error) {
      setMessage(`Could not delete Request: ${String(error)}`);
    }
  };

  const deleteSection = async (section: CollectionSection) => {
    if (!window.confirm(`Delete Section "${section.name}" and everything inside it?`)) return;
    const { collection: nextCollection, removedRequests } = deleteSectionPlan(
      collection,
      section,
    );
    setCollection(nextCollection);
    if (removedRequests.some((request) => request.id === selectedId)) {
      const nextRequest = nextCollection.requests[0];
      if (nextRequest) selectRequest(nextRequest);
      else setSelectedId("");
    }
    if (!collectionDirectory) {
      setMessage(`Section "${section.name}" deleted in memory; export the Collection to save it`);
      return;
    }
    try {
      for (const request of removedRequests) {
        await deleteNativeCollectionRequestFile(
          collectionDirectory,
          collection,
          request.id,
        );
      }
      await saveCollectionManifest(nextCollection);
      setMessage(`Section "${section.name}" deleted`);
    } catch (error) {
      setMessage(`Could not delete Section: ${String(error)}`);
    }
  };

  const renameSection = (section: CollectionSection) => {
    setSectionDialog({ location: {}, name: section.name, section });
  };

  const confirmCreateSection = (sectionDialog: CollectionSectionDialog | undefined) => {
    if (!sectionDialog) return;
    const { location, name, section: sectionToRename } = sectionDialog;
    const nextName =
      name.trim() || `New Section ${(collection.sections?.length ?? 0) + 1}`;
    if (sectionToRename) {
      const nextCollection = renameSectionPlan(
        collection,
        sectionToRename,
        nextName,
      );
      setCollection(nextCollection);
      if (collectionDirectory) {
        void (async () => {
          for (const request of nextCollection.requests) {
            await saveNativeCollectionRequest(
              collectionDirectory,
              nextCollection,
              request.id,
              collection,
            );
          }
          const sectionIndex = collection.sections?.indexOf(sectionToRename) ?? -1;
          const renamedSection = sectionIndex >= 0
            ? nextCollection.sections?.[sectionIndex]
            : undefined;
          if (renamedSection) {
            await saveNativeCollectionSection(
              collectionDirectory,
              nextCollection,
              renamedSection,
              sectionToRename,
            );
          } else {
            await saveCollectionManifest(nextCollection);
          }
        })().catch((error) =>
          setMessage(`Could not save Collection: ${String(error)}`),
        );
      } else {
        void saveCollectionManifest(nextCollection).catch((error) =>
          setMessage(`Could not save Collection: ${String(error)}`),
        );
      }
      setMessage(`Section renamed to "${nextName}"`);
      setSectionDialog(undefined);
      return;
    }
    const nextCollection = addSection(collection, location, nextName);
    setCollection(nextCollection);
    const createdSection = nextCollection.sections?.at(-1);
    if (collectionDirectory && createdSection) {
      void saveNativeCollectionSection(
        collectionDirectory,
        nextCollection,
        createdSection,
      ).catch((error) =>
        setMessage(`Could not save Collection: ${String(error)}`),
      );
    } else {
      void saveCollectionManifest(nextCollection).catch((error) =>
        setMessage(`Could not save Collection: ${String(error)}`),
      );
    }
    setMessage(
      collectionDirectory
        ? `Section "${nextName}" saved`
        : `Section "${nextName}" created in memory; export the Collection to save it`,
    );
    setSectionDialog(undefined);
  };

  const updateParameter = (
    kind: "pathParameters" | "queryParameters",
    index: number,
    value: string,
  ) => {
    const parameters = [...(draft[kind] ?? [])];
    parameters[index] = { ...parameters[index], value };
    setDraft({ ...draft, [kind]: parameters });
  };

  return {
    selectRequest,
    saveDraft,
    createRequest,
    deleteRequest,
    createSection,
    deleteSection,
    renameSection,
    confirmCreateSection,
    updateParameter,
  };
}
