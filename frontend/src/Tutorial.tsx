import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { pathFor } from './api'
import market from './assets/brand/market.png'
import discovery from './assets/brand/discovery.png'
import winner from './assets/brand/winner.webp'
import './tutorial.css'

const preference = 'vbeyond.tutorial.dismissed'
const exampleStock = pathFor('KR:KOSPI:004370')
const steps = [
  { path: '/', target: '.market-tabs', character: market, title: '국내와 미국 시장을 오가세요',
    text: '시장을 바꾸면 지수와 종목 목록이 함께 바뀌어요. 궁금한 종목을 누르면 기간별 주가 차트를 볼 수 있어요.' },
  { path: '/find-stocks', target: '.finder-stocks > article', character: discovery, title: '익숙한 상품에서 종목을 찾아보세요',
    text: '라면처럼 관심 있는 상품군을 고르면 그 상품을 판매하는 기업이 모여요. 종목명 아래에서 각 기업의 대표 상품도 확인해 보세요.' },
  { path: '/health?topic=sodium-nitrite', target: '.topic-assessment .disease-evidence > p:nth-child(2)', character: discovery, title: '성분에서 관련 기업으로 이어져요',
    text: '아질산나트륨을 예로 들어 볼게요. 어떤 조건에서 건강 쟁점이 되는지 근거를 읽고, 아래에서 해당 성분을 표시한 상품과 종목을 확인해 보세요.' },
  { path: '/find-products', target: '.comparison-card-grid > article', character: discovery, title: '상품별로 자세히 살펴보세요',
    text: '이번에는 기업 대신 상품이 모여 있어요. 상품명을 누르면 성분과 자료 출처를 확인하고, 비교 자료가 있는 상품은 대안까지 찾아볼 수 있어요.' },
  { path: exampleStock, target: '.performance-share-visual', character: market, title: '브랜드가 차지하는 몫을 보세요',
    text: '농심의 예시예요. 원형 차트의 점선을 따라가면 각 브랜드의 판매액과 점유율을 볼 수 있어요. 분기를 바꿔 추이도 살펴보세요.' },
  { path: exampleStock, target: '.health-peers .comparison-card', character: winner, title: '다른 기업의 상품과 비교해 보세요',
    text: '같은 기준으로 비교한 수치와 얼마나 차이 나는지 볼 수 있어요. 카드 아래 종목명을 누르면 그 상품을 판매하는 기업으로 이동해요.' },
  { path: '/ai', target: '#question', character: discovery, title: '궁금한 조건을 말로 찾아보세요',
    text: '“나트륨이 낮은 라면”처럼 입력해 보세요. 탐색 설명을 먼저 읽고, 조건에 맞는 상품과 관련 종목을 함께 살펴볼 수 있어요.' },
] as const

type Stage = 'welcome' | number | null
type Step = typeof steps[number]

