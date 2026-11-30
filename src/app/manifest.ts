import type { MetadataRoute } from "next"
import { brand } from "@/theme/brand"

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${brand.name} · ${brand.taglineBn}`,
    short_name: brand.nameBn,
    description: `${brand.taglineBn} · ${brand.tagline}`,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b1f3a",
    theme_color: "#1259e8",
    lang: "bn",
    categories: ["lifestyle", "utilities", "travel", "shopping"],
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "সব সেবা দেখুন", short_name: "সেবা", url: "/services", icons: [{ src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" }] },
      { name: "আমার বুকিং", short_name: "বুকিং", url: "/bookings", icons: [{ src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" }] },
      { name: "শুঁটকি ও আচার দোকান", short_name: "দোকান", url: "/shop", icons: [{ src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" }] },
    ],
  }
}
