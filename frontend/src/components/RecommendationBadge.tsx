import type { Recommendation } from "../types/app";

interface RecommendationBadgeProps {
  recommendation: Recommendation;
}

const styles: Record<Recommendation, string> = {
  "Strong Long": "bg-emerald-100 text-emerald-800 border-emerald-200",
  Long: "bg-teal-100 text-teal-800 border-teal-200",
  Neutral: "bg-slate-100 text-slate-700 border-slate-200",
  Short: "bg-amber-100 text-amber-800 border-amber-200",
  "Strong Short": "bg-rose-100 text-rose-800 border-rose-200",
};

function RecommendationBadge({ recommendation }: RecommendationBadgeProps) {
  return (
    <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${styles[recommendation]}`}>
      {recommendation}
    </span>
  );
}

export default RecommendationBadge;

