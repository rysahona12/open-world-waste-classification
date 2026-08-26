"use client"

import { Hexagon, Menu, X } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import { ThemeToggle } from "./theme-toggle"

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "results", label: "Results" },
  { id: "team", label: "Team" },
] as const

type SectionId = (typeof SECTIONS)[number]["id"]

type Props = {
  /** Supplied by the tabbed landing page. Omitted on /demo. */
  active?: SectionId
  onChange?: (id: SectionId) => void
}

export function SiteNavbar({ active, onChange }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const isDemo = pathname === "/demo"
  const [open, setOpen] = useState(false)

  const go = (id: SectionId) => {
    setOpen(false)
    if (onChange) {
      onChange(id)          // tab mode: swap the panel in place
    } else {
      router.push("/")      // from /demo, return home
    }
  }

  return (
    <header className="relative flex items-center justify-between gap-3">
      <button
        onClick={() => (isDemo ? router.push("/") : go("overview"))}
        className="flex items-center gap-2.5 text-left"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/30">
          <Hexagon className="size-5" fill="currentColor" />
        </span>
        <span className="text-[14px] font-bold leading-tight tracking-tight text-foreground sm:text-base">
          OPEN WORLD
          <span className="hidden xl:inline"> WASTE CLASSIFICATION</span>
        </span>
      </button>

      <nav className="hidden items-center gap-1 rounded-full glass-soft px-1.5 py-1.5 lg:flex">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            onClick={() => go(s.id)}
            className={`rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors ${
              !isDemo && active === s.id
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {s.label}
          </button>
        ))}
        <button
          onClick={() => router.push("/demo")}
          className={`rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors ${
            isDemo
              ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Live demo
        </button>
      </nav>

      <div className="flex items-center gap-2">
        <div className="hidden sm:block">
          <ThemeToggle />
        </div>
        <button
          onClick={() => router.push(isDemo ? "/" : "/demo")}
          className="rounded-full bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground shadow-md shadow-primary/25 transition-shadow hover:shadow-lg sm:px-5"
        >
          {isDemo ? "Back" : "Try it live"}
        </button>
        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-full glass-soft p-2.5 text-foreground lg:hidden"
          aria-label="Menu"
        >
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </button>
      </div>

      {open && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 rounded-2xl glass p-2 lg:hidden">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => go(s.id)}
              className={`block w-full rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors hover:bg-secondary ${
                !isDemo && active === s.id ? "text-primary" : "text-foreground"
              }`}
            >
              {s.label}
            </button>
          ))}
          <button
            onClick={() => {
              setOpen(false)
              router.push("/demo")
            }}
            className="block w-full rounded-xl px-4 py-3 text-left text-sm font-medium text-primary hover:bg-secondary"
          >
            Live demo
          </button>
          <div className="px-4 py-3 sm:hidden">
            <ThemeToggle />
          </div>
        </div>
      )}
    </header>
  )
}
