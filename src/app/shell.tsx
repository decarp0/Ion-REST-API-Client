import "../index.css";
import { EnvironmentEditor } from "@/modules/environment/editor";
import { RequestEditor } from "@/modules/requests/editor";
import { CollectionSidebar } from "@/modules/collection/sidebar";
import { ResponsePanel } from "@/modules/response/panel";
import { WorkspaceProvider } from "@/components/workspace-context";
import { useWorkspaceController } from "@/app/use-workspace-controller";
import { usePanelLayout } from "@/app/use-panel-layout";
import { ResizeHandle } from "@/components/ui/resize-handle";
import { CookieEditor } from "@/modules/cookies/editor";
import { AppHeader } from "@/app/header";
import { AppFooter } from "@/app/footer";
import { CookieClearDialog } from "@/app/cookie-clear-dialog";
import { SectionDialog } from "@/app/section-dialog";
import { StartView } from "@/app/start-view";

export function AppShell() {
  const {
    workspaceValue,
    message,
    collection,
    environment,
    activeView,
    sectionDialog,
    setSectionDialog,
    confirmCreateSection,
    cookieClearDialog,
    confirmClearCookies,
    cancelClearCookies,
  } = useWorkspaceController();
  const { layout, startResize } = usePanelLayout();

  return (
    <WorkspaceProvider value={workspaceValue}>
      <main className="flex h-screen min-h-0 w-full flex-col gap-4 overflow-hidden bg-background p-8 text-foreground">
        <AppHeader />
        {collection.id ? (
        <section
          className="grid min-h-0 min-w-0 flex-1 gap-4 overflow-hidden"
          style={{
            gridTemplateColumns:
              activeView === "request"
                ? `auto minmax(0, 1fr) 0.5rem minmax(0, ${layout.rightWidth}px)`
                : "auto minmax(0, 1fr)",
          }}
        >
          <CollectionSidebar />
          <div className="min-h-0 min-w-0 overflow-auto">
            {activeView === "environment" ? (
              <EnvironmentEditor />
            ) : activeView === "cookies" ? (
              <CookieEditor />
            ) : (
              <RequestEditor />
            )}
          </div>
          {activeView === "request" && (
            <>
              <ResizeHandle
                label="Resize response panel"
                onPointerDown={(event) => startResize("right", event)}
              />
              <div className="min-h-0 min-w-0 overflow-auto">
                <ResponsePanel />
              </div>
            </>
          )}
        </section>
        ) : (
          <section className="min-h-0 min-w-0 flex-1 overflow-auto">
            <StartView />
          </section>
        )}
        <AppFooter
          message={message}
          collectionName={collection.name}
          environment={environment}
          environments={workspaceValue.environments}
          selectEnvironment={workspaceValue.selectEnvironment}
        />
        {sectionDialog && (
          <SectionDialog
            section={sectionDialog}
            onChange={(name) => setSectionDialog({ ...sectionDialog, name })}
            onCancel={() => setSectionDialog(undefined)}
            onConfirm={confirmCreateSection}
          />
        )}
        <CookieClearDialog
          open={Boolean(cookieClearDialog)}
          onCancel={cancelClearCookies}
          onConfirm={confirmClearCookies}
        />
      </main>
    </WorkspaceProvider>
  );
}
