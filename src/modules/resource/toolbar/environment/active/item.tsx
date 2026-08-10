import { GenericMenubarLabel } from "@/components/generic-menubar";
import { CircleDotIcon } from "lucide-react";

export function ActiveEnvironmentItem({ name }: { name?: string }) {
  return <GenericMenubarLabel><CircleDotIcon />{name ? `Active Environment: ${name}` : "No Environment selected"}</GenericMenubarLabel>;
}
