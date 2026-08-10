import { GenericMenubar, type GenericMenubarDefinition } from "@/components/generic-menubar";
import { useWorkspace } from "@/components/workspace-context";
import { EditEnvironmentItem } from "@/modules/resource/toolbar/environment/edit/item";
import { ExportEnvironmentItem } from "@/modules/resource/toolbar/environment/export/item";
import { ImportEnvironmentItem } from "@/modules/resource/toolbar/environment/import/item";
import { ReloadEnvironmentItem } from "@/modules/resource/toolbar/environment/reload/item";
import { ExportCollectionItem } from "@/modules/resource/toolbar/file/export-collection/item";
import { OpenCollectionItem } from "@/modules/resource/toolbar/file/open-collection/item";
import { ReloadCollectionItem } from "@/modules/resource/toolbar/file/reload-collection/item";
import { SaveCollectionItem } from "@/modules/resource/toolbar/file/save-collection/item";
import { CloseCollectionItem } from "@/modules/resource/toolbar/file/close-collection/item";
import { CookieIcon, FileIcon, GlobeIcon } from "lucide-react";
import { GenericMenubarItem } from "@/components/generic-menubar";

export function ResourceToolbar() {
  const {
    environment,
    collection,
    collectionFile,
    environmentFile,
    importResource,
    reload,
    download,
    exportCollectionArchive,
    openCollectionDirectory,
    closeCollection,
    saveCollection,
    setActiveView,
    requestClearCookiesConfirmation,
  } = useWorkspace();

  const menus: GenericMenubarDefinition[] = [
    {
      label: "File",
      icon: <FileIcon />,
      items: [
        <OpenCollectionItem key="open" openCollectionDirectory={openCollectionDirectory} importResource={importResource} />,
        <ReloadCollectionItem key="reload" collectionFile={collectionFile} reload={reload} />,
        <SaveCollectionItem key="save" collectionId={collection.id} saveCollection={saveCollection} />,
        <ExportCollectionItem key="export" exportCollectionArchive={exportCollectionArchive} download={download} />,
        <CloseCollectionItem key="close" collectionId={collection.id} closeCollection={closeCollection} />,
      ],
    },
    {
      label: "Environment",
      icon: <GlobeIcon />,
      items: [
        <EditEnvironmentItem key="edit" setActiveView={setActiveView} />,
        <ImportEnvironmentItem key="import" importResource={importResource} />,
        ...(environment ? [
          <ReloadEnvironmentItem key="reload" environmentFile={environmentFile} reload={reload} />,
          <ExportEnvironmentItem key="export" environment={environment} download={download} />,
        ] : []),
      ],
    },
    {
      label: "Cookies",
      icon: <CookieIcon />,
      items: [
        <GenericMenubarItem key="open" onSelect={() => setActiveView("cookies")}><CookieIcon />Manage Cookies</GenericMenubarItem>,
        <GenericMenubarItem key="clear" onSelect={requestClearCookiesConfirmation}><CookieIcon />Clear all cookies</GenericMenubarItem>,
      ],
    },
  ];

  return <GenericMenubar menus={menus} />;
}
