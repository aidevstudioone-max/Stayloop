import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useScroll, useTransform, useInView, useMotionValueEvent, useReducedMotion } from 'framer-motion'
import Hotel, { Skyline, useLitWindows } from './components/Hotel.jsx'
import { IconCalendar, IconKey, IconUsers, IconChart, IconBed, IconShield, IconCheck, IconMenu, IconClose, IconArrowRight } from './components/Icons.jsx'

const ease = [0.22, 1, 0.3, 1]
const rise = (d = 0) => ({ initial: { opacity: 0, y: 28 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.3 }, transition: { duration: 0.9, delay: d, ease } })

function useNarrow(bp = 900) {
  const [n, setN] = useState(() => typeof window !== 'undefined' && window.innerWidth < bp)
  useEffect(() => {
    const mq = window.matchMedia(`(max-width:${bp - 1}px)`)
    const on = () => setN(mq.matches)
    on(); mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [bp])
  return n
}

function CountUp({ to, suffix = '', prefix = '', dur = 1.4 }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!inView) return
    let raf, t0
    const step = (t) => {
      t0 ??= t
      const p = Math.min(1, (t - t0) / (dur * 1000))
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [inView, to, dur])
  return <b ref={ref}>{prefix}{v.toLocaleString('en-IN')}{suffix}</b>
}

/* ------------------------------------------------------------------ nav */

const LINKS = [
  { href: '#tonight', label: 'Tonight' },
  { href: '#features', label: 'Features' },
  { href: '#flow', label: 'How it books' },
  { href: '#pricing', label: 'Pricing' },
]

function Nav() {
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const on = () => setSolid(window.scrollY > window.innerHeight * 0.75)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <header className={`nav ${solid || open ? 'solid' : ''}`}>
      <div className="wrap nav-in">
        <a href="#top" className="logo"><span className="logo-mark"><IconKey width={17} height={17} /></span>Stayloop</a>
        <nav className="nav-links">{LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}</nav>
        <a href="app.html" className="btn btn-glow nav-cta">Open the front desk</a>
        <button className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? <IconClose /> : <IconMenu />}</button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div className="mnav" initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.35, ease }}>
            {LINKS.map((l) => <a key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</a>)}
            <a href="app.html">Open the front desk →</a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

/* ----------------------------------------------------------------- hero */

const PINGS = [
  { who: 'Rahul Verma', what: 'Deluxe Garden Room · 3 nights', amt: '₹8,400' },
  { who: 'Ananya Iyer', what: 'Family Suite · 3 nights', amt: '₹15,600' },
  { who: 'Neha Gupta', what: 'Standard Room 102 · 2 nights', amt: '₹3,600' },
  { who: 'Priya Nair', what: 'Checked in · Standard 101', amt: '✓' },
]

const STARS = Array.from({ length: 60 }, (_, i) => ({ l: (i * 37) % 100, t: (i * 53) % 100, d: (i % 7) * 0.5, s: i % 5 === 0 ? 3 : 2 }))

