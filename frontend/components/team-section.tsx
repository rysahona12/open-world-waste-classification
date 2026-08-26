"use client"

import { GraduationCap, Users } from "lucide-react"

/* ─────────────────────────────────────────────────────────────
   EDIT THESE. Put your real names and IDs in.
   ───────────────────────────────────────────────────────────── */
const TEAM = [
  { name: "Raisa Mahabub Ahona", id: "2121565642" },
  { name: "Sumaya Suimee", id: "2211218042" },
]

const SUPERVISOR = { name: "Dr. Riasat Khan", title: "Associate Professor, ECE" }

export function TeamSection() {
  const initials = (n: string) =>
    n
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase()

  return (
    <section id="team">
      <div className="rounded-[1.75rem] glass p-7 sm:p-9">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            The team
          </span>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Capstone Design Project, Summer 2026
          </h2>
          <p className="mt-3.5 leading-relaxed text-muted-foreground">
            Department of Electrical and Computer Engineering, North South
            University.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {TEAM.map((m) => (
            <article
              key={m.name}
              className="flex items-center gap-3.5 rounded-2xl glass-soft p-4 lift"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-sm font-bold text-primary">
                {initials(m.name)}
              </span>
              <span className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {m.name}
                </p>
                <p className="text-xs text-muted-foreground">{m.id}</p>
              </span>
            </article>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-3.5 rounded-2xl bg-primary/8 p-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <GraduationCap className="size-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">
              {SUPERVISOR.name}
            </p>
            <p className="text-xs text-muted-foreground">{SUPERVISOR.title}</p>
          </div>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-border p-5 text-[13px] leading-relaxed text-muted-foreground">
          <Users className="mt-0.5 size-4 shrink-0 text-primary" />
          <p>
            Built on a frozen OpenCLIP ViT-B/16 backbone with a
            supervised-contrastive projection head, prototype-distance
            rejection, SigLIP-space clustering and BLIP open-vocabulary naming.
            The classifier runs locally — no image ever leaves the machine.
          </p>
        </div>
      </div>
    </section>
  )
}
