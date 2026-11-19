import { Moon, Sun, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";
import { useI18n } from "@/lib/i18n";

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <Button variant="ghost" size="icon" onClick={toggle} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  );
}

export function LanguageToggle() {
  const { lang, setLang } = useI18n();
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setLang(lang === "en" ? "ta" : "en")}
      aria-label={lang === "en" ? "Switch to Tamil" : "Switch to English"}
      className="gap-1.5"
    >
      <Languages />
      {lang === "en" ? "தமிழ்" : "English"}
    </Button>
  );
}
