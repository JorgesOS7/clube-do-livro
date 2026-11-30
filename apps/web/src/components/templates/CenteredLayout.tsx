import type { ReactNode } from "react";

export const CenteredLayout = ({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) => (
  <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Clube do Livro</p>
      <h1 className="mt-1 text-3xl font-semibold">{title}</h1>
      {subtitle && <p className="mt-2 text-muted-foreground">{subtitle}</p>}
    </div>
    {children}
  </div>
);
