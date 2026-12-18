"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import * as Dialog from "@radix-ui/react-dialog"
import { ArrowUp, BookOpen, ChevronDown, History, Lightbulb, Loader2, Plus, Route, Sparkles, SquarePen, Target } from "lucide-react"
import ReactMarkdown from "react-markdown"
import remarkMath from "remark-math"
import rehypeKatex from "rehype-katex"
import "katex/dist/katex.min.css"
import { PROBLEMS_BG_AVATAR_SRC } from "@/lib/planck-catalog-avatar"
import { supabase } from "@/lib/supabaseClient"
import { mobileInsightPages, type MobileInsightPage } from "@/lib/mobile-insight"
import type { InsightMessageArtifact, PlanckResourceReference } from "@/lib/insight/agent/types"

type Message = { role: "user" | "assistant"; content: string; agent_artifacts?: InsightMessageArtifact[] }
type Session = { id: string; title: string }
type Props = { page: MobileInsightPage; name: string; open: boolean; onOpenChange: (open: boolean) => void }
const button = "grid size-11 shrink-0 place-items-center rounded-2xl border border-zinc-200 bg-white shadow-[0_2px_0_#e4e4e7] active:translate-y-px disabled:opacity-40"
const icons = [Sparkles, Target, Lightbulb, Route]
const colors = ["text-rose-500", "text-sky-600", "text-amber-500", "text-teal-600"]

function Resource({ item, close }: { item: PlanckResourceReference; close: () => void }) {
  if (!/^\/(?![\/\\])/.test(item.url)) return null
  const { completed, total, current, plan, path, locked } = item.metadata ?? {}
  const problem = item.type === "problem" || item.type === "quiz"
  const label = path ? "Traseu recomandat" : plan ? "Următorul pas" : problem ? "Exersează" : current ? "Următoarea lecție" : "Lecție recomandată"
  return (
    <Link href={item.url} onClick={close} className="mt-3 block w-[92%] rounded-[24px] border border-b-[3px] border-sky-500 bg-[#c4e6ff] p-4 text-[#145894]">
      <span className="flex items-center gap-1.5 text-xs font-bold">{problem ? <Target size={16}/> : <BookOpen size={16}/>} {label}</span>
      <strong className="mt-1 block text-lg leading-tight">{item.title}</strong>
      <span className="mt-1 block text-xs">{[item.subtitle, item.difficulty].filter(Boolean).join(" · ")}</span>
      {typeof total === "number" && total > 0 && typeof completed === "number" && (
        <div className="mt-3 flex items-center gap-2 text-xs font-bold">
          <div className="flex h-1.5 flex-1 gap-1" aria-hidden>
            {Array.from({ length: Math.min(total, 10) }, (_, i) =>
              <span key={i} className="flex-1 overflow-hidden rounded-full bg-sky-800/15">
                <span className="block h-full bg-sky-700" style={{width: Math.min(100, Math.max(0, (completed / total * Math.min(total, 10) - i) * 100)) + "%"}} />
              </span>)}
          </div>{completed}/{total}
        </div>
      )}
      <span className="mt-4 block rounded-2xl bg-[#155fa5] py-3 text-center font-bold text-white">
        {locked ? "Vezi traseele" : problem ? "Rezolvă" : current && completed ? "Continuă" : "Începe"}
      </span>
    </Link>
  )
}

async function request(path: string, signal: AbortSignal, body?: object) {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error("Autentifică-te din nou pentru a folosi Insight.")
  const response = await fetch("/api/insight/" + path, {
    signal, headers: { Authorization: "Bearer " + data.session.access_token, "Content-Type": "application/json" },
    method: body ? "POST" : "GET", body: JSON.stringify(body),
  })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.error || (response.status === 429 ? "Ai atins limita de mesaje." : "Încearcă din nou."))
  }
  return response
}

