import type { ReactNode } from "react";
import type { ButtonProps } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { LoaderCircleIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface GenericButtonProps extends ButtonProps {
  icon?: ReactNode;
  loading?: boolean;
  disableShadow?: boolean;
}

export function GenericButton({
  icon,
  loading = false,
  disabled,
  disableShadow = false,
  children,
  ...props
}: GenericButtonProps) {
  return (
    <Button {...props} className={cn(
      "gap-2 transition-all duration-150 hover:-translate-y-px active:translate-y-px active:scale-[0.98] [&_svg]:size-4 [&_svg]:shrink-0",
      !disableShadow && "shadow-sm hover:shadow-md",
      props.className,
    )} disabled={disabled || loading}>
      {loading ? <LoaderCircleIcon aria-hidden="true" className="animate-spin" /> : icon}
      {children}
    </Button>
  );
}
