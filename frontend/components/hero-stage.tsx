"use client"

import { ArrowRight, Play, Sparkles } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { DemoVideoModal } from "./demo-video-modal"

const API = process.env.NEXT_PUBLIC_API_URL ?? ""

type Props = {
  /** Supplied by the tabbed page so in-page links switch tab, not scroll. */
  onNavigate?: (id: "overview" | "how-it-works" | "results" | "team") => void
}

export function HeroStage({ onNavigate }: Props) {
  const router = useRouter()
  const [video, setVideo] = useState(false)
  const [h, setH] = useState<{
    n_classes: number
    base_classes: string[]
    discovered_classes: string[]
    never_seen_classes: string[]
  } | null>(null)

  useEffect(() => {
    fetch(`${API}/health`).then((r) => r.json()).then(setH).catch(() => setH(null))
  }, [])

  return (
    <section
      id="overview"
      className="relative overflow-hidden rounded-[1.75rem] glass p-7 sm:p-10"
    >
      <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-20 size-80 rounded-full bg-chart-2/20 blur-3xl" />

      <div className="relative">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary">
          <Sparkles className="size-3.5" />
          Capstone 2026 · ECE · North South University
        </span>

        <h1 className="mt-5 text-balance text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[3.35rem]">
          Waste sorting that knows
          <br />
          <span className="text-primary">what it doesn&apos;t know.</span>
        </h1>

        <p className="mt-5 max-w-2xl text-pretty text-[15px] leading-relaxed text-muted-foreground">
          A conventional classifier files every unfamiliar item under whichever
          category looks closest, quietly contaminating the recycling stream.
          Ours rejects what it has never seen, groups those rejects, names them
          with no predefined list, and learns them — without forgetting what it
          already knew.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            onClick={() => router.push("/demo")}
            className="group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/35"
          >
            Try the live classifier
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </button>
          <button
            onClick={() => setVideo(true)}
            className="inline-flex items-center gap-2 rounded-full glass-soft px-6 py-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-card"
          >
            <Play className="size-4 text-primary" fill="currentColor" />
            Watch the demo
          </button>
          <button
            onClick={() => onNavigate?.("how-it-works")}
            className="text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            How it works
          </button>
        </div>

        {h && (
          <div className="mt-7 inline-flex flex-wrap items-center gap-2 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            <span className="font-semibold text-foreground">Model online</span>
            <span className="text-muted-foreground">
              {h.n_classes} categories ·{" "}
              <b className="text-primary">
                {h.discovered_classes.length} discovered by the system itself
              </b>{" "}
              · {h.never_seen_classes.length} deliberately withheld
            </span>
          </div>
        )}

        <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["35,264", "training images"],
            ["36", "waste categories"],
            ["98.3%", "closed-set accuracy"],
            ["0.97", "unknown-detection AUROC"],
          ].map(([v, l]) => (
            <div key={l} className="rounded-2xl glass-soft px-4 py-3.5 lift">
              <dt className="text-2xl font-bold tracking-tight text-foreground">
                {v}
              </dt>
              <dd className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                {l}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <DemoVideoModal open={video} onClose={() => setVideo(false)} />
    </section>
  )
}
