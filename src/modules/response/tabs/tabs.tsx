import { GenericTabs } from "@/components/generic-tabs";
import { ResponseBodyTab } from "@/modules/response/tabs/body/tab";
import { ResponseDetailsTab } from "@/modules/response/tabs/details/tab";
import { ResponseHeadersTab } from "@/modules/response/tabs/headers/tab";
import { FileTextIcon, InfoIcon, ListIcon } from "lucide-react";

interface ResponseTabsProps {
  response?: string;
  responseHeaders: Record<string, string>;
  value: "body" | "headers" | "details";
  onValueChange: (value: "body" | "headers" | "details") => void;
  formatted: { formatted: string; raw: string };
  responseMode: "formatted" | "raw";
  setResponseMode: (mode: "formatted" | "raw") => void;
}

export function ResponseTabs({
  response,
  responseHeaders,
  value,
  onValueChange,
  formatted,
  responseMode,
  setResponseMode,
}: ResponseTabsProps) {
  return (
    <GenericTabs
      value={value}
      onValueChange={(nextValue) => onValueChange(nextValue as ResponseTabsProps["value"])}
      responsive="relaxed"
      tabs={[
        { value: "body", label: "Body", icon: <FileTextIcon />, content: <ResponseBodyTab response={response} formatted={formatted} mode={responseMode} setMode={setResponseMode} /> },
        { value: "headers", label: "Headers", icon: <ListIcon />, content: <ResponseHeadersTab headers={responseHeaders} /> },
        { value: "details", label: "Details", icon: <InfoIcon />, content: <ResponseDetailsTab /> },
      ]}
    />
  );
}
