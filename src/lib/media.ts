import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const MEDIA_BUCKET = "report-media";

/**
 * Photos are stored privately. Stored values are either a public demo path ("/images/...")
 * or a storage object path ("<userId>/<file>") that needs a short-lived signed link.
 */
export function useMediaUrl(path: string | null | undefined) {
  const isStorage = !!path && !path.startsWith("/") && !path.startsWith("http");
  const q = useQuery({
    queryKey: ["media", path],
    enabled: isStorage,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path!, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  if (!path) return null;
  return isStorage ? (q.data ?? null) : path;
}

export async function uploadMedia(userId: string, file: File, prefix = "report") {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > 8 * 1024 * 1024) throw new Error("Image must be 8 MB or smaller.");
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${userId}/${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;
  return path;
}
