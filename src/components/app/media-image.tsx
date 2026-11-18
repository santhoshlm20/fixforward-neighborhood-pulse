import { ImageOff } from "lucide-react";
import { useMediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

export function MediaImage({ path, alt, className }: { path: string | null | undefined; alt: string; className?: string }) {
  const url = useMediaUrl(path);
  if (!path)
    return (
      <div className={cn("grid place-items-center bg-muted text-muted-foreground", className)}>
        <ImageOff className="size-5" aria-label="No photo" />
      </div>
    );
  if (!url) return <div className={cn("animate-pulse bg-muted", className)} aria-label="Loading photo" />;
  return <img src={url} alt={alt} loading="lazy" className={cn("object-cover", className)} />;
}
