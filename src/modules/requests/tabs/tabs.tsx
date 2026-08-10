import type { ReactNode } from "react";
import { GenericTabs } from "@/components/generic-tabs";
import { Badge } from "@/components/ui/badge";
import { useRequestEditor } from "@/modules/requests/context";
import { RequestEditorBody } from "@/modules/requests/tabs/body/body";
import { RequestEditorDocs } from "@/modules/requests/tabs/docs/docs";
import { RequestEditorEnvironmentOverrides } from "@/modules/requests/tabs/environment-overrides/overrides";
import { RequestEditorHeaders } from "@/modules/requests/tabs/headers/headers";
import { RequestEditorParameters } from "@/modules/requests/tabs/parameters/parameters";
import { RequestEditorAuthentication } from "@/modules/requests/tabs/authentication/authentication";
import {
  BookOpenIcon,
  BracesIcon,
  InfoIcon,
  KeyRoundIcon,
  ListIcon,
  Settings2Icon,
  SlidersHorizontalIcon,
  LockKeyholeIcon,
} from "lucide-react";

export type RequestEditorTab =
  | "params"
  | "headers"
  | "body"
  | "docs"
  | "environment"
  | "authentication";

interface RequestEditorTabsProps {
  value: RequestEditorTab;
  onValueChange: (value: RequestEditorTab) => void;
}

export function RequestEditorTabs({
  value,
  onValueChange,
}: RequestEditorTabsProps) {
  const { draft, environment } = useRequestEditor();
  const parameterCount =
    (draft.pathParameters?.length ?? 0) + (draft.queryParameters?.length ?? 0);
  const headerCount = draft.headers?.length ?? 0;
  const overrideCount = Object.keys(environment?.overrides ?? {}).length;
  const tabLabel = (label: string, badge?: ReactNode) => (
    <span className="inline-flex items-center gap-1.5">
      {label}
      {badge}
    </span>
  );
  const countBadge = (count: number) => (
    count > 0 ? <Badge variant="secondary">{count}</Badge> : null
  );

  return (
    <GenericTabs
      value={value}
      onValueChange={(nextValue) =>
        onValueChange(nextValue as RequestEditorTab)
      }
      tabs={[
        {
          value: "params",
          label: tabLabel("Parameters", countBadge(parameterCount)),
          icon: <SlidersHorizontalIcon />,
          content: <RequestEditorParameters />,
        },
        {
          value: "headers",
          label: tabLabel("Headers", countBadge(headerCount)),
          icon: <ListIcon />,
          content: <RequestEditorHeaders />,
        },
        {
          value: "body",
          label: tabLabel(
            "Body",
            <Badge
              variant="secondary"
              className={draft.body.type === "json" ? undefined : "hidden"}
            >
              JSON
            </Badge>,
          ),
          icon: <BracesIcon />,
          content: <RequestEditorBody />,
        },
        {
          value: "docs",
          label: "Docs",
          icon: <BookOpenIcon />,
          content: <RequestEditorDocs />,
        },
        {
          value: "environment",
          label: tabLabel("Overrides", countBadge(overrideCount)),
          icon: <Settings2Icon />,
          content: <RequestEditorEnvironmentOverrides />,
        },
        {
          value: "authentication",
          label: tabLabel(
            "Authentication",
            <Badge
              variant="secondary"
              className={draft.authentication.mode === "none" ? "hidden" : undefined}
              aria-label="Authentication enabled"
            >
              <LockKeyholeIcon />
            </Badge>,
          ),
          icon: <KeyRoundIcon />,
          content: <RequestEditorAuthentication />,
        },
      ]}
    />
  );
}
