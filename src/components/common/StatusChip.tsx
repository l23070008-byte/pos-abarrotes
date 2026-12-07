import type { ReactNode } from "react";

interface StatusChipProps {
  children: ReactNode;
  variant?: "default" | "light" | "warning";
  title?: string;
}

export function StatusChip({ children, variant = "default", title }: StatusChipProps) {
  const className = ["status-chip"];

  if (variant === "light") className.push("status-chip-light");
  if (variant === "warning") className.push("status-chip-warning");

  return (
    <span className={className.join(" ")} title={title}>
      {children}
    </span>
  );
}
