import Link from "next/link"
import { WifiOff } from "lucide-react"

export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-brand-soft text-brand">
        <WifiOff className="size-8" aria-hidden />
      </span>
      <h1 className="display mt-4 text-2xl font-extrabold text-ink">ইন্টারনেট সংযোগ নেই · You&apos;re offline</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        ইন্টারনেট চালু করে আবার চেষ্টা করুন। সংযোগ ফিরে এলেই HANDYO স্বাভাবিক অবস্থায় চলে আসবে।
      </p>
      <Link href="/" className="btn-primary mt-6 px-6">
        আবার চেষ্টা করুন · Retry
      </Link>
    </div>
  )
}
