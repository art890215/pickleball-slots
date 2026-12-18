"use client";

import { useFormStatus } from "react-dom";

// For an open (unbooked) slot that's been sold through another channel.
export function CancelSlotButton({ booked }: { booked: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending || booked}
      onClick={(e) => {
        if (!window.confirm("Remove this slot? Players will no longer see it.")) e.preventDefault();
      }}
      className="min-h-9 rounded-md border border-field bg-white px-3 text-[13px] font-semibold text-danger hover:border-danger disabled:opacity-50"
    >
      {pending ? "Removing…" : "Sold elsewhere / remove"}
    </button>
  );
}
