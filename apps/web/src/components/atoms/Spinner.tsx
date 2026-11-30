import { Loader2 } from "lucide-react";

export const Spinner = ({ label = "Carregando" }: { label?: string }) => (
  <div role="status" className="flex items-center justify-center gap-2 p-8 text-muted-foreground">
    <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> <span className="text-sm">{label}...</span>
  </div>
);
