"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { cancelMyBooking, reportPaid } from "./actions";
import { ErrorBox, buttonClass, secondaryButtonClass } from "@/components/ui";

// Live "Pay within 52:10" countdown. Refreshes the page when time runs out.
export function Countdown({ dueAt }: { dueAt: string }) {
  const router = useRouter();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, new Date(dueAt).getTime() - now);
  useEffect(() => {
    if (left === 0) router.refresh();
  }, [left, router]);
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  const urgent = left < 10 * 60000;
  return (
    <div
      role="timer"
      className={`flex items-center justify-between gap-4 rounded-md border border-l-[3px] px-4 py-3 ${
        urgent ? "border-line border-l-danger bg-white text-danger" : "border-warn-line bg-warn-soft text-warn"
      }`}
    >
      <p className="text-sm">
        <strong className="block">Pay within</strong>
        or the slot is released
      </p>
      <p className="text-[32px] leading-none font-bold tabular-nums">
        {m}:{String(s).padStart(2, "0")}
      </p>
    </div>
  );
}

export function PaidButton({ bookingId }: { bookingId: string }) {
  const [state, action, pending] = useActionState(reportPaid, undefined);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm("Have you sent the payment? Payments are non-refundable.")) e.preventDefault();
      }}
      className="space-y-2"
    >
      <input type="hidden" name="booking_id" value={bookingId} />
      <ErrorBox message={state?.error} />
      <button disabled={pending} className={buttonClass}>{pending ? "Sending…" : "I've paid the venue"}</button>
    </form>
  );
}

export function CancelButton({ bookingId }: { bookingId: string }) {
  const [state, action, pending] = useActionState(cancelMyBooking, undefined);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm("Cancel this booking? The slot will be released for others.")) e.preventDefault();
      }}
      className="space-y-2"
    >
      <input type="hidden" name="booking_id" value={bookingId} />
      <ErrorBox message={state?.error} />
      <button disabled={pending} className={`${secondaryButtonClass} text-danger`}>
        {pending ? "Cancelling…" : "Cancel booking (free, before paying)"}
      </button>
    </form>
  );
}
