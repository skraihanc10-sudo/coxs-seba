"use client"

import { useState } from "react"
import Link from "next/link"
import { Baby, Building2, LayoutGrid, Search, Shirt, ShoppingBag, Sparkles, Store, Truck, X } from "lucide-react"
import type { Locale } from "@/lib/format"
import { num, taka } from "@/lib/format"
import { useCart } from "@/lib/cart"

export type MarketVariant = { id: string; label: string; price: number; oldPrice: number; stock: number }
export type MarketProduct = { id: string; slug: string; groupId: string; storeId: string | null; storeName: string; name: string; cover: string | null; badge: string; variants: MarketVariant[] }
export type MarketStore = { id: string; slug: string; name: string; cover: string | null }
export type ShopRules = { delivery: number; freeAbove: number; minOrder: number }

/**
 * The storefront of one shop category: a row of partner stores on top (pick
 * one to see only its items), shelf chips, product cards with a variant picker
 * and add-to-cart, and a sticky cart bar leading to checkout. Prices here are
 * for display; checkout re-prices everything on the server.
 */
export function ShopMarket({ locale, groups, stores, products, rules, partnerHref, mode = "shop" }: { locale: Locale; groups: Array<{ id: string; slug?: string; name: string }>; stores: MarketStore[]; products: MarketProduct[]; rules: ShopRules; partnerHref: string; mode?: "shop" | "laundry" }) {
  const bn = locale === "bn"
  const laundry = mode === "laundry"
  const T = (b: string, e: string) => (bn ? b : e)
  const [groupId, setGroupId] = useState("")
  const [storeId, setStoreId] = useState("")
  const [query, setQuery] = useState("")
  const [sortBy, setSortBy] = useState<"default" | "low" | "high">("default")
  const { cart, add, setQty, count } = useCart()
  const byStore = storeId ? products.filter((p) => p.storeId === storeId) : products
  const used = groups.filter((g) => byStore.some((p) => p.groupId === g.id))
  const byGroup = groupId && used.some((g) => g.id === groupId) ? byStore.filter((p) => p.groupId === groupId) : byStore
  const qNorm = query.trim().toLowerCase()
  const filtered = qNorm
    ? byGroup.filter(
        (p) =>
          p.name.toLowerCase().includes(qNorm) ||
          p.storeName.toLowerCase().includes(qNorm) ||
          p.slug.toLowerCase().includes(qNorm) ||
          p.badge.toLowerCase().includes(qNorm),
      )
    : byGroup
  const minPrice = (p: MarketProduct) => (p.variants.length ? Math.min(...p.variants.map((v) => v.price)) : 0)
  const list =
    sortBy === "low"
      ? [...filtered].sort((a, b) => minPrice(a) - minPrice(b))
      : sortBy === "high"
        ? [...filtered].sort((a, b) => minPrice(b) - minPrice(a))
        : filtered
  const priceOf = new Map(products.flatMap((p) => p.variants.map((v) => [v.id, v.price] as const)))
  const subtotal = cart.reduce((n, c) => n + (priceOf.get(c.variantId) ?? 0) * c.qty, 0)
  const current = stores.find((s) => s.id === storeId)

  return (
    <div className={count > 0 ? "pb-20" : "pb-4"}>
      {stores.length > 1 ? (
        <section className="mb-3">
          <p className="mb-1.5 text-[11px] font-extrabold text-muted-foreground uppercase">{T(laundry ? "লন্ড্রি বেছে নিন" : "দোকান বেছে নিন", laundry ? "Pick a laundry" : "Pick a store")}</p>
          <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label={T("দোকান", "Stores")}>
            <button type="button" role="tab" aria-selected={!storeId} onClick={() => { setStoreId(""); setGroupId("") }} className="chip shrink-0" data-on={!storeId}><Store className="mr-1 size-3.5" aria-hidden /> {T("সব দোকান", "All stores")}</button>
            {stores.map((s) => (
              <button key={s.id} type="button" role="tab" aria-selected={storeId === s.id} onClick={() => { setStoreId(s.id); setGroupId("") }} className="chip shrink-0" data-on={storeId === s.id}>
                {s.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.cover} alt="" className="mr-1.5 size-5 rounded-full object-cover" />
                ) : null}
                {s.name}
              </button>
            ))}
          </div>
          {current ? <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">{T(`${current.name}-এর সব পণ্য দেখছেন। এক দোকানের সব পণ্য এক পার্সেলে আসে।`, `Showing everything from ${current.name}. Items from one store ship as one parcel.`)}</p> : null}
        </section>
      ) : null}

      {used.length > 1 ? (
        laundry ? (
          <section className="mb-3" aria-label={T("লন্ড্রি ক্যাটাগরি", "Laundry categories")}>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold tracking-wide text-muted-foreground uppercase sm:text-xs">{T("ক্যাটাগরি বেছে নিন", "Choose category")}</p>
              <button
                type="button"
                onClick={() => setGroupId("")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition sm:gap-1.5 sm:px-3 sm:text-xs ${!groupId ? "bg-brand text-white shadow-sm" : "bg-canvas text-ink hover:bg-brand-soft hover:text-brand"}`}
              >
                <LayoutGrid className="size-3.5" aria-hidden />
                {T(`সবগুলো (${num(byStore.length, locale)})`, `All (${byStore.length})`)}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5" role="tablist" aria-label={T("লন্ড্রি ক্যাটাগরি", "Laundry categories")}>
              {used.map((g) => {
                const active = groupId === g.id
                const cnt = byStore.filter((p) => p.groupId === g.id).length
                const slug = (g.slug ?? "").toLowerCase()
                const meta = slug.includes("female")
                  ? { Icon: Sparkles, subBn: "শাড়ি · থ্রি-পিস · কুর্তি", subEn: "Saree · Three-piece", tint: "bg-rose-50 text-rose-600 ring-rose-200/80" }
                  : slug.includes("baby")
                    ? { Icon: Baby, subBn: "বেবি ড্রেস · ইউনিফর্ম", subEn: "Kids · Uniform", tint: "bg-amber-50 text-amber-600 ring-amber-200/80" }
                    : slug.includes("hotel")
                      ? { Icon: Building2, subBn: "বেডশিট · টাওয়েল · পর্দা", subEn: "Bedsheet · Towel · Linen", tint: "bg-teal-50 text-teal-700 ring-teal-200/80" }
                      : { Icon: Shirt, subBn: "শার্ট · প্যান্ট · পাঞ্জাবি", subEn: "Shirt · Pant · Suit", tint: "bg-sky-50 text-brand ring-sky-200/80" }
                const Icon = meta.Icon
                return (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setGroupId(active ? "" : g.id)}
                    className={`group flex items-center gap-2 rounded-xl border p-2.5 text-left transition-all sm:gap-3 sm:rounded-2xl sm:p-3 ${
                      active
                        ? "border-brand bg-brand text-white shadow-[0_10px_24px_rgba(0,119,204,0.28)]"
                        : "border-line bg-paper text-ink shadow-xs hover:border-brand/50 hover:bg-brand-soft/40"
                    }`}
                  >
                    <span
                      className={`grid size-9 shrink-0 place-items-center rounded-xl ring-1 transition sm:size-11 ${
                        active ? "bg-white/18 text-white ring-white/25" : meta.tint
                      }`}
                      aria-hidden
                    >
                      <Icon className="size-4 sm:size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-1">
                        <span className="truncate text-[0.88rem] font-extrabold leading-tight sm:text-[15px]">{g.name}</span>
                        <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[0.68rem] font-extrabold tabular-nums sm:text-[11px] ${active ? "bg-white/20 text-white" : "bg-canvas text-muted-foreground"}`}>
                          {num(cnt, locale)}
                        </span>
                      </span>
                      <span className={`mt-0.5 block truncate text-[0.72rem] font-medium sm:text-[11.5px] ${active ? "text-white/85" : "text-muted-foreground"}`}>
                        {T(meta.subBn, meta.subEn)}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        ) : (
          <div className="-mx-3 mb-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label={T("পণ্যের ধরন", "Product group")}>
            <button type="button" role="tab" aria-selected={!groupId} onClick={() => setGroupId("")} className="chip shrink-0" data-on={!groupId}>{T("সব", "All")}</button>
            {used.map((g) => (
              <button key={g.id} type="button" role="tab" aria-selected={groupId === g.id} onClick={() => setGroupId(g.id)} className="chip shrink-0" data-on={groupId === g.id}>{g.name}</button>
            ))}
          </div>
        )
      ) : null}

      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground sm:left-3.5" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={T(laundry ? "কাপড় খুঁজুন (যেমন: শার্ট, শাড়ি, কম্বল)..." : "পণ্য খুঁজুন (যেমন: লইট্টা, বালাচাও, আচার, কম্বো)...", laundry ? "Search garments (shirt, saree, blanket)..." : "Search products (shutki, balachao, achar, combo)...")}
            className="field h-9 pr-9 pl-9 text-sm sm:h-10 sm:pl-10"
            aria-label={T("পণ্য খুঁজুন", "Search products")}
          />
          {query ? (
            <button type="button" onClick={() => setQuery("")} aria-label={T("মুছুন", "Clear")} className="absolute top-1/2 right-2.5 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-canvas hover:text-ink">
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
        {!laundry ? (
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as "default" | "low" | "high")} className="field h-9 w-full text-sm sm:h-10 sm:w-48" aria-label={T("সাজান", "Sort by")}>
            <option value="default">{T("জনপ্রিয় অনুযায়ী", "Featured")}</option>
            <option value="low">{T("কম দাম → বেশি দাম", "Price: Low to High")}</option>
            <option value="high">{T("বেশি দাম → কম দাম", "Price: High to Low")}</option>
          </select>
        ) : null}
      </div>
      {!list.length ? <p className="rounded-2xl bg-canvas px-4 py-3 text-sm text-muted-foreground">{T("এখনো কোনো পণ্য নেই।", "No products yet.")}</p> : null}
      {laundry ? (
        <div className="card divide-y divide-line overflow-hidden">
          {list.map((p) => <LaundryLine key={p.id} p={p} locale={locale} inCart={(id) => cart.find((c) => c.variantId === id)?.qty ?? 0} onAdd={(v) => add(v.id, p.id, 1)} onQty={(v, q) => setQty(v.id, q)} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {list.map((p) => <ProductCard key={p.id} p={p} locale={locale} laundry={laundry} onAdd={(v) => add(v.id, p.id, 1)} onStore={() => { setStoreId(p.storeId ?? ""); setGroupId("") }} />)}
        </div>
      )}

      {/* Delivery / Pickup policy banner placed cleanly BELOW the items so mobile users see categories & products first */}
      <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[0.8rem] font-semibold leading-snug text-amber-900 sm:mt-4 sm:items-center sm:gap-2.5 sm:rounded-2xl sm:px-4 sm:py-3 sm:text-sm">
        <Truck className="mt-0.5 size-4 shrink-0 sm:mt-0" aria-hidden />
        {laundry ? (
          <span>{T(`কাপড় বেছে প্রতিটার সার্ভিস দিন (ওয়াশ ও আয়রন / শুধু আয়রন / ড্রাই ক্লিন) · রাইডার পিকআপ ও ফেরত ${rules.delivery ? taka(rules.delivery, locale) : "ফ্রি"}${rules.freeAbove && rules.delivery ? ` (${taka(rules.freeAbove, locale)}-এর ওপরে ফ্রি)` : ""}${rules.minOrder ? ` · ন্যূনতম অর্ডার ${taka(rules.minOrder, locale)}` : ""} · কাপড় ফেরত পেয়ে টাকা দিন`, `Pick garments and a service for each (wash & iron / iron only / dry clean) · rider pickup & return ${rules.delivery ? taka(rules.delivery, locale) : "free"}${rules.freeAbove && rules.delivery ? ` (free above ${taka(rules.freeAbove, locale)})` : ""}${rules.minOrder ? ` · minimum order ${taka(rules.minOrder, locale)}` : ""} · pay when your clothes come back`)}</span>
        ) : (
          <span>{T(`সরাসরি কক্সবাজার থেকে সারা দেশে কুরিয়ার · ডেলিভারি চার্জ ${taka(rules.delivery, locale)} প্রতি পার্সেল${rules.freeAbove ? ` (${taka(rules.freeAbove, locale)}-এর ওপরে ফ্রি)` : ""} · ন্যূনতম অর্ডার ${taka(rules.minOrder, locale)} · পণ্য হাতে পেয়ে টাকা দিন`, `Courier from Cox's Bazar to anywhere in Bangladesh · delivery ${taka(rules.delivery, locale)} per parcel${rules.freeAbove ? ` (free above ${taka(rules.freeAbove, locale)})` : ""} · minimum order ${taka(rules.minOrder, locale)} · pay on delivery`)}</span>
        )}
      </div>

      {laundry ? null : (
        <Link href={partnerHref} className="card mt-4 flex items-center justify-between gap-3 bg-brand-soft p-4 transition hover:ring-brand/40">
          <div>
            <p className="font-extrabold text-ink">{T("আপনার শুঁটকি বা আচারের দোকান HANDYO-তে আনুন", "Bring your dried-fish or pickle store to HANDYO")}</p>
            <p className="text-sm text-muted-foreground">{T("নিজের দোকানের নামে পণ্য দিন, সারা দেশের অর্ডার পান; সাইন-আপ ফ্রি।", "List under your own store name, get orders nationwide; free to sign up.")}</p>
          </div>
          <span className="shrink-0 font-extrabold text-brand">{T("দোকান খুলুন →", "Open a store →")}</span>
        </Link>
      )}

      {count > 0 ? (
        <div className="fixed inset-x-0 bottom-[calc(3.6rem+env(safe-area-inset-bottom))] z-40 border-t border-line bg-paper/95 px-4 py-2.5 shadow-[0_-8px_24px_rgba(7,26,58,0.08)] backdrop-blur md:bottom-0 md:pt-3 md:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-6xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-muted-foreground uppercase">{T(`কার্টে ${num(count, locale)}টা পণ্য`, `${count} item${count > 1 ? "s" : ""} in cart`)}</p>
              <p className="text-lg font-extrabold text-ink">{taka(subtotal, locale)}{subtotal < rules.minOrder ? <span className="ml-2 text-xs font-semibold text-amber-700">{T(`ন্যূনতম ${taka(rules.minOrder, locale)}`, `min ${taka(rules.minOrder, locale)}`)}</span> : null}</p>
            </div>
            <Link href="/shop/checkout" className="btn-primary h-11 px-5 md:h-12 md:px-6"><ShoppingBag className="size-4" /> {T("অর্ডার করুন", "Checkout")}</Link>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/** One laundry item per line: small photo, name, service picker, price, add button. */
function LaundryLine({ p, locale, inCart, onAdd, onQty }: { p: MarketProduct; locale: Locale; inCart: (variantId: string) => number; onAdd: (v: MarketVariant) => void; onQty: (v: MarketVariant, qty: number) => void }) {
  const bn = locale === "bn"
  const T = (b: string, e: string) => (bn ? b : e)
  const [variantId, setVariantId] = useState(p.variants[0]?.id ?? "")
  const v = p.variants.find((x) => x.id === variantId) ?? p.variants[0]
  const soldOut = !v || v.stock === 0
  const qty = v ? inCart(v.id) : 0
  return (
    <div className="grid grid-cols-[44px_1fr_auto] items-center gap-x-2.5 gap-y-1 px-2.5 py-2 sm:grid-cols-[56px_1fr_12rem_5rem_auto] sm:gap-x-3 sm:gap-y-1.5 sm:px-4 sm:py-2.5">
      <span className="row-span-2 block size-11 overflow-hidden rounded-lg bg-canvas ring-1 ring-line sm:row-span-1 sm:size-14 sm:rounded-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.cover ? <img src={p.cover} alt={p.name} className="h-full w-full object-cover" loading="lazy" /> : null}
      </span>
      <p className="min-w-0 truncate text-[0.94rem] font-extrabold text-ink sm:text-[15px]">{p.name}{p.badge ? <span className="ml-1.5 rounded-full bg-rose-100 px-1.5 py-0.5 text-[9.5px] font-bold text-rose-700 sm:text-[10px]">{p.badge}</span> : null}</p>
      <p className="text-right text-[0.96rem] font-extrabold text-brand sm:order-4 sm:text-base">{v ? taka(v.price, locale) : "—"}</p>
      {p.variants.length > 1 ? (
        <select value={variantId} onChange={(e) => setVariantId(e.target.value)} className="field col-start-2 h-8 text-[0.82rem] sm:order-3 sm:col-start-auto sm:h-9 sm:text-xs" aria-label={T("সার্ভিস", "Service")}>
          {p.variants.map((x) => <option key={x.id} value={x.id}>{x.label} · {taka(x.price, locale)}</option>)}
        </select>
      ) : <p className="col-start-2 text-xs font-semibold text-muted-foreground sm:order-3 sm:col-start-auto">{v?.label}</p>}
      {qty > 0 && v ? (
        <div className="col-start-3 inline-flex h-8 items-center overflow-hidden rounded-lg bg-brand text-white sm:order-5 sm:col-start-auto sm:h-9 sm:rounded-xl" aria-label={T("পরিমাণ", "Quantity")}>
          <button type="button" onClick={() => onQty(v, qty - 1)} className="h-8 w-8 text-base font-extrabold hover:bg-white/15 sm:h-9 sm:w-9 sm:text-lg" aria-label={T("একটা কমান", "Remove one")}>−</button>
          <span className="min-w-6 text-center text-xs font-extrabold tabular-nums sm:min-w-7 sm:text-sm">{qty}</span>
          <button type="button" onClick={() => onQty(v, qty + 1)} className="h-8 w-8 text-base font-extrabold hover:bg-white/15 sm:h-9 sm:w-9 sm:text-lg" aria-label={T("একটা বাড়ান", "Add one")}>+</button>
        </div>
      ) : (
        <button
          type="button"
          disabled={soldOut}
          onClick={() => { if (v) onAdd(v) }}
          className={`col-start-3 h-8 justify-center rounded-lg px-2.5 text-[0.8rem] font-extrabold transition sm:order-5 sm:col-start-auto sm:h-9 sm:rounded-xl sm:px-3 sm:text-xs ${soldOut ? "bg-canvas text-muted-foreground" : "btn-soft ring-1 ring-brand/30"}`}
        >
          {soldOut ? T("নেই", "Out") : T("+ কার্টে", "+ Add")}
        </button>
      )}
    </div>
  )
}

function ProductCard({ p, locale, onAdd, onStore, laundry = false }: { p: MarketProduct; locale: Locale; onAdd: (v: MarketVariant) => void; onStore: () => void; laundry?: boolean }) {
  const bn = locale === "bn"
  const T = (b: string, e: string) => (bn ? b : e)
  const [variantId, setVariantId] = useState(p.variants[0]?.id ?? "")
  const [added, setAdded] = useState(false)
  const v = p.variants.find((x) => x.id === variantId) ?? p.variants[0]
  const off = v && v.oldPrice > v.price ? Math.round(((v.oldPrice - v.price) / v.oldPrice) * 100) : 0
  const soldOut = !v || v.stock === 0
  return (
    <article className="card card-lift flex flex-col overflow-hidden p-1.5 sm:p-2.5">
      <Link href={`/shop/${p.slug}`} className="relative block aspect-square w-full overflow-hidden rounded-lg bg-canvas sm:rounded-xl" aria-label={p.name}>
        {p.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.cover} alt={p.name} className="h-full w-full object-cover transition duration-500 hover:scale-105" loading="lazy" decoding="async" />
        ) : null}
        {p.badge ? <span className="absolute top-1.5 left-1.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[9.5px] font-bold text-white sm:top-2 sm:left-2 sm:px-2 sm:text-[11px]">{p.badge}</span> : null}
        {off ? <span className="absolute top-1.5 right-1.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9.5px] font-bold text-white sm:top-2 sm:right-2 sm:px-2 sm:text-[11px]">−{num(off, locale)}%</span> : null}
      </Link>
      <div className="flex flex-1 flex-col gap-1 px-0.5 pt-1.5 sm:gap-1.5 sm:pt-2.5">
        {p.storeName ? <button type="button" onClick={onStore} className="inline-flex items-center gap-1 self-start text-[10px] font-bold text-brand hover:underline sm:text-[11px]"><Store className="size-3" aria-hidden /> {p.storeName}</button> : null}
        <h3 className="line-clamp-2 text-[0.9rem] font-extrabold leading-snug text-ink sm:text-[15px]"><Link href={`/shop/${p.slug}`} className="hover:text-brand">{p.name}</Link></h3>
        {p.variants.length > 1 ? (
          <select value={variantId} onChange={(e) => setVariantId(e.target.value)} className="field h-8 text-[0.8rem] sm:h-9 sm:text-xs" aria-label={T(laundry ? "সার্ভিস" : "সাইজ / ওজন", laundry ? "Service" : "Size / weight")}>
            {p.variants.map((x) => <option key={x.id} value={x.id}>{x.label} · {taka(x.price, locale)}</option>)}
          </select>
        ) : v ? <p className="text-xs font-semibold text-muted-foreground">{v.label}</p> : null}
        <p className="mt-auto flex items-baseline gap-1.5 sm:gap-2">
          <span className="text-base font-extrabold text-brand sm:text-lg">{v ? taka(v.price, locale) : "—"}</span>
          {v && v.oldPrice > v.price ? <span className="text-xs font-semibold text-muted-foreground line-through">{taka(v.oldPrice, locale)}</span> : null}
        </p>
        <button
          type="button"
          disabled={soldOut}
          onClick={() => { if (v) { onAdd(v); setAdded(true); window.setTimeout(() => setAdded(false), 1200) } }}
          className={`h-8 w-full justify-center rounded-lg text-xs font-extrabold transition sm:h-10 sm:rounded-xl sm:text-sm ${soldOut ? "bg-canvas text-muted-foreground" : added ? "bg-ok text-white" : "btn-soft ring-1 ring-brand/30"}`}
        >
          {soldOut ? T("স্টক নেই", "Sold out") : added ? T("✓ কার্টে যোগ হয়েছে", "✓ Added") : T("কার্টে যোগ করুন", "Add to cart")}
        </button>
      </div>
    </article>
  )
}
