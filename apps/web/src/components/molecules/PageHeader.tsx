import type { ReactNode } from "react";

export const PageHeader = ({ title, action }: { title: string; action?: ReactNode }) => (
  <div className="flex items-center justify-between gap-3">
    <h1 className="text-2xl font-semibold">{title}</h1>
    {action}
  </div>
);
