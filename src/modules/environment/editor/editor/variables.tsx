import Editor from "@monaco-editor/react";

export function Variables({
  value,
  onChange,
  label = "Variables JSON",
  height = "28rem",
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  height?: string;
}) {
  return (
    <label className="grid flex-1 gap-2 text-sm text-slate-400">
      {label}
      <div className="overflow-hidden rounded-md border border-slate-700">
        <Editor
          height={height}
          defaultLanguage="json"
          theme="vs-dark"
          value={value}
          onChange={(nextValue) => onChange(nextValue ?? "")}
          options={{
            automaticLayout: true,
            formatOnPaste: true,
            formatOnType: true,
            minimap: { enabled: false },
            tabSize: 2,
          }}
        />
      </div>
    </label>
  );
}
