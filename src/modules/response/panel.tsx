import { useState } from "react";
import { formatResponse } from "@/application";
import { useWorkspace } from "@/components/workspace-context";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { ResponseTabs } from "@/modules/response/tabs/tabs";

export function ResponsePanel() {
  const { response, responseHeaders, busy } = useWorkspace();
  const [responseMode, setResponseMode] = useState<"formatted" | "raw">("formatted");
  const [responseTab, setResponseTab] = useState<"body" | "headers" | "details">("body");
  const responseBody = response ? response.split("\n\n").slice(1).join("\n\n") : "";
  const formatted = formatResponse(responseBody);
  return (
    <Panel>
      <PanelHeader><strong>Response</strong><span className="text-sm text-slate-400">{busy ? "Sending…" : response ? "Complete" : "Ready"}</span></PanelHeader>
      <ResponseTabs
        value={responseTab}
        onValueChange={(value) => setResponseTab(value as typeof responseTab)}
        formatted={formatted}
        responseMode={responseMode}
        setResponseMode={setResponseMode}
        response={response}
        responseHeaders={responseHeaders}
      />
    </Panel>
  );
}
