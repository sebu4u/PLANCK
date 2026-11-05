import { NextResponse } from "next/server"
import { getHomepagePickerData } from "@/lib/homepage-picker"
import { logger } from "@/lib/logger"

export const runtime = "nodejs"

export async function GET() {
  try {
    const data = await getHomepagePickerData()
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400",
      },
    })
  } catch (error) {
    logger.error("homepage-picker route error", error)
    return NextResponse.json(
      { error: "Nu am putut încărca lecțiile și problemele." },
      { status: 500 },
    )
  }
}