function Hero() {
  const ref = useRef(null)
  const still = useReducedMotion()
  const lit = useLitWindows(!still)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const hotelY = useTransform(scrollYProgress, [0, 1], [0, 120])
  const moonY = useTransform(scrollYProgress, [0, 1], [0, 220])
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -60])
  const [p, setP] = useState(0)
  useEffect(() => {
    if (still) return
    const id = setInterval(() => setP((x) => (x + 1) % PINGS.length), 3200)
    return () => clearInterval(id)
  }, [still])

  return (
    <section id="top" className="hero" ref={ref}>
      <div className="stars" aria-hidden="true">
        {STARS.map((s, i) => <i key={i} style={{ left: `${s.l}%`, top: `${s.t}%`, animationDelay: `${s.d}s`, width: s.s, height: s.s }} />)}
      </div>
      <motion.div className="moon" style={{ y: moonY }} aria-hidden="true" />

      <div className="wrap hero-grid">
        <motion.div className="hero-copy" style={{ y: copyY }}>
          <motion.span className="eyebrow" style={{ color: 'rgba(243,236,225,.7)' }} {...rise(0.1)}>Hotel &amp; stay management for independent properties</motion.span>
          <h1>
            <motion.span style={{ display: 'block' }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.15, ease }}>Every room,</motion.span>
            <motion.span style={{ display: 'block' }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.27, ease }}>every booking,</motion.span>
            <motion.em style={{ display: 'block' }} initial={{ opacity: 0, y: 40, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 1.3, delay: 0.5, ease }}>always in sync.</motion.em>
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.8 }}>
            Real-time availability, an instant booking flow, and a dashboard that tells you what's happening tonight — no spreadsheets, no double-bookings.
          </motion.p>
          <motion.div className="hero-cta" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.95, ease }}>
            <a href="app.html" className="btn btn-glow">Try the live demo <IconArrowRight width={16} height={16} /></a>
            <a href="#tonight" className="btn btn-line">See tonight's board</a>
          </motion.div>
          <motion.div className="hero-facts" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>
            <span><i />6 room types</span><span><i />Live availability</span><span><i />Zero setup</span>
          </motion.div>
        </motion.div>

        <motion.div className="hotel-wrap" style={{ y: hotelY }} initial={{ opacity: 0, y: 80 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.4, ease }}>
          <Hotel lit={lit} />
          <AnimatePresence mode="wait">
            <motion.div key={p} className="ping" style={{ left: p % 2 ? '52%' : '-4%', top: p % 2 ? '30%' : '48%' }}
              initial={{ opacity: 0, y: 20, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -16, scale: 0.96 }} transition={{ duration: 0.6, ease }}>
              <span className="ping-ic"><IconBed width={18} height={18} /></span>
              <span><b>{PINGS[p].who}</b><span>{PINGS[p].what}</span></span>
              <em>{PINGS[p].amt}</em>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
      <div className="ground" aria-hidden="true" />
    </section>
  )
}

function Strip() {
  const words = ['Real-time availability', 'Instant booking', 'Occupancy dashboard', 'Card · UPI · Net banking', 'One-click cancellation', 'Guest records']
  const all = [...words, ...words]
  return (
    <div className="strip" aria-hidden="true">
      <div className="strip-track">{all.map((w, i) => <span key={i}>{w}<i /></span>)}</div>
    </div>
  )
}

/* ------------------------------------------------------------ tape chart */

const ROOMS = [
  ['Standard 101', 'Standard · 2 guests'], ['Standard 102', 'Standard · 2 guests'],
  ['Deluxe Garden', 'Deluxe · 3 guests'], ['Deluxe Balcony', 'Deluxe · 3 guests'],
  ['Executive Suite', 'Suite · 4 guests'], ['Family Suite', 'Suite · 5 guests'],
]
const BARS = [
  { r: 0, s: 2, l: 3, n: 'Priya Nair', c: 'c1' }, { r: 0, s: 7, l: 4, n: 'Walk-in', c: 'c3' },
  { r: 1, s: 7, l: 2, n: 'Neha Gupta', c: 'c2' }, { r: 1, s: 0, l: 2, n: 'S. Roy', c: 'c3' },
  { r: 2, s: 3, l: 3, n: 'Rahul Verma', c: 'c2' }, { r: 2, s: 9, l: 4, n: 'M. Das', c: 'c1' },
  { r: 4, s: 0, l: 2, n: 'Amit Shah', c: 'c1' }, { r: 4, s: 5, l: 5, n: 'Corporate', c: 'c3' },
  { r: 5, s: 12, l: 2, n: 'Ananya Iyer', c: 'c2' }, { r: 5, s: 2, l: 4, n: 'K. Bose', c: 'c1' },
]
const TODAY = 3

