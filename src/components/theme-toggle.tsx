import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "lucide-react";
import { GenericButton } from "@/components/generic-button";

const themeStorageKey = "rest-client-theme";

export function ThemeToggle() {
  const [dark, setDark] = useState(() =>
    typeof window !== "undefined"
      ? window.localStorage.getItem(themeStorageKey) !== "light"
      : true,
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    window.localStorage.setItem(themeStorageKey, dark ? "dark" : "light");
  }, [dark]);

  return (
    <GenericButton
      variant="ghost"
      icon={dark ? <SunIcon /> : <MoonIcon />}
      className="size-7 p-0 text-muted-foreground"
      onClick={() => setDark((value) => !value)}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
    />
  );
}