export function useTutorial() {
  const [stage, setStage] = useState<Stage>(() => {
    try { return localStorage.getItem(preference) === '1' ? null : 'welcome' } catch { return 'welcome' }
  })
  const origin = useRef<{ scroll: number; replay: boolean } | null>(null)
  const [showUS, setShowUS] = useState(false)
  useEffect(() => {
    if (stage !== 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setTimeout(() => setShowUS(true), 2000)
    return () => { window.clearTimeout(timer); setShowUS(false) }
  }, [stage])
  const start = () => {
    origin.current = { scroll: window.scrollY, replay: stage === null }
    setStage(0)
  }
  const close = (remember: boolean) => {
    if (remember) {
      try { localStorage.setItem(preference, '1') } catch { /* 저장이 차단된 브라우저에서는 현재 방문에만 적용 */ }
    }
    setStage(null)
  }
  useLayoutEffect(() => {
    if (stage !== null || !origin.current) return
    window.scrollTo(0, origin.current.scroll)
    if (origin.current.replay) document.getElementById('replay-tutorial')?.focus({ preventScroll: true })
    origin.current = null
  }, [stage])
  useLayoutEffect(() => {
    if (stage === null) return
    const leave = () => { origin.current = null; setStage(null) }
    window.addEventListener('popstate', leave)
    return () => window.removeEventListener('popstate', leave)
  }, [stage])
  const step = typeof stage === 'number' ? steps[stage] : undefined
  const path = stage === 0 && showUS ? '/?market=US' : step?.path
  return { stage, step, path, start, close, setStage }
}

// 말풍선과 고정 헤더 사이에 실제 요소를 배치하고, 비동기 콘텐츠의 높이 변화도 반영합니다.
function useSpotlight(step?: Step) {
  const coach = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const panel = coach.current
    const frame = ring.current
    const page = document.querySelector<HTMLElement>('.route-content')
    if (!step || !panel || !frame || !page) return
    let target: HTMLElement | null = null
    let request = 0
    const paint = () => {
      request = 0
      if (!target) return
      const top = (document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0) + 12
      const bottom = panel.getBoundingClientRect().top - 16
      const box = target.getBoundingClientRect()
      const space = Math.max(0, bottom - top)
      const offset = box.top - (top + Math.max(0, (space - box.height) / 2))
      if (Math.abs(offset) > 1) window.scrollBy({ top: offset, behavior: 'instant' })
      const rect = target.getBoundingClientRect()
      const y = Math.max(top - 5, rect.top - 5)
      const height = Math.min(bottom + 5, rect.bottom + 5) - y
      frame.hidden = height <= 0 || rect.width === 0
      Object.assign(frame.style, { top: y + 'px', left: rect.left - 5 + 'px', width: rect.width + 10 + 'px', height: Math.max(0, height) + 'px' })
    }
    const schedule = () => { if (!request) request = requestAnimationFrame(paint) }
    const sizes = new ResizeObserver(schedule)
    const find = () => {
      const next = page.querySelector<HTMLElement>(step.target)
      if (next === target) return
      if (target) sizes.unobserve(target)
      target = next
      frame.hidden = !target
      if (target) sizes.observe(target)
      schedule()
    }
    const changes = new MutationObserver(find)
    changes.observe(page, { childList: true, subtree: true })
    sizes.observe(panel)
    sizes.observe(page)
    window.addEventListener('resize', schedule)
    find()
    return () => {
      changes.disconnect()
      sizes.disconnect()
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(request)
      frame.hidden = true
    }
  }, [step])
  return { coach, ring }
}

export function Tutorial({ tour }: { tour: ReturnType<typeof useTutorial> }) {
  const { stage, step, close } = tour
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const { coach, ring } = useSpotlight(step)
  useLayoutEffect(() => {
    const node = dialog.current
    if (!node) return
    node.showModal()
    return () => node.close()
  }, [])
  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }) }, [stage])
  const last = stage === steps.length - 1
  return <dialog ref={dialog} className="site-tour" data-guiding={!!step}
    aria-labelledby="tutorial-title" aria-describedby="tutorial-description"
    onCancel={event => { event.preventDefault(); close(false) }}>
    {step && typeof stage === 'number' ? <>
      <div className="tour-ring" ref={ring} hidden aria-hidden />
      <div className="tour-coach" ref={coach}>
        <div key={stage} className="tour-speech">
          <div className="tour-meta"><span aria-label={`${steps.length}단계 중 ${stage + 1}단계`}>{stage + 1} / {steps.length}</span>
            <button className="tour-close" aria-label="튜토리얼 닫기" onClick={() => close(false)}><X size={18} /></button></div>
          <h2 id="tutorial-title" ref={title} tabIndex={-1}>{step.title}</h2>
          <p id="tutorial-description">{step.text}</p>
          <div className="tour-controls">
            {stage > 0 && <button className="tour-secondary" onClick={() => tour.setStage(stage - 1)}><ChevronLeft size={16} />이전</button>}
            <button className="tour-primary" onClick={() => last ? close(true) : tour.setStage(stage + 1)}>
              {last ? <>완료<Check size={16} /></> : <>다음<ChevronRight size={16} /></>}</button>
          </div>
        </div>
        <img className="tour-character" src={step.character} alt="" />
      </div>
    </> : <div className="tour-welcome">
      <img src={winner} alt="" />
      <h2 id="tutorial-title" ref={title} tabIndex={-1}>튜토리얼을 보시겠어요?</h2>
      <p id="tutorial-description">상품과 성분에서 기업을 찾는 방법을<br />실제 화면에서 함께 살펴봐요.</p>
      <button className="tour-primary" onClick={tour.start}>튜토리얼 보기<ChevronRight size={17} /></button>
      <button className="tour-skip" onClick={() => close(true)}>다시 보지 않기</button>
    </div>}
  </dialog>
}
