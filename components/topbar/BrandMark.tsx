"use client";

import type { TopBarBrandData } from "./useTopBarModel";

interface BrandMarkProps {
  data: TopBarBrandData;
}

export default function BrandMark({ data }: BrandMarkProps) {
  return (
    <div className="brand">
      <div className="brand-emblem" aria-hidden="true">
        <svg viewBox="0 0 36 36" fill="none">
          <polygon points="18,3 33,11 18,19 3,11" fill="#E8A086" />
          <polygon points="3,11 18,19 18,33 3,25" fill="#7EA5A2" />
          <polygon points="33,11 18,19 18,33 33,25" fill="#5D8482" />
          <polygon points="18,9 22,17 14,17" fill="#FAF7F3" />
        </svg>
      </div>
      <div>
        <h1 className="brand-title">{data.title}</h1>
        <p className="brand-subtitle">{data.subtitle}</p>
      </div>
    </div>
  );
}
