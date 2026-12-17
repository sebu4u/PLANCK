"use client"

import type { ReactElement, ReactNode } from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"

interface MobileStatSheetProps {
  label: string
  trigger: ReactElement
  showTitle?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: ReactNode
}

export function MobileStatSheet({ label, trigger, showTitle, open, onOpenChange, children }: MobileStatSheetProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[640] bg-black/35 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[650] max-h-[88dvh] overflow-y-auto overscroll-contain rounded-t-[1.75rem] border-0 bg-white px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 text-[#111111] shadow-[0_-18px_40px_rgba(17,17,17,0.14)] outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom data-[state=closed]:duration-200 data-[state=open]:duration-300"
        >
          <div className="mb-1 flex items-center justify-end">
            <DialogPrimitive.Title className={showTitle ? "mr-auto text-lg font-bold" : "sr-only"}>{label}</DialogPrimitive.Title>
            <DialogPrimitive.Close
              aria-label="Închide"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#1a1a1a] outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60 active:opacity-60"
            >
              <X className="h-5 w-5" strokeWidth={2.4} />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
