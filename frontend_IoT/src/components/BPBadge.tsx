import { Activity } from "lucide-react";
import type { BPCategory } from "../types/api";
import { BP_CATEGORIES, classifyBloodPressure } from "../utils/medical";

interface BPBadgeProps {
  category?: BPCategory | "";
  sys?: number;
  dia?: number;
  short?: boolean;
}

export function BPBadge({ category, sys, dia, short = false }: BPBadgeProps) {
  const resolvedCategory =
    category || (sys !== undefined && dia !== undefined ? classifyBloodPressure(sys, dia) : null);

  if (!resolvedCategory) {
    return <span className="badge badge-neutral">Не определено</span>;
  }

  const meta = BP_CATEGORIES[resolvedCategory];

  return (
    <span className={`badge badge-${meta.tone}`} title={meta.description}>
      {short ? meta.shortLabel : meta.label}
    </span>
  );
}

export function ArrhythmiaBadge() {
  return (
    <span className="badge badge-danger" title="Устройство зафиксировало признаки аритмии">
      <Activity size={12} />
      Аритмия
    </span>
  );
}
