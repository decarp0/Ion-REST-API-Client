import { GenericMenubarItem } from "@/components/generic-menubar";
import { UploadIcon } from "lucide-react";

export function ImportEnvironmentItem({ importResource }: { importResource: (resource: File, kind: "environment") => void }) {
  return <GenericMenubarItem asChild><label className="flex w-full cursor-pointer items-center gap-2"><UploadIcon />Import Environment<input className="hidden" type="file" accept=".json,.zip" multiple onChange={(event) => { for (const file of [...(event.target.files ?? [])]) void importResource(file, "environment"); }} /></label></GenericMenubarItem>;
}
