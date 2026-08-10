import { useState } from "react";
import { EyeIcon, EyeOffIcon, Trash2Icon } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { GenericButton } from "@/components/generic-button";
import type { Cookie } from "@/modules/cookies/jar";

function CookieValue({ cookie }: { cookie: Cookie }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <span className="block min-w-0 flex-1 truncate font-mono text-xs">
        {revealed ? cookie.value : "••••••••"}
      </span>
      <GenericButton
        variant="ghost"
        icon={revealed ? <EyeOffIcon /> : <EyeIcon />}
        className="h-7 w-7 shrink-0 p-0"
        aria-label={revealed ? "Hide cookie value" : "Reveal cookie value"}
        onClick={() => setRevealed(!revealed)}
      />
    </div>
  );
}

export function CookieTable({ cookies, remove }: { cookies: Cookie[]; remove: (cookie: Cookie) => void }) {
  const columns: DataTableColumn<Cookie>[] = [
    { id: "name", header: "Name", cell: (cookie) => <span className="font-medium">{cookie.name}</span> },
    { id: "value", header: "Value", className: "w-1/3 max-w-0", cell: (cookie) => <CookieValue cookie={cookie} /> },
    { id: "domain", header: "Domain", cell: (cookie) => <span className="text-muted-foreground">{cookie.domain}</span> },
    { id: "path", header: "Path", cell: (cookie) => <span className="text-muted-foreground">{cookie.path}</span> },
    {
      id: "actions",
      header: null,
      cell: (cookie) => (
        <div className="flex gap-1">
          <GenericButton variant="ghost" icon={<Trash2Icon />} className="h-7 w-7 p-0" aria-label={`Delete ${cookie.name} cookie`} onClick={() => remove(cookie)} />
        </div>
      ),
    },
  ];
  return (
    <DataTable columns={columns} data={cookies} getRowId={(cookie) => `${cookie.name}:${cookie.domain}:${cookie.path}`} />
  );
}