export default function MobileInsight({ page, name, open, onOpenChange }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const [sessionId, setSessionId] = useState<string>()
  const [history, setHistory] = useState<Session[] | null>(null)
  const [input, setInput] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [tips, setTips] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const task = useRef<AbortController | null>(null)
  const suggestions = [mobileInsightPages[page][1], page === "/exerseaza" ? "Recomandă-mi o lecție" : "Dă-mi o problemă",
    "Testează-mă dintr-un concept important", "Recomandă-mi alt traseu"]

  useEffect(() => () => task.current?.abort(), [])
  useEffect(() => {
    const viewport = window.visualViewport
    if (!open || !viewport) return
    const resize = () => {
      if (!panel.current) return
      panel.current.style.height = viewport.height + "px"
      panel.current.style.top = viewport.offsetTop + "px"
    }
    resize()
    viewport.addEventListener("resize", resize)
    viewport.addEventListener("scroll", resize)
    return () => {
      viewport.removeEventListener("resize", resize)
      viewport.removeEventListener("scroll", resize)
    }
  }, [open])
  useEffect(() => {
    if (open && scroll.current && !history && messages.length) scroll.current.scrollTop = scroll.current.scrollHeight
  }, [open, messages, history, error])

  function reset() {
    task.current?.abort()
    task.current = null
    setBusy(false)
    setMessages([])
    setSessionId(undefined)
    setInput("")
    setHistory(null)
    setTips(false)
    setError("")
  }

  async function run(action: (signal: AbortSignal) => Promise<void>) {
    if (task.current) return
    const controller = new AbortController()
    task.current = controller
    setBusy(true)
    setError("")
    setTips(false)
    try {
      await action(controller.signal)
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Încearcă din nou.")
    } finally {
      if (controller === task.current) {
        task.current = null
        setBusy(false)
      }
    }
  }

  function showHistory(id?: string) {
    if (history && !id) { setHistory(null); setError(""); return }
    void run(async signal => {
      const res = await request(id ? "messages?sessionId=" + encodeURIComponent(id) : "sessions", signal)
      const data = await res.json()
      if (signal.aborted) return
      if (!id) setHistory(data.sessions || [])
      else {
        setSessionId(id)
        setInput("")
        setMessages(data.messages.filter((m: Message) => ["user", "assistant"].includes(m.role)))
        setHistory(null)
      }
    })
  }

  function send(text: string) {
    const value = text.trim()
    if (!value) return
    void run(async signal => {
      setInput("")
      const prior: Message[] = [...messages, { role: "user", content: value }]
      setMessages(prior)
      const res = await request("chat", signal, {
        input: value, source: "mobile_insight", page, sessionId,
        chapter: document.querySelector<HTMLElement>("[data-insight-chapter]")?.dataset.insightChapter,
        deadlines: document.querySelector<HTMLElement>("[data-insight-deadlines]")?.dataset.insightDeadlines?.split(","),
        subject: document.querySelector<HTMLElement>("[data-insight-subject]")?.dataset.insightSubject,
        activity: document.querySelector<HTMLElement>("[data-insight-activity]")?.dataset.insightActivity,
      })
      const reader = res.body?.getReader()
      if (!reader) throw new Error("Lipsește răspunsul. Încearcă din nou.")
      const decoder = new TextDecoder()
      let buffer = "", content = ""
      while (!signal.aborted) {
        const chunk = await reader.read()
        if (signal.aborted) return
        if (chunk.done) break
        buffer += decoder.decode(chunk.value, { stream: true })
        const events = buffer.split("\n\n")
        buffer = events.pop() || ""
        for (const event of events) {
          if (!event.startsWith("data: ")) continue
          const data = JSON.parse(event.slice(6))
          if (data.sessionId) setSessionId(data.sessionId)
          if (data.type === "error") throw new Error(data.error)
          if (data.type === "text") content += data.content
          if (data.type === "text" || data.type === "done") {
            setMessages([...prior, { role: "assistant", content, agent_artifacts: data.agentArtifacts }])
          }
          if (data.type === "done") { reader.releaseLock(); return }
        }
      }
      throw new Error("Conexiunea s-a întrerupt. Încearcă din nou.")
    })
  }

  const prompts = (!messages.length && tips ? [
    "Explică-mi lecția curentă printr-un exemplu",
    "Ce ar trebui să repet înainte de următorul pas?",
    "Fă-mi un plan de studiu pentru 20 de minute",
    "Cum pot lega ce învăț de viața de zi cu zi?",
  ] : suggestions).map((text, i) => {
    const Icon = icons[i]
    return <button key={text} onClick={() => send(text)} className="flex min-h-12 w-full items-center gap-4 border-b border-zinc-200 px-3 py-3 text-left text-sm font-medium last:border-0 active:bg-zinc-50">
      <Icon className={"size-[18px] shrink-0 " + colors[i]} />{text}
    </button>
  })
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[800] bg-black/10"/>
        <Dialog.Content ref={panel} data-insight-sheet="" aria-describedby={undefined}
          className="fixed inset-x-0 top-0 z-[801] flex h-dvh flex-col bg-white text-zinc-800 outline-none [animation-duration:700ms] ease-out data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-full data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom-full motion-reduce:animate-none">
          <Dialog.Title className="sr-only">Insight</Dialog.Title>
          <header className="flex items-center gap-2 px-4 pb-2 pt-[calc(1rem+env(safe-area-inset-top))]">
            <Dialog.Close className={button} aria-label="Închide Insight"><ChevronDown size={22}/></Dialog.Close>
            <div className="flex-1 text-center font-bold">{history ? "Istoric" : messages.length ? "Insight" : ""}</div>
            <button disabled={busy} className={button} aria-label="Istoric conversații" aria-pressed={!!history} onClick={() => showHistory()}><History size={19}/></button>
            <button className={button} aria-label="Conversație nouă" onClick={reset}><SquarePen size={18}/></button>
          </header>
          <div ref={scroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
            {history ? <div className="mx-auto max-w-lg py-5">
              {!history.length && <p>Nu ai conversații salvate.</p>}
              {history.map(s => <button key={s.id} disabled={busy} onClick={() => showHistory(s.id)}
                className="block w-full truncate border-b py-4 text-left text-sm">{s.title || "Conversație"}</button>)}
            </div> : !messages.length ? (
              <div className="mx-auto flex min-h-full max-w-lg flex-col justify-center gap-[clamp(28px,8dvh,84px)] py-6">
                <h2 className="break-words text-center text-lg font-bold leading-tight"><span className="mb-3 block text-2xl">👋</span>
                  Bună{name ? ", " + name : ""}!<br/>Ce ai vrea să știi?
                </h2>
                <div>{prompts}</div>
              </div>
            ) : <div className="mx-auto max-w-lg space-y-4 py-5 text-[15px] leading-relaxed">
              {messages.map((m, i) => m.role === "user" ?
                <p key={i} className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap break-words rounded-3xl rounded-br-md bg-violet-100 px-4 py-3 text-violet-950">{m.content || "Atașament"}</p> :
                <div key={i}>
                  <div className="w-fit max-w-full space-y-2 overflow-x-auto break-words rounded-3xl rounded-bl-md border border-b-[3px] border-zinc-200 px-4 py-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
                    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]} components={{img: () => null}}>{m.content}</ReactMarkdown>
                  </div>
                  {m.agent_artifacts?.flatMap(a => a.type === "resource_references" ? a.resources : []).map(r =>
                    <Resource key={r.type + r.id} item={r} close={() => onOpenChange(false)} />)}
                </div>)}
            </div>}
            {busy && <Loader2 className="mb-3 size-5 animate-spin text-violet-600" aria-label="Se încarcă"/>}
            {error && <div role="alert" className="py-2 text-sm text-red-700">{error}
              {!history && messages.at(-1)?.role === "user" && <button className="ml-2 underline" onClick={() => setInput(messages.at(-1)!.content)}>Reia întrebarea</button>}
            </div>}
          </div>
          {!history && <footer className="mx-auto w-full max-w-lg px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2">
            {tips && messages.length > 0 && <div className="max-h-[34dvh] overflow-y-auto border-t">{prompts}</div>}
            <div aria-hidden className="pointer-events-none relative -mb-3 ml-auto mr-3 h-[clamp(58px,13dvh,92px)] aspect-[4/3] select-none overflow-hidden">
              <img src={PROBLEMS_BG_AVATAR_SRC} alt="" draggable={false}
                className="absolute -top-[16%] right-0 w-full" />
            </div>
            <form className="relative flex items-center gap-2" onSubmit={e => { e.preventDefault(); send(input) }}>
              <button type="button" className={button + " rounded-full"} disabled={busy} aria-expanded={tips} aria-label="Sugestii" onClick={() => setTips(!tips)}><Plus className={tips ? "rotate-45" : ""}/></button>
              <div className="flex min-w-0 flex-1 items-center rounded-full bg-zinc-100 p-1 pl-4">
                <input className="min-w-0 flex-1 bg-transparent text-base outline-none" aria-label="Mesaj pentru Insight" placeholder="Scrie-i lui Insight" value={input} onChange={e => setInput(e.target.value)}/>
                <button aria-label="Trimite" disabled={!input.trim() || busy} className="grid size-10 place-items-center rounded-full bg-[#5934cb] text-white disabled:opacity-60"><ArrowUp size={21}/></button>
              </div>
            </form>
          </footer>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
