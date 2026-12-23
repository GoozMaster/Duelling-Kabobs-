"use client"

import { useState } from "react"

import type { InstructionBlock } from "@/lib/instructions"

/** Reference numbers inside a method. Scrolls sideways where it does not fit. */
function MethodTable({ rows: [head, ...body] }: { rows: string[][] }) {
  return (
    <div
      role="region"
      aria-label="Amounts table"
      tabIndex={0}
      className="focus-visible:ring-ring/50 overflow-x-auto rounded-[var(--sk-radius-md)] border-[3px] border-[var(--sk-outline)] focus-visible:ring-[3px] focus-visible:outline-none"
    >
      <table className="w-full border-collapse text-left text-base tabular-nums">
        <thead>
          <tr className="bg-[var(--sk-yellow)] text-[var(--sk-on-yellow)]">
            {head.map((cell, i) => (
              <th key={i} scope="col" className="px-3 py-2.5 align-bottom font-semibold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, r) => (
            <tr key={r} className="border-t-2 border-[var(--sk-outline)]/15">
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="min-w-32 px-3 py-2.5 font-semibold">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="px-3 py-2.5 whitespace-nowrap">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * The method, as a checklist: tick a step to strike it through, "Reset" clears
 * every tick. State is plain component state on purpose, so every page load
 * starts unticked — a half-finished tick list from a previous cook would be
 * wrong the next time.
 *
 * The panel uses a sand-tinted surface (a token that has its own night value)
 * so the method reads as a distinct block against the page and the white
 * ingredient card.
 */
export function MethodSteps({ blocks }: { blocks: InstructionBlock[] }) {
  const [done, setDone] = useState<ReadonlySet<number>>(new Set())

  function toggle(index: number) {
    setDone((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  return (
    <div className="flex max-w-[68ch] flex-col gap-5 rounded-[var(--sk-radius-lg)] border-[3px] border-[var(--sk-outline)] bg-[var(--sk-surface-raised)] p-5 text-[var(--sk-ink)] shadow-[var(--sk-shadow-pop)] sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <span className="text-base font-semibold">
          {done.size} of {blocks.filter((b) => b.kind === "step").length} steps done
        </span>
        <button
          type="button"
          onClick={() => setDone(new Set())}
          disabled={done.size === 0}
          className="inline-flex items-center rounded-[var(--sk-radius-pill)] border-2 border-[var(--sk-outline)] bg-[var(--sk-surface-raised)] px-4 py-1 text-base font-semibold shadow-[var(--sk-shadow-press)] transition-[box-shadow,transform] duration-100 ease-[var(--sk-ease-press)] hover:-translate-y-0.5 hover:shadow-[var(--sk-shadow-sticker)] focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50 disabled:hover:translate-y-0"
        >
          Reset
        </button>
      </div>

      {blocks.map((block, index) =>
        block.kind === "table" ? (
          <MethodTable key={index} rows={block.rows} />
        ) : block.kind === "heading" ? (
          <h3 key={index} className="font-display text-xl">
            {block.text}
          </h3>
        ) : (
          <label
            key={index}
            className="flex cursor-pointer items-start gap-3 text-lg leading-[1.7]"
          >
            <input
              type="checkbox"
              checked={done.has(index)}
              onChange={() => toggle(index)}
              className="mt-[0.6em] size-5 shrink-0 cursor-pointer accent-[var(--sk-teal)]"
            />
            <span className={done.has(index) ? "line-through opacity-60" : undefined}>
              {block.text}
            </span>
          </label>
        ),
      )}
    </div>
  )
}
