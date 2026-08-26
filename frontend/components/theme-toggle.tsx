"use client"

import { Monitor, Moon, Sun } from "lucide-react"
import { useEffect, useState } from "react"

type Mode = "light" | "dark" | "system"

export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("system")

  const apply = (m: Mode) => {
    const root = document.documentElement
    root.classList.remove("light", "dark")
    if (m !== "system") root.classList.add(m)
    localStorage.setItem("theme", m)
  }

  useEffect(() => {
    const saved = (localStorage.getItem("theme") as Mode) || "system"
    setMode(saved)
    apply(saved)
  }, [])

  const opts: { m: Mode; icon: typeof Sun; label: string }[] = [
    { m: "light", icon: Sun, label: "Light" },
    { m: "dark", icon: Moon, label: "Dark" },
    { m: "system", icon: Monitor, label: "System" },
  ]

  return (
    <div className="flex items-center gap-0.5 rounded-full glass-soft p-1">
      {opts.map(({ m, icon: Icon, label }) => (
        <button
          key={m}
          onClick={() => {
            setMode(m)
            apply(m)
          }}
          title={label}
          aria-label={label}
          aria-pressed={mode === m}
          className={`rounded-full p-2 transition-colors ${
            mode === m
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Icon className="size-3.5" />
        </button>
      ))}
    </div>
  )
}
