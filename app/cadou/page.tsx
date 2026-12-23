import GiftCampaign from "./gift-campaign"
import { christmasOpen } from "@/lib/christmas"

export const dynamic = "force-dynamic"
export const metadata = {
  title: "Dăruiește progres | PLANCK",
  description: "De Crăciun, cumpără Premium lunar cu 59 lei și oferă unui prieten o lună de fizică fără limite.",
}

export default function Page() {
  return <GiftCampaign open={christmasOpen()} />
}
