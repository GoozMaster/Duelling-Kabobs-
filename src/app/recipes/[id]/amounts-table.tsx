/**
 * Stands in for the ingredient list on a recipe that is all ratios (Coffee):
 * the same card, with the amounts as a table. The first row is the header.
 */
export function AmountsTable({ rows: [head, ...body] }: { rows: string[][] }) {
  return (
    <section
      aria-labelledby="amounts-title"
      className="overflow-hidden rounded-[var(--sk-radius-lg)] border-[3px] border-[var(--sk-outline)] bg-[var(--sk-surface-raised)] shadow-[var(--sk-shadow-pop)]"
    >
      <div className="border-b-[3px] border-[var(--sk-outline)] bg-[var(--sk-yellow)] px-5 py-4 text-[var(--sk-on-yellow)]">
        <h2 id="amounts-title" className="font-display text-2xl leading-none">
          Measurements
        </h2>
      </div>
      <table
        aria-labelledby="amounts-title"
        className="w-full table-fixed border-collapse text-left text-[17px] tabular-nums"
      >
        <thead>
          <tr className="border-b-2 border-[var(--sk-outline)] bg-[var(--sk-sand)] text-[var(--sk-ink)]">
            {head.map((cell, i) => (
              <th key={i} scope="col" className="px-3 py-2.5 font-semibold first:pl-5 last:pr-5">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, r) => (
            <tr
              key={r}
              className="border-b border-[var(--sk-outline)]/12 last:border-b-0"
            >
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="py-2.5 pr-3 pl-5 font-semibold">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="px-3 py-2.5 last:pr-5">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
