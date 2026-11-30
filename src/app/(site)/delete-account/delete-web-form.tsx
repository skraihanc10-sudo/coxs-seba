"use client"

import { useState, useTransition } from "react"
import { sendOtpAction, deleteAccountByOtpAction } from "@/actions/auth"
import { ActionForm, SubmitButton } from "@/components/forms"
import { pick } from "@/lib/i18n"
import type { Locale } from "@/lib/format"

export function DeleteWebForm({ locale }: { locale: Locale }) {
  const [phone, setPhone] = useState("")
  const [sent, setSent] = useState(false)
  const [note, setNote] = useState("")
  const [sending, start] = useTransition()

  function send() {
    const fd = new FormData()
    fd.set("phone", phone)
    start(async () => {
      const r = await sendOtpAction({}, fd)
      setNote(r.error ?? r.message ?? "")
      if (r.ok) setSent(true)
    })
  }

  return (
    <ActionForm action={deleteAccountByOtpAction} className="space-y-4">
      <input type="hidden" name="name" value="" />
      <div>
        <label className="label" htmlFor="del-phone">{pick(locale, "মোবাইল নম্বর", "Mobile number")}</label>
        <div className="flex gap-2">
          <input
            id="del-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01XXXXXXXXX"
            className="field flex-1"
          />
          <button
            type="button"
            onClick={send}
            disabled={sending || phone.replace(/\D/g, "").length < 11}
            className="btn-soft shrink-0 px-4"
          >
            {sending ? "…" : sent ? pick(locale, "আবার", "Resend") : pick(locale, "OTP পাঠান", "Send OTP")}
          </button>
        </div>
        {note ? <p className="mt-2 text-sm font-semibold text-brand">{note}</p> : null}
      </div>
      <div className={sent ? "" : "opacity-50"}>
        <label className="label" htmlFor="del-otp">{pick(locale, "৬ সংখ্যার OTP কোড", "6-digit OTP code")}</label>
        <input
          id="del-otp"
          name="code"
          inputMode="numeric"
          maxLength={6}
          pattern="\d{6}"
          disabled={!sent}
          required
          placeholder="______"
          autoComplete="one-time-code"
          className="field text-center font-mono text-xl tracking-[0.5em]"
        />
      </div>
      <SubmitButton disabled={!sent} className="btn-danger w-full" pendingText={pick(locale, "মুছে ফেলা হচ্ছে…", "Deleting…")}>
        {pick(locale, "অ্যাকাউন্ট ও ব্যক্তিগত তথ্য স্থায়ীভাবে মুছুন", "Permanently Delete My Account & Data")}
      </SubmitButton>
    </ActionForm>
  )
}
