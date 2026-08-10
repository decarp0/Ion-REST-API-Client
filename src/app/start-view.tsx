import { useRef } from "react";
import { FolderOpenIcon, FolderPlusIcon, PlusIcon } from "lucide-react";
import { GenericButton } from "@/components/generic-button";
import { useWorkspace } from "@/components/workspace-context";

export function StartView() {
  const collectionInput = useRef<HTMLInputElement>(null);
  const { createCollection, importResource, openCollectionDirectory } = useWorkspace();
  const isDesktop = "__TAURI_INTERNALS__" in window;

  const openCollection = () => {
    if (isDesktop) {
      void openCollectionDirectory();
      return;
    }
    collectionInput.current?.click();
  };

  const handleFiles = (files: FileList | null) => {
    const values = [...(files ?? [])];
    const collectionFile = values.find((file) => file.name.toLowerCase() === "collection.json") ?? values[0];
    if (collectionFile) void importResource(values.length > 1 ? values : collectionFile, "collection");
  };

  return (
    <div className="flex min-h-full items-center justify-center">
      <div className="flex w-full max-w-xl flex-col items-center gap-6 rounded-xl border border-border bg-card p-10 text-center shadow-sm">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400">
          <FolderPlusIcon />
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-semibold">Welcome to Ion REST API Client</h2>
          <p className="text-sm text-muted-foreground">
            Create a Collection or open an existing one to get started.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <GenericButton icon={<PlusIcon />} onClick={() => void createCollection()}>
            Create Collection
          </GenericButton>
          <GenericButton variant="secondary" icon={<FolderOpenIcon />} onClick={openCollection}>
            Open Collection or Folder
          </GenericButton>
        </div>
        <input
          ref={collectionInput}
          className="hidden"
          type="file"
          accept=".json,.zip"
          multiple
          {...{ webkitdirectory: "", directory: "" }}
          onChange={(event) => handleFiles(event.target.files)}
        />
      </div>
    </div>
  );
}
