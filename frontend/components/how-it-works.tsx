"use client"

import { ChevronDown } from "lucide-react"
import { useState } from "react"

const STAGES = [
  {
    n: "01",
    tag: "Offline",
    title: "Learn the categories we have labels for",
    short:
      "A frozen OpenCLIP backbone turns each image into a vector. A small projection head is trained on 21 labelled categories with a supervised contrastive loss.",
    detail:
      "Only the projection head and classifier are trained — the backbone stays frozen, which is why the whole study fits in hours rather than weeks. The embedding objective and rejection rule were chosen from a grid of five losses (SupCon, ArcFace, CosFace, Center, Triplet-hard) against ten open-set detectors (MSP, Energy, MaxLogit, Prototype, Mahalanobis, OpenMax, LogitNorm, VOS, PostMax, MetaMax). Prototype distance won every row.",
  },
  {
    n: "02",
    tag: "Online",
    title: "Reject anything that does not fit",
    short:
      "Each incoming item is scored by its distance to the learned category prototypes. Anything past a calibrated threshold is flagged rather than guessed.",
    detail:
      "The threshold is calibrated on held-out data to accept 95% of genuine known items, so the false-rejection rate is a design decision rather than an accident. Model selection, threshold calibration and final reporting each use a separate disjoint pool, so no number is ever measured on data that shaped it.",
  },
  {
    n: "03",
    tag: "Online",
    title: "Group the rejects — in a different space",
    short:
      "Flagged items are clustered with HDBSCAN, but in a frozen SigLIP space rather than the space used for rejection.",
    detail:
      "This is the central finding. A space trained to separate the categories you already know has no signal keeping unseen categories apart from one another, so novel classes collapse together. Clustering in a separate frozen semantic space raised cluster ARI from 0.752 to 0.918 — improving on all six random splits, at p = 0.004.",
  },
  {
    n: "04",
    tag: "Online",
    title: "Give each group a name",
    short:
      "An image-captioning model describes representative members of each cluster; the head noun is extracted and a majority vote picks the name. No candidate list is supplied.",
    detail:
      "Across six splits, 67 of 71 discovered clusters received a name matching a real waste category. Names the system produced unaided include “sy needle” for syringes and “pile steel” for construction scrap. Because there is no vocabulary, the label space is genuinely open.",
  },
  {
    n: "05",
    tag: "Online",
    title: "Decide whether to trust it",
    short:
      "A confidence gate weighs cluster cohesion, size, naming agreement and rejection margin, then returns promote, defer or reject.",
    detail:
      "Deferred clusters are logged for a human rather than silently dropped — a deployed sorter must not contaminate a stream. This deliberately trades discovery recall for label purity, which is the right trade when a wrong category can spoil a whole batch.",
  },
  {
    n: "06",
    tag: "Online",
    title: "Learn it without forgetting",
    short:
      "Adopted categories are folded into the classifier using stored exemplars and knowledge distillation.",
    detail:
      "Naive fine-tuning destroyed previously discovered categories — they decayed to 14% accuracy within two sessions. The cause was BatchNorm statistics drifting inside the projection head. Freezing the projection during incremental updates cut forgetting from 0.306 to 0.036.",
  },
]

export function HowItWorks() {
  const [open, setOpen] = useState<number | null>(null)

  return (
    <section id="how-it-works">
      <div className="rounded-[1.75rem] glass p-7 sm:p-9">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            The pipeline
          </span>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Six stages, from unlabelled photo to learned category
          </h2>
          <p className="mt-3.5 text-pretty leading-relaxed text-muted-foreground">
            Stage one runs once. Stages two to six repeat every time a new batch
            of unsorted waste arrives. Open any stage for the detail and the
            measurement behind it.
          </p>
        </div>

        <ol className="mt-8 space-y-3">
          {STAGES.map((s, i) => {
            const isOpen = open === i
            return (
              <li
                key={s.n}
                className={`rounded-2xl glass-soft transition-all ${
                  isOpen ? "ring-1 ring-primary/35" : ""
                }`}
              >
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start gap-4 p-5 text-left"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-sm font-bold text-primary">
                    {s.n}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-secondary-foreground">
                        {s.tag}
                      </span>
                      <span className="text-[15px] font-semibold text-foreground">
                        {s.title}
                      </span>
                    </span>
                    <span className="mt-1.5 block text-[13px] leading-relaxed text-muted-foreground">
                      {s.short}
                    </span>
                  </span>
                  <ChevronDown
                    className={`mt-1 size-5 shrink-0 text-primary transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mx-5 mb-5 -mt-1 border-t border-border pt-3.5 text-[13px] leading-relaxed text-muted-foreground">
                    {s.detail}
                  </p>
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
