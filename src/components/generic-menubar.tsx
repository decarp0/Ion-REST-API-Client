import type { ComponentProps, ReactNode } from "react";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarTrigger,
} from "@/components/ui/menubar";

export interface GenericMenubarDefinition {
  label: string;
  icon?: ReactNode;
  badge?: ReactNode;
  items: ReactNode[];
}

export function GenericMenubarItem(props: ComponentProps<typeof MenubarItem>) {
  return <MenubarItem {...props} />;
}

export function GenericMenubarLabel(props: ComponentProps<typeof MenubarLabel>) {
  return <MenubarLabel {...props} />;
}

export function GenericMenubar({
  menus,
}: {
  menus: GenericMenubarDefinition[];
}) {
  return (
    <Menubar>
      {menus.map((menu) => (
        <MenubarMenu key={menu.label}>
          <MenubarTrigger>
            {menu.icon && <span className="flex size-4 shrink-0 items-center justify-center">{menu.icon}</span>}
            {menu.label}
            {menu.badge}
          </MenubarTrigger>
          <MenubarContent>{menu.items}</MenubarContent>
        </MenubarMenu>
      ))}
    </Menubar>
  );
}
