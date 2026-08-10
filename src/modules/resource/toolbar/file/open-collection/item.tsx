import { useRef } from "react";
import { GenericMenubarItem } from "@/components/generic-menubar";
import { FolderOpenIcon } from "lucide-react";

interface OpenCollectionItemProps {
  openCollectionDirectory: () => Promise<void>;
  importResource: (resource: File | File[], kind: "collection") => void;
}

export function OpenCollectionItem({ openCollectionDirectory, importResource }: OpenCollectionItemProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <GenericMenubarItem onSelect={(event) => { event.preventDefault(); if ("__TAURI_INTERNALS__" in window) void openCollectionDirectory(); else input.current?.click(); }}><FolderOpenIcon />Open Collection or Folder</GenericMenubarItem>
      <input ref={input} className="hidden" type="file" accept=".json,.zip" multiple {...{ webkitdirectory: "", directory: "" }} onChange={(event) => { const files = [...(event.target.files ?? [])]; const file = files.find((item) => item.name.toLowerCase() === "collection.json") ?? files[0]; if (file) void importResource(files.length > 1 ? files : file, "collection"); }} />
    </>
  );
}
