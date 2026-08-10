import type { ReactNode } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export interface GenericDropdownItem {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  className?: string;
  disabled?: boolean;
}

interface GenericDropdownMenuProps {
  value: string;
  onValueChange: (value: string) => void;
  items: GenericDropdownItem[];
  trigger: ReactNode;
  triggerClassName?: string;
  contentClassName?: string;
  itemClassName?: string;
  containerClassName?: string;
  selection?: "radio" | "action";
  align?: "start" | "center" | "end";
}

export function GenericDropdownMenu({
  value,
  onValueChange,
  items,
  trigger,
  triggerClassName,
  contentClassName,
  itemClassName,
  containerClassName,
  selection = "radio",
  align = "start",
}: GenericDropdownMenuProps) {
  return (
    <DropdownMenu>
      <div className={containerClassName}>
        <DropdownMenuTrigger aria-label="Open menu" className={cn("gap-2 [&_svg]:size-4 [&_svg]:shrink-0", triggerClassName)}>
          {trigger}
        </DropdownMenuTrigger>
      </div>
      <DropdownMenuContent align={align} className={contentClassName}>
        {selection === "radio" ? (
          <DropdownMenuRadioGroup value={value} onValueChange={onValueChange}>
            {items.map((item) => (
              <DropdownMenuRadioItem
                key={item.value}
                value={item.value}
                disabled={item.disabled}
                className={cn("gap-2 [&>span[data-icon] svg]:size-4 [&>span[data-icon] svg]:shrink-0", itemClassName, item.className)}
              >
                {item.icon && <span data-icon="inline-start" className="flex size-4 shrink-0 items-center justify-center">{item.icon}</span>}
                {item.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        ) : (
          items.map((item) => (
            <DropdownMenuItem
              key={item.value}
              disabled={item.disabled}
              onSelect={() => onValueChange(item.value)}
              className={cn("[&_svg]:size-4 [&_svg]:shrink-0", itemClassName, item.className)}
            >
              {item.icon && <span data-icon="inline-start" className="flex size-4 shrink-0 items-center justify-center">{item.icon}</span>}
              {item.label}
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
