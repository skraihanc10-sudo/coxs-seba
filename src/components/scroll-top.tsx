"use client"

import { useEffect, useState } from "react"
import { ArrowUp } from "lucide-react"

/** Subtle floating scroll-to-top button; sits safely above mobile BottomNav. */
export function ScrollTop({ label }: { label: string }) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      window.requestAnimationFrame(() => {
        setShow(window.scrollY > 520)
        ticking = false
      })
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  if (!show) return null
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label={label}
      title={label}
      className="fixed right-4 bottom-20 z-30 grid size-11 place-items-center rounded-full bg-navy/90 text-white shadow-[0_10px_28px_rgba(6,21,46,0.35)] ring-1 ring-white/20 backdrop-blur transition hover:-translate-y-0.5 hover:bg-brand md:right-6 md:bottom-6"
    >
      <ArrowUp className="size-5" aria-hidden />
    </button>
  )
}
