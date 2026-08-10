import { GenericButton } from "@/components/generic-button";
import { useWorkspace } from "@/components/workspace-context";
import { CookieTable } from "@/modules/cookies/table";

export function CookieEditor() {
  const { cookies, removeCookie, requestClearCookiesConfirmation, environment } = useWorkspace();
  return (
    <section className="mx-auto w-full max-w-5xl space-y-4 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Cookies</h2>
          <p className="text-sm text-muted-foreground">
            Session cookies for {environment?.name ?? "no Environment"}.
          </p>
        </div>
        <GenericButton variant="secondary" disabled={cookies.length === 0} onClick={requestClearCookiesConfirmation}>Clear all</GenericButton>
      </div>
      {cookies.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-6 text-sm text-muted-foreground">No cookies captured yet.</p>
      ) : (
        <CookieTable cookies={cookies} remove={removeCookie} />
      )}
    </section>
  );
}
