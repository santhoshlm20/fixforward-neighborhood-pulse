import { lazy, Suspense } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const Inner = lazy(() => import("./location-picker-inner"));

export function LocationPicker(props: { value: [number, number]; onChange: (v: [number, number]) => void; className?: string }) {
  const fb = <div className={cn("animate-pulse rounded-2xl bg-muted", props.className)} />;
  return (
    <ClientOnly fallback={fb}>
      <Suspense fallback={fb}>
        <Inner {...props} className={cn("overflow-hidden rounded-2xl border", props.className)} />
      </Suspense>
    </ClientOnly>
  );
}
