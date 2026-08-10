import { CodeBlock } from "@/components/ui/panel";
import { Switch } from "@/components/ui/switch";

interface ResponseBodyTabProps {
  response?: string;
  formatted: { formatted: string; raw: string };
  mode: "formatted" | "raw";
  setMode: (mode: "formatted" | "raw") => void;
}

export function ResponseBodyTab({ response, formatted, mode, setMode }: ResponseBodyTabProps) {
  return (
    <>
      <div className="flex items-center gap-2 text-sm text-slate-300">
        <span>Formatted</span>
        <Switch
          checked={mode === "raw"}
          onCheckedChange={(checked) => setMode(checked ? "raw" : "formatted")}
          aria-label="Toggle raw response"
        />
        <span>Raw</span>
      </div>
      <CodeBlock>{response ? `${response.split("\n\n")[0]}\n\n${mode === "formatted" ? formatted.formatted : formatted.raw}` : "Response will appear here."}</CodeBlock>
    </>
  );
}
