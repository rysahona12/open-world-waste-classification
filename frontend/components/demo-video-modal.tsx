"use client"

import { X } from "lucide-react"
import { useEffect } from "react"

type Props = {
  open: boolean
  onClose: () => void
}

export function DemoVideoModal({ open, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    if (open) {
      document.addEventListener("keydown", onKey)
      document.body.style.overflow = "hidden"
    }
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Demonstration video"
    >
      <div
        className="relative w-full max-w-4xl overflow-hidden rounded-3xl glass shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h3 className="text-sm font-semibold text-foreground">
            Open-world waste classification — demonstration
          </h3>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>

        <video
          className="w-full bg-black"
          controls
          autoPlay
          poster="/videos/demo-poster.jpg"
        >
          <source src="/videos/open-world-demo.mp4" type="video/mp4" />
          Your browser cannot play this video.
        </video>

        <p className="px-5 py-3.5 text-xs leading-relaxed text-muted-foreground">
          Press <kbd className="rounded border border-border px-1">Esc</kbd> or
          click outside to close.
        </p>
      </div>
    </div>
  )
}