function Tape() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, amount: 0.25 })
  const still = useReducedMotion()
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i - TODAY)
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })
  })
  const pct = (n) => `${(n / 14) * 100}%`
  return (
    <section id="tonight" className="sec">
      <div className="wrap">
        <div className="tape-head">
          <motion.div {...rise()}>
            <span className="eyebrow">Tonight at the property</span>
            <h2 className="title">The whole house, <em>at a glance.</em></h2>
          </motion.div>
          <motion.p className="lede" {...rise(0.1)}>Every room, every night, on one board. Bookings land the moment they're paid, and a room that's taken simply can't be sold twice.</motion.p>
        </div>

        <motion.div className="tape" ref={ref} {...rise(0.05)}>
          <div className="tape-top">
            <b>Two weeks, six rooms</b>
            <div className="legend">
              <span><i style={{ background: 'var(--night-3)' }} />Direct</span>
              <span><i style={{ background: 'var(--terra)' }} />Online</span>
              <span><i style={{ background: 'var(--sage)' }} />Walk-in</span>
              <span><i style={{ background: 'var(--glow)' }} />Being booked</span>
            </div>
          </div>
          <div className="tape-scroll">
            <div className="tape-grid">
              <div />
              <div className="tape-days">{days.map((d, i) => <span key={i} className={i === TODAY ? 'today' : ''}>{d}</span>)}</div>
              {ROOMS.map(([name, sub], r) => (
                <div key={name} style={{ display: 'contents' }}>
                  <div className="tape-room">{name}<small>{sub}</small></div>
                  <div className="tape-lane">
                    {r === 0 && <span className="today-line" style={{ left: `calc(${pct(TODAY)} + ${100 / 28}%)`, height: '600%' }} />}
                    {BARS.filter((b) => b.r === r).map((b, i) => (
                      <motion.span key={i} className={`bar ${b.c}`} style={{ left: `calc(${pct(b.s)} + 3px)`, width: `calc(${pct(b.l)} - 6px)` }}
                        initial={{ scaleX: 0, opacity: 0 }} animate={inView ? { scaleX: 1, opacity: 1 } : {}} transition={{ duration: 0.8, delay: 0.2 + (r * 2 + i) * 0.08, ease }}>
                        {b.n}
                      </motion.span>
                    ))}
                    {r === 3 && inView && !still && (
                      <>
                        <motion.span className="bar ghost" style={{ left: `calc(${pct(4)} + 3px)`, width: `calc(${pct(3)} - 6px)` }}
                          animate={{ scaleX: [0, 0, 1, 1, 1, 0], opacity: [0, 1, 1, 1, 1, 0] }} transition={{ duration: 5, times: [0, 0.1, 0.45, 0.7, 0.9, 1], repeat: Infinity, delay: 1.6 }}>
                          New · Deluxe Balcony
                        </motion.span>
                        <motion.svg className="cursor" viewBox="0 0 24 24" style={{ top: 22 }}
                          animate={{ left: [pct(4), pct(4), pct(7), pct(7), pct(7), pct(4)], opacity: [0, 1, 1, 1, 0, 0] }} transition={{ duration: 5, times: [0, 0.1, 0.45, 0.7, 0.9, 1], repeat: Infinity, delay: 1.6 }}>
                          <path d="M4 2l15 9-6.5 1.5L9 19z" fill="#fff" stroke="#1e1b18" strokeWidth="1.5" strokeLinejoin="round" />
                        </motion.svg>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="tape-stats">
            <div><CountUp to={83} suffix="%" /><span>Occupancy tonight</span></div>
            <div><CountUp to={12} /><span>Arrivals this week</span></div>
            <div><CountUp to={64200} prefix="₹" /><span>Booked revenue, next 14 days</span></div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------- key tags */

const FEATURES = [
  { no: '101', icon: IconCalendar, title: 'Real-time availability', body: 'Search any date range and instantly see which rooms are free — no manual cross-checking.' },
  { no: '102', icon: IconKey, title: 'Instant booking flow', body: 'Room to confirmation in under a minute, with a clean guest-facing form.' },
  { no: '201', icon: IconUsers, title: 'Guest & reservation records', body: 'Every booking in one table — search, review and cancel without email threads.' },
  { no: '202', icon: IconChart, title: 'Occupancy dashboard', body: 'Occupancy, bookings this week and revenue — updated the moment a booking lands.' },
  { no: '301', icon: IconBed, title: 'Room inventory', body: 'Every room type, rate and capacity laid out clearly for staff and guests.' },
  { no: '302', icon: IconShield, title: 'Flexible cancellation', body: 'Cancel or amend in a click — availability updates everywhere, immediately.' },
]

function Key({ f, i }) {
  const still = useReducedMotion()
  return (
    <motion.div className="key"
      initial={{ opacity: 0, rotate: i % 2 ? 14 : -14, y: -30 }}
      whileInView={{ opacity: 1, rotate: 0, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ type: 'spring', stiffness: 60, damping: 6, delay: i * 0.08 }}
      whileHover={still ? {} : { rotate: [0, -7, 5, -3, 1.5, 0], transition: { duration: 1.4 } }}>
      <div className="key-hook" />
      <div className="key-string" />
      <div className={`key-tag k${i}`}>
        <div className="key-no">{f.no}</div>
        <f.icon width={20} height={20} style={{ margin: '0 auto 12px', opacity: 0.8 }} />
        <h3>{f.title}</h3>
        <p>{f.body}</p>
      </div>
    </motion.div>
  )
}

function Features() {
  return (
    <section id="features" className="sec keys-sec">
      <div className="wrap">
        <motion.div className="keys-head" {...rise()}>
          <span className="eyebrow">Behind the front desk</span>
          <h2 className="title">Everything the desk needs. <em>Nothing it doesn't.</em></h2>
          <p className="lede">Six keys to a calmer reception. Hover one — they're hung the way the night porter left them.</p>
        </motion.div>
        <div className="keys-wrap">
          <div className="rail" aria-hidden="true" />
          <div className="keys">{FEATURES.map((f, i) => <Key key={f.no} f={f} i={i} />)}</div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------- booking flow */

const STEPS = [
  { t: 'Search the dates', b: 'Pick check-in, check-out and guests. Availability is checked against every live booking.' },
  { t: 'Choose a room', b: 'Free rooms stay bookable, taken ones grey out. Prices total themselves by the night.' },
  { t: 'Pay securely', b: 'Card, UPI or net banking, in one sheet — with the amount shown before anything is charged.' },
  { t: 'Confirmed', b: 'A booking ID, a receipt, and the board updates everywhere — dashboard included.' },
]

function Screen({ s }) {
  const fade = { initial: { opacity: 0, x: 40 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -40 }, transition: { duration: 0.5, ease } }
  if (s === 0) return (
    <motion.div className="scr" {...fade}>
      <span className="sub">Stayloop · Rooms</span>
      <h4>Where are you<br />staying tonight?</h4>
      <div className="f-row"><div className="f"><small>Check-in</small>Mon, 22 Dec</div><div className="f"><small>Check-out</small>Thu, 25 Dec</div></div>
      <div className="f"><small>Guests</small>2 adults</div>
      <motion.div className="f" style={{ background: '#fff', boxShadow: '0 0 0 2px var(--glow)' }} animate={{ opacity: [0.6, 1, 0.6] }} transition={{ repeat: Infinity, duration: 1.8 }}><small>Searching</small>Checking 6 rooms…</motion.div>
      <div className="f-btn">Search availability</div>
    </motion.div>
  )
  if (s === 1) return (
    <motion.div className="scr" {...fade}>
      <span className="sub">22 – 25 Dec · 2 guests</span>
      <h4>4 rooms free</h4>
      {[['Standard 101', '₹1,800', 'linear-gradient(135deg,#d77a4c,#e9a96f)', 0], ['Deluxe Garden', '₹2,800', 'linear-gradient(135deg,#6c9a7d,#a8c6a9)', 1], ['Deluxe Balcony', '₹2,800', 'linear-gradient(135deg,#7a5b8c,#b494c4)', 0], ['Executive Suite', '₹4,600', 'linear-gradient(135deg,#2b3566,#5a6aa8)', 0]].map(([n, pr, g, sel], i) => (
        <motion.div key={n} className={`mini-room ${sel ? 'sel' : ''}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08 }}>
          <span className="ph" style={{ background: g }} /><span><b>{n}</b>per night</span><em>{pr}</em>
        </motion.div>
      ))}
      <div className="f-btn glow">Book Deluxe Garden · ₹8,400</div>
    </motion.div>
  )
  if (s === 2) return (
    <motion.div className="scr" {...fade}>
      <span className="sub">Secure payment</span>
      <h4>₹8,400</h4>
      <div className="tabs3"><span className="on">Card</span><span>UPI</span><span>Net banking</span></div>
      <motion.div className="paycard" initial={{ rotateY: 50, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ duration: 0.8, ease }}>
        <span>STAYLOOPPAY</span><b>4111 •••• •••• 2048</b><span>R. VERMA · 08/29</span>
      </motion.div>
      <div className="f"><small>Name on card</small>Rahul Verma</div>
      <div className="f-btn glow">Pay ₹8,400</div>
    </motion.div>
  )
  return (
    <motion.div className="scr done" {...fade}>
      <div className="tick"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.5l5.5 5.5L20 6" /></svg></div>
      <h4>You're booked.</h4>
      <span className="sub">Booking RM-4127 · Deluxe Garden Room</span>
      <motion.div className="keycard" initial={{ y: 60, opacity: 0, rotate: -8 }} animate={{ y: 0, opacity: 1, rotate: -4 }} transition={{ delay: 0.35, type: 'spring', stiffness: 90, damping: 12 }}>
        STAYLOOP · ROOM<b>201</b>22 – 25 DEC
      </motion.div>
    </motion.div>
  )
}

function Flow() {
  const tall = useRef(null)
  const narrow = useNarrow()
  const [step, setStep] = useState(0)
  const { scrollYProgress } = useScroll({ target: tall, offset: ['start start', 'end end'] })
  useMotionValueEvent(scrollYProgress, 'change', (v) => { if (!narrow) setStep(Math.min(3, Math.floor(v * 4))) })
  useEffect(() => {
    if (!narrow) return
    const id = setInterval(() => setStep((s) => (s + 1) % 4), 3000)
    return () => clearInterval(id)
  }, [narrow])

  return (
    <section id="flow" className="flow on-night">
      <div className="flow-tall" ref={tall}>
        <div className="wrap flow-sticky">
          <div>
            <span className="eyebrow">How a booking happens</span>
            <h2 className="title">From search to <em>keys in hand.</em></h2>
            <ol className="flow-steps">
              {STEPS.map((s, i) => (
                <li key={s.t} className={i === step ? 'on' : ''}>
                  <b>0{i + 1}</b>
                  <div><h3>{s.t}</h3><p>{s.b}</p></div>
                </li>
              ))}
            </ol>
          </div>
          <div className="phone">
            <div className="phone-scr">
              <span className="phone-notch" />
              <AnimatePresence mode="wait"><Screen key={step} s={step} /></AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------- live preview */

function Preview() {
  return (
    <section id="preview" className="sec" style={{ background: 'var(--linen)' }}>
      <div className="wrap">
        <div className="tape-head">
          <motion.div {...rise()}>
            <span className="eyebrow">Live, not a mock-up</span>
            <h2 className="title">This is the actual app. <em>Go on, book a room.</em></h2>
          </motion.div>
          <motion.div {...rise(0.1)}>
            <p className="lede">Everything below is running in your browser — search dates, pay with a test card, cancel it again. Nothing real is charged.</p>
            <a href="app.html" className="btn btn-ink" style={{ marginTop: 24 }}>Open it full screen <IconArrowRight width={16} height={16} /></a>
          </motion.div>
        </div>
        <motion.div className="preview-frame" initial={{ opacity: 0, y: 60, rotateX: 12 }} whileInView={{ opacity: 1, y: 0, rotateX: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 1.1, ease }} style={{ transformPerspective: 1400 }}>
          <div className="preview-bar"><i /><i /><i /><span>stayloop.thikaana.co/app</span></div>
          <iframe src="app.html" title="Stayloop live app" loading="lazy" />
        </motion.div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------- pricing */

const PLANS = [
  { no: 'Room 01', name: 'Solo Host', price: '₹1,499', unit: '/mo', desc: 'A single property, up to 6 rooms.', features: ['Up to 6 rooms', 'Real-time availability search', 'Booking & cancellation management', 'Email support'], cta: 'Try the demo', href: 'app.html' },
  { no: 'Most chosen', name: 'Boutique', price: '₹3,499', unit: '/mo', desc: 'Growing properties, up to 25 rooms.', features: ['Up to 25 rooms', 'Everything in Solo Host', 'Occupancy & revenue dashboard', 'Priority support'], cta: 'Try the demo', href: 'app.html', feat: true },
  { no: 'Room 03', name: 'Portfolio', price: 'Custom', unit: '', desc: 'Multi-property groups and chains.', features: ['Unlimited rooms & properties', 'Everything in Boutique', 'Multi-property reporting', 'Dedicated onboarding'], cta: 'Talk to us', href: 'https://thikaana.co/#contact' },
]

function Pricing() {
  return (
    <section id="pricing" className="sec">
      <div className="wrap">
        <motion.div className="keys-head" {...rise()}>
          <span className="eyebrow">Pricing</span>
          <h2 className="title">Pick your door.</h2>
          <p className="lede">Every plan has the full booking engine and dashboard. Choose by how many rooms you run.</p>
        </motion.div>
        <div className="doors" style={{ marginTop: 60 }}>
          {PLANS.map((p, i) => (
            <motion.div key={p.name} className={`door ${p.feat ? 'feat' : ''}`} {...rise(i * 0.1)}>
              <span className="door-plate">{p.no}</span>
              <span className="knob" aria-hidden="true" />
              <h3>{p.name}</h3>
              <div className="price">{p.price}<small>{p.unit}</small></div>
              <p className="d-desc">{p.desc}</p>
              <ul>{p.features.map((f) => <li key={f}><IconCheck width={15} height={15} />{f}</li>)}</ul>
              <a href={p.href} className={`btn ${p.feat ? 'btn-glow' : 'btn-ink'}`}>{p.cta}</a>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ----------------------------------------------------------- cta + foot */

function Cta() {
  const still = useReducedMotion()
  const lit = useLitWindows(!still)
  return (
    <section className="cta">
      <div className="wrap">
        <motion.h2 {...rise()}>Leave the<br /><em>lights on.</em></motion.h2>
        <motion.p {...rise(0.1)}>No sign-up, no setup. Walk straight into a working front desk and book your first room in a minute.</motion.p>
        <motion.div {...rise(0.2)}><a href="app.html" className="btn btn-glow">Open the live demo <IconArrowRight width={16} height={16} /></a></motion.div>
      </div>
      <Skyline lit={lit} />
    </section>
  )
}

function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-in">
          <a href="#top" className="logo"><span className="logo-mark"><IconKey width={17} height={17} /></span>Stayloop</a>
          <nav>{LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}<a href="app.html">Live demo</a></nav>
        </div>
        <small>© 2026 Stayloop. Demo product by ठिkaana — no real bookings are processed; all data lives in your browser.</small>
      </div>
    </footer>
  )
}

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Strip />
        <Tape />
        <Features />
        <Flow />
        <Preview />
        <Pricing />
        <Cta />
      </main>
      <Footer />
    </>
  )
}
