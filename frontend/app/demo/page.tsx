"use client"

import { useEffect, useRef, useState } from "react"
import { SiteNavbar } from "@/components/site-navbar"

const API = process.env.NEXT_PUBLIC_API_URL ?? ""

type Proto = { class: string; similarity: number }
type Exemplar = { url: string; class: string; similarity: number }
type Health = {
  n_classes: number
  detector: string
  threshold: number
  base_classes: string[]
  discovered_classes: string[]
  never_seen_classes: string[]
}

type Result = {
  is_unknown: boolean
  rejection: {
    score: number
    threshold: number
    margin: number
    detector: string
    verdict: string
  }
  prediction: {
    class: string
    confidence: number
    waste_stream: string
    biodegradable: string
  } | null
  nearest_known_class: { class: string; similarity: number }
  explanations: {
    prototype_similarity: Proto[]
    grad_cam_base64?: string
    nearest_exemplars?: Exemplar[]
  }
  open_vocabulary_naming?: {
    caption: string | null
    proposed_name: string | null
    note: string
  }
}

export default function DemoPage() {
  const [health, setHealth] = useState<Health | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch(`${API}/health`)
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => setHealth(null))
  }, [])

  async function handleFile(file: File) {
    setError(null)
    setResult(null)
    setPreview(URL.createObjectURL(file))
    setBusy(true)
    try {
      const body = new FormData()
      body.append("file", file)
      const res = await fetch(`${API}/predict`, { method: "POST", body })
      if (!res.ok) throw new Error(`server returned ${res.status}`)
      setResult(await res.json())
    } catch (e) {
      setError(
        e instanceof Error
          ? `${e.message}. Is the backend window still running?`
          : "request failed",
      )
    } finally {
      setBusy(false)
    }
  }

  const pct = (v: number) => `${(v * 100).toFixed(1)}%`
  const gaugePos = result
    ? Math.max(3, Math.min(97, (0.5 + result.rejection.margin / 4) * 100))
    : 50

  // never hardcode class lists — they change whenever the model is retrained
  const unseen = (health?.never_seen_classes ?? []).filter(
    (c) => c !== "Animal Dead Body",
  )

  return (
    <main className="page-bg min-h-screen w-full p-4 sm:p-6 lg:p-8">
      <div className="relative mx-auto w-full max-w-7xl rounded-[2rem] glass p-4 sm:p-6">
        <SiteNavbar />

        <header className="mt-6 px-1">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Live classifier
          </h1>
          <p className="mt-2.5 max-w-3xl text-pretty text-sm leading-relaxed text-muted-foreground">
            {health ? (
              <>
                This model knows <b className="text-foreground">{health.n_classes}</b>{" "}
                waste categories &mdash;{" "}
                <b className="text-foreground">{health.base_classes.length}</b> it
                was taught, and{" "}
                <b className="text-primary">
                  {health.discovered_classes.length} it discovered and named on
                  its own
                </b>
                . Show it anything else and it will say so, then propose a name
                using no predefined list.
              </>
            ) : (
              "Connecting to the model…"
            )}
          </p>
        </header>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[21rem_1fr]">
          {/* ─── upload ─── */}
          <section className="rounded-[1.5rem] glass p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Upload an image
            </h2>

            <div
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                const f = e.dataTransfer.files?.[0]
                if (f) handleFile(f)
              }}
              className="mt-3 flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-border bg-secondary/30 transition-colors hover:border-primary/60 hover:bg-primary/5"
            >
              {preview ? (
                <img
                  src={preview}
                  alt="uploaded waste item"
                  className="h-full w-full object-cover"
                />
              ) : (
                <p className="px-6 text-center text-sm text-muted-foreground">
                  Click, or drop an image here
                </p>
              )}
            </div>

            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) handleFile(f)
              }}
            />

            {busy && (
              <p className="mt-4 text-sm text-muted-foreground">
                Analysing… unknown items take a few seconds to caption.
              </p>
            )}
            {error && (
              <p className="mt-4 rounded-xl bg-destructive/10 p-3 text-xs leading-relaxed text-destructive">
                {error}
              </p>
            )}

            {health && (
              <>
                <div className="mt-5 border-t border-border pt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-600">
                    Never shown to the model
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {unseen.map((c) => (
                      <span
                        key={c}
                        className="rounded-full bg-amber-500/12 px-2.5 py-1 text-[10.5px] font-medium text-amber-700"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                    Discovered by the system
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {health.discovered_classes.map((c) => (
                      <span
                        key={c}
                        className="rounded-full bg-primary/12 px-2.5 py-1 text-[10.5px] font-medium text-primary"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>

          {/* ─── results ─── */}
          <section className="space-y-4">
            {!result && !busy && (
              <div className="flex h-72 items-center justify-center rounded-[1.5rem] glass-soft">
                <p className="text-sm text-muted-foreground">
                  Results will appear here
                </p>
              </div>
            )}

            {result && (
              <>
                <div
                  className={`rounded-[1.5rem] p-6 ring-1 ${
                    result.is_unknown
                      ? "bg-amber-500/10 ring-amber-500/35"
                      : "bg-primary/10 ring-primary/35"
                  }`}
                >
                  {result.is_unknown ? (
                    <>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                        Unknown category detected
                      </p>
                      <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-foreground">
                        {result.open_vocabulary_naming?.proposed_name ??
                          "unnamed"}
                      </h2>
                      {result.open_vocabulary_naming?.caption && (
                        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                          Described by the captioning model as &ldquo;
                          {result.open_vocabulary_naming.caption}&rdquo; —
                          proposed with <b>no candidate list</b> supplied.
                        </p>
                      )}
                      <p className="mt-2 text-sm text-muted-foreground">
                        Closest known category:{" "}
                        <b className="text-foreground">
                          {result.nearest_known_class.class}
                        </b>{" "}
                        ({pct(result.nearest_known_class.similarity)}) — not
                        close enough to accept.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                        Known category
                      </p>
                      <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-foreground">
                        {result.prediction?.class}
                      </h2>
                      <p className="mt-2.5 text-sm text-muted-foreground">
                        <b className="text-foreground">
                          {pct(result.prediction?.confidence ?? 0)}
                        </b>{" "}
                        confident · {result.prediction?.waste_stream} ·{" "}
                        {result.prediction?.biodegradable}
                      </p>
                    </>
                  )}
                </div>

                <div className="rounded-[1.5rem] glass-soft p-5">
                  <h3 className="text-sm font-semibold text-foreground">
                    Rejection score
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Distance from the known-category prototypes, against a
                    threshold calibrated on held-out data. This is the decision
                    itself, not an approximation of it.
                  </p>
                  <div className="relative mt-4 h-2.5 rounded-full bg-gradient-to-r from-primary/55 to-amber-500/55">
                    <div className="absolute inset-y-[-4px] left-1/2 w-0.5 bg-foreground/50" />
                    <div
                      className="absolute -top-[7px] size-[17px] -translate-x-1/2 rounded-full border-[3px] border-background bg-foreground shadow transition-all"
                      style={{ left: `${gaugePos}%` }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
                    <span>known</span>
                    <span>
                      threshold {result.rejection.threshold.toFixed(3)}
                    </span>
                    <span>unknown</span>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    score{" "}
                    <b className="tabular-nums text-foreground">
                      {result.rejection.score.toFixed(3)}
                    </b>{" "}
                    · margin{" "}
                    <b className="tabular-nums text-foreground">
                      {result.rejection.margin > 0 ? "+" : ""}
                      {result.rejection.margin.toFixed(3)}
                    </b>
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  <div className="rounded-[1.5rem] glass-soft p-5">
                    <h3 className="text-sm font-semibold text-foreground">
                      Similarity to each category
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      The model&apos;s reasoning, not a story told about it.
                    </p>
                    <ul className="mt-4 space-y-2.5">
                      {result.explanations.prototype_similarity.map((p) => (
                        <li key={p.class}>
                          <div className="flex justify-between text-xs">
                            <span className="text-foreground">{p.class}</span>
                            <span className="tabular-nums text-muted-foreground">
                              {p.similarity.toFixed(3)}
                            </span>
                          </div>
                          <div className="mt-1 h-2 rounded-full bg-border">
                            <div
                              className="h-2 rounded-full bg-primary transition-all"
                              style={{
                                width: `${Math.max(2, Math.min(100, p.similarity * 100))}%`,
                              }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {result.explanations.grad_cam_base64 && (
                    <div className="rounded-[1.5rem] glass-soft p-5">
                      <h3 className="text-sm font-semibold text-foreground">
                        Where the model looked
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Grad-CAM over the final transformer block.
                      </p>
                      <img
                        src={`data:image/jpeg;base64,${result.explanations.grad_cam_base64}`}
                        alt="Grad-CAM heatmap"
                        className="mt-3 w-full rounded-xl"
                      />
                    </div>
                  )}
                </div>

                {result.explanations.nearest_exemplars && (
                  <div className="rounded-[1.5rem] glass-soft p-5">
                    <h3 className="text-sm font-semibold text-foreground">
                      Most similar training images
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      What the model is reminded of.
                    </p>
                    <div className="mt-3 grid grid-cols-5 gap-3">
                      {result.explanations.nearest_exemplars.map((ex, i) => (
                        <figure key={i}>
                          <img
                            src={`${API}${ex.url}`}
                            alt={ex.class}
                            className="aspect-square w-full rounded-xl object-cover"
                          />
                          <figcaption className="mt-1.5 truncate text-[10.5px] text-muted-foreground">
                            {ex.class}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
