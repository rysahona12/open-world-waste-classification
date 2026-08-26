"use client"

import { CheckCircle2, TrendingDown, TrendingUp } from "lucide-react"
import { useRouter } from "next/navigation"

const ROWS = [
  { metric: "Pseudo-label purity", base: "0.828", ours: "0.968", p: "0.0004", up: true },
  { metric: "Cluster ARI", base: "0.752", ours: "0.918", p: "0.0038", up: true },
  { metric: "Cluster purity", base: "0.907", ours: "0.973", p: "0.0050", up: true },
  { metric: "Avg. incremental accuracy", base: "0.814", ours: "0.858", p: "0.17", up: true },
  { metric: "Forgetting (lower is better)", base: "0.034", ours: "0.041", p: "0.74", up: false },
]

export function ResultsSection() {
  const router = useRouter()

  return (
    <section id="results">
      <div className="rounded-[1.75rem] glass p-7 sm:p-9">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Results
          </span>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Measured over six random category splits
          </h2>
          <p className="mt-3.5 text-pretty leading-relaxed text-muted-foreground">
            Forty-eight experimental runs. Each split reshuffles which
            categories are taught and which are withheld, so nothing below
            depends on a lucky draw. <i>p</i>-values are paired <i>t</i>-tests
            against the baseline.
          </p>
        </div>

        {/* main table */}
        <div className="mt-8 overflow-x-auto rounded-2xl glass-soft">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Metric
                </th>
                <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Baseline
                </th>
                <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-primary">
                  Ours
                </th>
                <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  p
                </th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => {
                const sig = parseFloat(r.p) < 0.05
                return (
                  <tr key={r.metric} className="border-b border-border/60 last:border-0">
                    <td className="px-5 py-3.5 text-foreground">{r.metric}</td>
                    <td className="px-5 py-3.5 tabular-nums text-muted-foreground">
                      {r.base}
                    </td>
                    <td
                      className={`px-5 py-3.5 tabular-nums font-semibold ${
                        sig ? "text-primary" : "text-foreground"
                      }`}
                    >
                      {r.ours}
                      {sig && (
                        <span className="ml-1.5 text-[10px] font-bold">***</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-muted-foreground">
                      {r.p}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2.5 px-1 text-[11.5px] text-muted-foreground">
          *** significant at p &lt; 0.01, improving on all six splits. Accuracy
          and forgetting differences are within noise — we do not claim them.
        </p>

        {/* three highlight cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <article className="rounded-2xl bg-primary/8 p-5 lift">
            <TrendingUp className="size-5 text-primary" />
            <h3 className="mt-3 text-sm font-semibold text-foreground">
              Two spaces beat one
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              Rejecting in a task-tuned space and discovering in a frozen
              semantic space raised purity from 0.828 to 0.968. This is the
              paper&apos;s main contribution.
            </p>
          </article>

          <article className="rounded-2xl bg-amber-500/8 p-5 lift">
            <TrendingDown className="size-5 text-amber-600" />
            <h3 className="mt-3 text-sm font-semibold text-foreground">
              A negative result we report
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              Blending a vision-language prior into the rejection score made it
              worse — AUROC fell from 0.97 to 0.65. Zero weight was selected on
              every split, so the prior is absent from the final system.
            </p>
          </article>

          <article className="rounded-2xl bg-secondary/70 p-5 lift">
            <CheckCircle2 className="size-5 text-primary" />
            <h3 className="mt-3 text-sm font-semibold text-foreground">
              Naming without a vocabulary
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              67 of 71 discovered clusters were given a name matching a real
              category, with no candidate list supplied — including
              &ldquo;sy needle&rdquo; for syringes.
            </p>
          </article>
        </div>

        {/* honest limitations */}
        <div className="mt-6 rounded-2xl border border-border p-5">
          <h3 className="text-sm font-semibold text-foreground">
            What it does not do well
          </h3>
          <ul className="mt-3 grid gap-2.5 text-[13px] leading-relaxed text-muted-foreground md:grid-cols-2">
            <li>
              <b className="text-foreground">Purity is bought with coverage.</b>{" "}
              Roughly 47% of flagged items are discarded as cluster noise rather
              than assigned to a category.
            </li>
            <li>
              <b className="text-foreground">Domain shift hurts.</b> On outside
              datasets, AUROC falls to 0.71 on TrashNet and 0.57 on TACO, whose
              in-the-wild photos differ most from our training images.
            </li>
            <li>
              <b className="text-foreground">The backbone is frozen.</b> We
              train only a projection head and classifier, which is efficient
              but leaves accuracy on the table.
            </li>
            <li>
              <b className="text-foreground">Six splits is not many.</b> Only
              the three purity and clustering results reach significance; we do
              not claim the rest.
            </li>
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-primary/8 px-6 py-5">
          <p className="text-sm text-muted-foreground">
            <b className="text-foreground">See it decide for itself.</b> Upload
            a category the model was never shown and watch it name one anyway.
          </p>
          <button
            onClick={() => router.push("/demo")}
            className="shrink-0 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/25 transition-shadow hover:shadow-lg"
          >
            Open the classifier
          </button>
        </div>
      </div>
    </section>
  )
}
