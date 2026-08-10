import { useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GenericDropdownMenu } from "@/components/generic-dropdown-menu";
import { cn } from "@/lib/utils";
import { MoreHorizontalIcon } from "lucide-react";

export interface GenericTab {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

type GenericTabsProps = Omit<ComponentProps<typeof Tabs>, "children"> & {
  tabs: GenericTab[];
  listClassName?: string;
  responsive?: "standard" | "relaxed";
};

export function GenericTabs({ tabs, listClassName, className, responsive = "standard", onValueChange, ...props }: GenericTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [visibleCount, setVisibleCount] = useState(tabs.length);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const updateVisibleTabs = () => {
      const widths = triggerRefs.current.slice(0, tabs.length).map((trigger) => trigger?.offsetWidth ?? 0);
      if (widths.some((width) => width === 0)) return;

      const gap = Number.parseFloat(getComputedStyle(list).columnGap) || 0;
      const totalWidth = widths.reduce((total, width) => total + width, 0) + gap * Math.max(0, widths.length - 1);
      if (totalWidth <= list.clientWidth) {
        setVisibleCount(tabs.length);
        return;
      }

      const overflowWidth = 44;
      const availableWidth = Math.max(0, list.clientWidth - overflowWidth - gap);
      let usedWidth = 0;
      let nextVisibleCount = 0;
      for (const width of widths) {
        const nextWidth = usedWidth + width + (nextVisibleCount > 0 ? gap : 0);
        if (nextWidth > availableWidth) break;
        usedWidth = nextWidth;
        nextVisibleCount += 1;
      }
      setVisibleCount(Math.max(0, nextVisibleCount));
    };

    updateVisibleTabs();
    const observer = new ResizeObserver(updateVisibleTabs);
    observer.observe(list);
    return () => observer.disconnect();
  }, [tabs]);

  const hiddenTabs = tabs.slice(visibleCount);

  return (
    <Tabs {...props} onValueChange={onValueChange} className={cn("generic-tabs-root min-w-0", responsive === "relaxed" && "generic-tabs-relaxed", className)}>
      <TabsList ref={listRef} className={cn("relative w-full max-w-full justify-start overflow-hidden", listClassName)}>
        {tabs.map((tab, index) => (
          <TabsTrigger
            key={tab.value}
            ref={(element) => { triggerRefs.current[index] = element; }}
            value={tab.value}
            disabled={tab.disabled}
            className={cn(
              "generic-tabs-trigger shrink-0 gap-1.5 [&_svg]:size-4 [&_svg]:shrink-0",
              tab.icon && "generic-tabs-has-icon",
              index >= visibleCount && "invisible absolute pointer-events-none",
            )}
          >
            {tab.icon && <span data-icon="inline-start" className="generic-tabs-icon flex size-4 shrink-0 items-center justify-center">{tab.icon}</span>}
            <span className="generic-tabs-label">{tab.label}</span>
          </TabsTrigger>
        ))}
        {hiddenTabs.length > 0 && (
          <GenericDropdownMenu
            value=""
            selection="action"
            onValueChange={onValueChange ?? (() => undefined)}
            containerClassName="ml-auto shrink-0"
            trigger={<MoreHorizontalIcon />}
            triggerClassName="flex size-8 items-center justify-center rounded-sm p-0 hover:bg-slate-800"
            contentClassName="border-slate-700 bg-slate-900 text-slate-100"
            items={hiddenTabs.map((tab) => ({
              value: tab.value,
              label: tab.label,
              icon: tab.icon,
              disabled: tab.disabled,
            }))}
          />
        )}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab.value} value={tab.value}>
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
