import Editor, { type OnMount } from "@monaco-editor/react";
import type { editor, Position } from "monaco-editor";
import { useRequestEditor } from "@/modules/requests/context";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function RequestEditorBody() {
  const { draft, environment, setBody } = useRequestEditor();
  const { body } = draft;
  const handleMount: OnMount = (_editor, monaco) => {
    const diagnosticsOptions = monaco.languages.json.jsonDefaults.diagnosticsOptions;
    monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
      ...diagnosticsOptions,
      validate: false,
    });
    const variableNames = [
      ...new Set([
        ...Object.keys(environment?.variables ?? {}),
        ...Object.keys(environment?.overrides ?? {}),
        ...Object.entries(environment?.variableMetadata ?? {})
          .filter(([, metadata]) => metadata.secret === true || metadata.secretRef === true)
          .map(([name]) => name),
      ]),
    ].sort();
    const disposable = monaco.languages.registerCompletionItemProvider("json", {
      triggerCharacters: ["{"],
      provideCompletionItems: (model: editor.ITextModel, position: Position) => {
        const line = model.getLineContent(position.lineNumber).slice(0, position.column - 1);
        const match = line.match(/\{\{([^{}]*)$/);
        if (!match) return { suggestions: [] };
        const start = position.column - match[0].length;
        return {
          suggestions: variableNames.map((name) => ({
            label: `{{${name}}}`,
            kind: monaco.languages.CompletionItemKind.Variable,
            insertText: `{{${name}}}`,
            range: {
              startLineNumber: position.lineNumber,
              endLineNumber: position.lineNumber,
              startColumn: start,
              endColumn: position.column,
            },
          })),
        };
      },
    });
    return () => {
      disposable.dispose();
      monaco.languages.json.jsonDefaults.setDiagnosticsOptions(diagnosticsOptions);
    };
  };
  return (
    <div className="grid gap-3"><label>Body type<Select value={body.type} onChange={(event) => setBody(event.target.value === "none" ? { type: "none", content: body.content } : { type: "json", content: body.content ?? "{}" })}><option value="none">No body</option><option value="json">JSON</option></Select></label><label>JSON body {body.type === "none" ? <Textarea disabled placeholder="Select JSON body to edit its contents." /> : <div className="overflow-hidden rounded-md border border-slate-700"><Editor height="20rem" defaultLanguage="json" theme="vs-dark" value={body.content ?? "{}"} onChange={(value) => setBody({ type: "json", content: value ?? "" })} onMount={handleMount} options={{ automaticLayout: true, formatOnPaste: true, formatOnType: true, minimap: { enabled: false }, tabSize: 2 }} /></div>}</label></div>
  );
}
