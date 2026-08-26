"use client"

import { useState } from "react"
import { HeroStage } from "@/components/hero-stage"
import { HowItWorks } from "@/components/how-it-works"
import { ResultsSection } from "@/components/results-section"
import { SidePanels } from "@/components/side-panels"
import { SiteNavbar } from "@/components/site-navbar"
import { TeamSection } from "@/components/team-section"

export type TabId = "overview" | "how-it-works" | "results" | "team"

export default function Page() {
  const [tab, setTab] = useState<TabId>("overview")

  const change = (t: TabId) => {
    setTab(t)
    // keep the reader at the top; the panel swaps in place rather than scrolling
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  return (
    <main className="page-bg min-h-screen w-full p-4 sm:p-6 lg:p-8">
      <div className="relative mx-auto w-full max-w-7xl rounded-[2rem] glass p-4 sm:p-6">
        <SiteNavbar active={tab} onChange={change} />

        {/* `key` forces a remount so the fade replays on every switch */}
        <div key={tab} className="tab-panel mt-5">
          {tab === "overview" && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_20rem]">
              <HeroStage onNavigate={change} />
              <SidePanels />
            </div>
          )}
          {tab === "how-it-works" && <HowItWorks />}
          {tab === "results" && <ResultsSection />}
          {tab === "team" && <TeamSection />}
        </div>

        <footer className="mt-6 rounded-[1.5rem] glass-soft px-6 py-5 text-center">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Frozen OpenCLIP ViT-B/16 · supervised-contrastive projection ·
            prototype rejection · SigLIP clustering · BLIP open-vocabulary
            naming
            <br />
            Department of Electrical and Computer Engineering, North South
            University · Capstone Design Project, Summer 2026
          </p>
        </footer>
      </div>
    </main>
  )
}
