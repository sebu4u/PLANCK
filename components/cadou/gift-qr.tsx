"use client"

import { useMemo } from "react"
import QRCode from "@/lib/vendor/QRCode"

export default function GiftQr({ url, className }: { url: string; className?: string }) {
  const qr = useMemo(() => {
    const code = new QRCode(-1, 0) // auto version, medium error correction
    code.addData(url)
    code.make()
    const size = code.getModuleCount()
    let path = ""
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (code.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`
      }
    }
    return { path, size: size + 8 }
  }, [url])
  return (
    <svg role="img" aria-label="Cod QR pentru revendicarea cadoului" className={className} shapeRendering="crispEdges" viewBox={`-4 -4 ${qr.size} ${qr.size}`}>
      <path d={qr.path} />
    </svg>
  )
}
