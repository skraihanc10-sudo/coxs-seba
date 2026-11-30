import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getSettings } from "@/lib/settings"

export const dynamic = "force-dynamic"

/**
 * Digital Asset Links for Google Play Store Trusted Web Activity (Android TWA).
 * Configure Package Name and SHA-256 certificate fingerprint(s) in Admin -> Settings.
 */
export async function GET() {
  let pkg = (process.env.PLAY_PACKAGE_NAME || "bd.handyo.app").trim()
  let rawSha = (process.env.PLAY_SHA256 || "").trim()
  try {
    const first = await db.shop.findFirst({ where: { active: true }, orderBy: [{ sort: "asc" }, { createdAt: "asc" }], select: { id: true } })
    if (first) {
      const s = await getSettings(first.id)
      if (s.playPackageName) pkg = s.playPackageName.trim()
      if (s.playSha256) rawSha = s.playSha256.trim()
    }
  } catch {
    // Fallback to env values if DB is unavailable
  }

  const fps = rawSha
    .split(/[\s,;]+/)
    .map((x) => x.trim().toUpperCase())
    .filter((x) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(x))

  const body =
    pkg && fps.length
      ? [
          {
            relation: ["delegate_permission/common.handle_all_urls"],
            target: {
              namespace: "android_app",
              package_name: pkg,
              sha256_cert_fingerprints: fps,
            },
          },
        ]
      : []

  return NextResponse.json(body, {
    headers: {
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
    },
  })
}
