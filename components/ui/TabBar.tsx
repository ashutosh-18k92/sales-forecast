"use client";

export interface TabOption {
  id: string;
  label: string;
  badgeCount?: number;
}

export interface TabBarProps {
  tabs: TabOption[];
  activeId: string;
  onSelect: (id: string) => void;
  className?: string;
}

export default function TabBar({ tabs, activeId, onSelect, className }: TabBarProps) {
  return (
    <div className={className ? `studio-tabs ${className}` : "studio-tabs"} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={activeId === tab.id}
          className={`studio-tab${activeId === tab.id ? " active" : ""}`}
          onClick={() => onSelect(tab.id)}
        >
          {tab.label}
          {typeof tab.badgeCount === "number" && (
            <span className="badge-count">{tab.badgeCount}</span>
          )}
        </button>
      ))}
    </div>
  );
}
