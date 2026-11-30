"use client"

import { useEffect } from "react"

/** Registers the lightweight PWA Service Worker so Android Play Store TWA & offline fallback work cleanly. */
export function SwRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {})
    }
  }, [])
  return null
}
