import { CodeBlock } from "@/components/ui/panel";

export function ResponseHeadersTab({ headers }: { headers: Record<string, string> }) {
  return <CodeBlock>{Object.entries(headers).map(([name, value]) => `${name}: ${value}`).join("\n") || "Response headers will appear here."}</CodeBlock>;
}
