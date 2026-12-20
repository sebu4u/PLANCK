import { useId } from "react"

// The same animated face is used in the speech header and on each wheel segment.
export function PlanckGuide({ mood = 4 }: { mood?: number }) {
  const id = useId()
  const mouth = ["M53 69 Q60 59 67 69", "M54 68 Q59 63 66 66", "M56 66 H64", "M54 64 Q60 70 66 64", "M52 63 Q60 76 68 63Z"][mood]
  return (
    <svg viewBox="0 0 120 115" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={id} x2="0.35" y2="1">
          <stop stopColor="#fff"/><stop offset=".58" stopColor="#f6f7ff"/><stop offset="1" stopColor="#cabfff"/>
        </linearGradient>
      </defs>
      <g stroke="#46338e" strokeWidth="2.8" strokeLinejoin="round">
        <path d="M37 106 Q30 92 44 79 H76 Q90 92 83 106 Q60 120 37 106Z" fill={`url(#${id})`}/>
        <path d="M38 85 Q22 86 21 102 Q30 110 38 96M82 85 Q98 86 99 102 Q90 110 82 96" fill="#9674ff"/>
        <circle cx="60" cy="98" r="7" fill="#8052ec" stroke="none"/>
        <path d="M60 93V103 M55 98H65" stroke="#fff" strokeWidth="2"/>
        <g transform={`rotate(${(mood - 2) * -3} 60 60)`}>
          <path d="M60 29V11" strokeWidth="4"/>
          <circle cx="60" cy="9" r="6" fill="#ffca59"/>
          <rect x="7" y="41" width="106" height="30" rx="12" fill="#8254ef"/>
          <rect x="15" y="22" width="90" height="64" rx="29" fill={`url(#${id})`}/>
          <rect x="24" y="33" width="72" height="43" rx="20" fill="#272349" stroke="#aa9de1"/>
          <g stroke="#93f6ec" strokeLinecap="round" strokeWidth="5">
            {mood === 4 ? <path d="M38 54 Q43 43 48 54 M72 54 Q77 43 82 54"/> :
              <path d={mood === 0 ? "M39 48 L47 54 L39 58 M81 48 L73 54 L81 58" : "M43 49V56 M77 49V56"}/>}
            {mood === 1 && <path d="M37 44 L47 40 M73 40 L83 44" strokeWidth="2.4"/>}
            <path d={mouth} strokeWidth="2.8" fill={mood === 4 ? "#93f6ec" : "none"}/>
          </g>
          <path d="M35 63H41 M79 63H85" strokeLinecap="round" stroke="#ff98ad" strokeWidth="4"/>
        </g>
      </g>
    </svg>
  )
}
