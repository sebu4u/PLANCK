"use client"

import { BookOpen, Route } from "lucide-react"
import { INVATA_HUB_TABS, type InvataHubTab } from "@/lib/invata-hub-tab"
import { cn } from "@/lib/utils"
import styles from "@/components/dashboard/desktop-study.module.css"

const tabs = {
  lectii: { label: "Lecții", icon: BookOpen },
  trasee: { label: "Trasee", icon: Route },
}

interface InvataHubTabBarProps {
  value: InvataHubTab
  onChange: (tab: InvataHubTab) => void
  className?: string
}

export function InvataHubTabBar({
  value,
  onChange,
  className,
}: InvataHubTabBarProps) {
  return (
    <div className={cn("[container-type:inline-size]", className)}>
      <nav aria-label="Secțiuni Învață" className={cn(styles.tabs, styles.catalogTabs)}>
        {INVATA_HUB_TABS.map(tab => {
          const { label, icon: Icon } = tabs[tab]
          return (
            <button key={tab} type="button" aria-pressed={value === tab} onClick={() => onChange(tab)}>
              <Icon size={16} aria-hidden />
              {label}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
