"use client";

import { useActionState, useState } from "react";
import { bookSlot } from "./actions";
import { ErrorBox, Field, buttonClass, inputClass } from "@/components/ui";

export function BookForm({ slotId, price, defaultName, defaultPhone }: { slotId: string; price: number; defaultName: string; defaultPhone: string }) {
  const [state, action, pending] = useActionState(bookSlot, undefined);
  const [agree, setAgree] = useState(false);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="slot_id" value={slotId} />
      <Field label="Your name">
        <input name="full_name" defaultValue={defaultName} autoComplete="name" required className={inputClass} />
      </Field>
      <Field label="Mobile number" hint="The venue uses this if they need to reach you">
        <input name="phone" type="tel" inputMode="tel" defaultValue={defaultPhone} autoComplete="tel" placeholder="9123 4567" required className={inputClass} />
      </Field>

      <div className="rounded-md border border-line bg-surface p-4 text-sm">
        <p className="font-semibold">Payment rules</p>
        <ul className="mt-2 space-y-1.5 text-ink/85">
          {[
            <>
              Pay <b>HK${price}</b> to the venue by FPS or PayMe <b>within 1 hour</b> (or before the slot starts, if sooner).
            </>,
            <>Unpaid bookings are released automatically.</>,
            <>
              Cancel free <b>before you pay</b>. <b>Payments are non-refundable.</b>
            </>,
            <>If the venue has to cancel, they refund you in full.</>,
            <>Booking closes 30 minutes before the start.</>,
          ].map((li, i) => (
            <li key={i} className="flex gap-2">
              <span aria-hidden className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-ink/50" />
              <span>{li}</span>
            </li>
          ))}
        </ul>
        <label className="mt-3 flex cursor-pointer items-start gap-2.5 border-t border-line pt-3 font-semibold">
          <input type="checkbox" name="agree" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-ink" />
          I agree to these payment rules
        </label>
      </div>

      <ErrorBox message={state?.error} />
      <button disabled={pending || !agree} className={buttonClass}>
        {pending ? "Booking…" : agree ? `Book for HK$${price}` : "Tick the box above to book"}
      </button>
    </form>
  );
}
