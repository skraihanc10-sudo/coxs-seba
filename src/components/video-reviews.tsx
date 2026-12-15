"use client"

import { useState } from "react"
import { Play } from "lucide-react"
import type { Locale } from "@/lib/format"

/**
 * Customer video reviews from our YouTube channel:
 * Uses a zero-overhead YouTube Lite facade (crisp thumbnail + Play CTA) so
 * initial page load never downloads heavy YouTube player bundles until clicked.
 */
export function VideoReviews({ ids, locale }: { ids: string[]; locale: Locale }) {
  const [current, setCurrent] = useState(ids[0])
  const [playing, setPlaying] = useState(false)
  const bn = locale === "bn"
  if (!ids.length) return null

  return (
    <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
      <div className="relative aspect-video overflow-hidden rounded-3xl bg-navy shadow-[0_18px_50px_rgba(7,26,58,0.25)] ring-1 ring-line">
        {playing ? (
          <iframe
            key={current}
            src={`https://www.youtube-nocookie.com/embed/${current}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
            title={bn ? "কাস্টমারের ভিডিও রিভিউ" : "Customer video review"}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group relative block h-full w-full text-left"
            aria-label={bn ? "ভিডিও রিভিউ চালু করুন" : "Play customer video review"}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://i.ytimg.com/vi/${current}/hqdefault.jpg`}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-[#06152e]/75 via-[#06152e]/25 to-transparent" aria-hidden />
            <span className="absolute inset-0 grid place-items-center">
              <span className="grid size-16 place-items-center rounded-full bg-white text-brand shadow-[0_14px_36px_rgba(6,21,46,0.45)] transition duration-300 group-hover:scale-110 group-hover:bg-brand group-hover:text-white">
                <Play className="ml-1 size-7 fill-current" aria-hidden />
              </span>
            </span>
            <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-[#06152e]/75 px-3.5 py-1.5 text-xs font-extrabold text-white ring-1 ring-white/20 backdrop-blur-md">
              <Play className="size-3.5 fill-current text-amber-300" aria-hidden /> {bn ? "ভিডিও রিভিউ দেখুন" : "Watch video review"}
            </span>
          </button>
        )}
      </div>
      {ids.length > 1 ? (
        <ul className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-2 lg:content-start lg:overflow-visible" aria-label={bn ? "আরও ভিডিও" : "More videos"}>
          {ids.map((id, i) => (
            <li key={id} className="shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCurrent(id)
                  setPlaying(true)
                }}
                className={`relative block w-40 overflow-hidden rounded-2xl ring-2 transition lg:w-full ${id === current ? "ring-brand" : "ring-transparent hover:ring-brand/40"}`}
                aria-label={bn ? `ভিডিও ${i + 1}` : `Video ${i + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" loading="lazy" decoding="async" className="aspect-video w-full object-cover" />
                <span className="absolute inset-0 grid place-items-center bg-black/25">
                  <span className="grid size-9 place-items-center rounded-full bg-white/90 text-brand">
                    <Play className="size-4 fill-current" aria-hidden />
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
