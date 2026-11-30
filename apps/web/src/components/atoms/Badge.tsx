import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const tones = {
  terracotta: "bg-primary-soft text-primary-soft-foreground",
  olive: "bg-olive-soft text-olive-soft-foreground",
  neutral: "bg-muted text-muted-foreground",
};

export function Badge({ tone = "neutral", className, ...p }: HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof tones }) {
  return <span className={cn("inline-flex items-center rounded-pill px-3 py-1 text-xs font-semibold", tones[tone], className)} {...p} />;
}
