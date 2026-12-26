"use client";

export type ActionButtonVariant = "primary" | "secondary" | "subtle";

export interface ActionButtonData {
  id: string;
  label: string;
  icon?: string;
  title?: string;
  variant: ActionButtonVariant;
  active?: boolean;
}

export interface ActionButtonProps {
  data: ActionButtonData;
  onClick: () => void;
  className?: string;
}

const VARIANT_CLASSES: Record<ActionButtonVariant, string> = {
  primary: "btn btn-primary",
  secondary: "btn btn-secondary",
  subtle: "btn btn-subtle",
};

export default function ActionButton({ data, onClick, className }: ActionButtonProps) {
  const base = VARIANT_CLASSES[data.variant];
  const fullClass = [base, data.active ? "active" : "", className ?? ""].filter(Boolean).join(" ");

  return (
    <button type="button" className={fullClass} title={data.title} onClick={onClick}>
      {data.icon && <span className="btn-icon">{data.icon}</span>}
      {data.label}
    </button>
  );
}
