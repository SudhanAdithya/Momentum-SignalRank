interface SummaryCardsProps {
  items: { label: string; value: string }[];
}

function SummaryCards({ items }: SummaryCardsProps) {
  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((card) => (
        <article key={card.label} className="metric-card">
          <p className="text-sm text-slate-500">{card.label}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{card.value}</p>
        </article>
      ))}
    </section>
  );
}

export default SummaryCards;

