"use client"

import { CircleDot, Cpu, Leaf, Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

const API = process.env.NEXT_PUBLIC_API_URL ?? ""

type Health = {
  n_classes: number
  detector: string
  threshold: number
  base_classes: string[]
  discovered_classes: string[]
  never_seen_classes: string[]
}

export function SidePanels() {
  const [h, setH] = useState<Health | null>(null)
  const [down, setDown] = useState(false)
  const router = useRouter()

  useEffect(() => {
    fetch(`${API}/health`).then((r) => r.json()).then(setH).catch(() => setDown(true))
  }, [])

  return (
    <aside className="flex flex-col gap-4">
      <section className="rounded-[1.5rem] glass p-5">
        <header className="flex items-center gap-2">
          <Cpu className="size-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">
            Deployed model
          </h3>
        </header>

        {!h && !down && (
          <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" /> connecting…
          </p>
        )}

        {down && (
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Model server offline. Start{" "}
            <code className="rounded bg-secondary px-1 py-0.5 text-[10px]">
              backend/START_BACKEND.bat
            </code>{" "}
            and refresh.
          </p>
        )}

        {h && (
          <>
            <dl className="mt-4 space-y-2.5 text-xs">
              {[
                ["Categories", String(h.n_classes)],
                ["Taught", String(h.base_classes.length)],
                ["Self-discovered", String(h.discovered_classes.length)],
                ["Withheld", String(h.never_seen_classes.length)],
                ["Rejection rule", h.detector],
                ["Threshold", h.threshold.toFixed(3)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-semibold tabular-nums text-foreground">
                    {v}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-4 border-t border-border pt-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                Found without labels
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {h.discovered_classes.map((c) => (
                  <span
                    key={c}
                    className="rounded-full bg-primary/12 px-2.5 py-1 text-[10.5px] font-medium text-primary"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>

            <button
              onClick={() => router.push("/demo")}
              className="mt-4 w-full rounded-full bg-primary py-2.5 text-xs font-semibold text-primary-foreground shadow-md shadow-primary/25 transition-shadow hover:shadow-lg"
            >
              Try it now
            </button>
          </>
        )}
      </section>

      <section className="rounded-[1.5rem] glass p-5">
        <header className="flex items-center gap-2">
          <Leaf className="size-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">
            Why it matters
          </h3>
        </header>
        <ul className="mt-3.5 space-y-3 text-xs leading-relaxed text-muted-foreground">
          {[
            "One misfiled item can contaminate an entire recycling batch.",
            "Packaging changes constantly — a fixed category list is stale the day it ships.",
            "Flagging an unfamiliar item for review costs far less than guessing wrong.",
          ].map((t) => (
            <li key={t} className="flex gap-2.5">
              <CircleDot className="mt-0.5 size-3.5 shrink-0 text-primary" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-[1.5rem] glass p-5">
        <h3 className="text-sm font-semibold text-foreground">Dataset</h3>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          TriCascade — 35,264 images, 36 categories, nine waste streams.
          Twenty-one categories were labelled for training; the rest were
          withheld and revealed unlabelled across three sessions.
        </p>
        <div className="mt-3.5 grid grid-cols-3 gap-2 text-center">
          {[
            ["35k", "images"],
            ["36", "categories"],
            ["9", "streams"],
          ].map(([v, l]) => (
            <div key={l} className="rounded-xl bg-secondary/60 py-2.5">
              <p className="text-base font-bold text-foreground">{v}</p>
              <p className="text-[10px] text-muted-foreground">{l}</p>
            </div>
          ))}
        </div>
      </section>
    </aside>
  )
}
