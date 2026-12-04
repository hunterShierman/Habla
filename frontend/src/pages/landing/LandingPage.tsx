import { Link } from 'react-router-dom'
import './LandingPage.css'

// ── Colour palette ────────────────────────────────────────────────
const C = {
  void:   'var(--atlas-ink)',
  abyss:  'var(--atlas-ink-soft)',
  deep:   'var(--atlas-petrol-dark)',
  core:   'var(--atlas-petrol)',
  rich:   'var(--atlas-petrol)',
  vivid:  'var(--atlas-petrol-light)',
  bright: 'var(--atlas-mist)',
  glow:   'var(--atlas-glow)',
  // Light-mode surfaces
  bg:     'var(--atlas-paper)',
  bgCard: 'rgba(255,255,255,0.72)',
  bgCardSm: 'rgba(255,255,255,0.62)',
}

// ── Injected CSS ──────────────────────────────────────────────────

// ── Sub-components ────────────────────────────────────────────────
/**
 * Renders the decorative animated bars used to suggest an audio waveform.
 *
 * @remarks Accepts no props.
 * @returns The waveform bar elements.
 */
function WaveformBars() {
  const scales = [.42,.68,1,.88,.58,.95,.7,.45,.82,.62,1,.72,.52,.9,.76,.38,.85,.58,.74,.48]
  return (
    <div style={{ display:'flex', alignItems:'center', gap:3, height:38 }}>
      {scales.map((s, i) => (
        <div
          key={i}
          className="lp-wave-bar"
          style={{
            width: 3,
            height: s * 34,
            background: `linear-gradient(to top,${C.rich},${C.vivid})`,
            borderRadius: 2,
            animationDelay: `${i * 0.085}s`,
          }}
        />
      ))}
    </div>
  )
}

/**
 * Renders a row of decorative stars.
 *
 * @param n Number of stars to display; defaults to five.
 * @returns The requested number of star elements.
 */
function Stars({ n = 5 }: { n?: number }) {
  return (
    <div style={{ display:'flex', gap:3 }}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} style={{ color:C.vivid, fontSize:14 }}>★</span>
      ))}
    </div>
  )
}

// ── Data ──────────────────────────────────────────────────────────
const FEATURES = [
  { icon:'🎙️', title:'Real-time Voice AI',   desc:'Speak naturally and get instant responses. No typing, no delays — just live conversation.' },
  { icon:'📊', title:'Instant Feedback',       desc:'Grammar, fluency, and vocabulary scores after every session. See exactly what to work on.' },
  { icon:'🌍', title:'50+ Real Scenarios',     desc:'Ordering tapas, navigating Madrid, job interviews in Seville — situations from real life.' },
  { icon:'🕐', title:'Always Available',       desc:'Practice at 3am in your pajamas. The AI is patient, available, and never makes you feel silly.' },
  { icon:'🧠', title:'Smart Corrections',      desc:"Not just what's wrong — why it's wrong. Natural alternatives you'll actually remember." },
]

const TESTIMONIALS = [
  {
    name:'Sarah M.',  location:'San Francisco, CA', initials:'SM',
    accentColor: C.rich,
    months:'3 months', level:'Intermediate',
    quote:'I tried every language app out there and never felt confident actually speaking. Two weeks with Habla and I ordered tapas in Barcelona without freezing up. It genuinely works.',
  },
  {
    name:'James T.',  location:'Toronto, Canada',   initials:'JT',
    accentColor: C.core,
    months:'6 months', level:'Advanced',
    quote:"The AI never makes me feel embarrassed for mistakes. It just helps — like having a patient Spanish friend available at 2am when I can't sleep and want to practise.",
  },
  {
    name:'Maria K.',  location:'London, UK',         initials:'MK',
    accentColor: C.vivid,
    months:'1 month',  level:'Beginner → Intermediate',
    quote:'My grammar score went from 58 to 91 in one month. The instant feedback loop is genuinely addictive — I keep wanting to push every metric higher. Worth every penny.',
  },
]

const STEPS = [
  { n:'01', title:'Pick a scenario',  desc:'Choose from 50+ real-life situations — restaurants, airports, parties, job interviews, and more.' },
  { n:'02', title:'Start speaking',   desc:'The AI voices the other person. You respond naturally. No scripts, no pressure, no judgment.' },
  { n:'03', title:'Review your feedback', desc:'Get targeted feedback on grammar, fluency, and vocabulary, with corrections and useful phrases to review.' },
]

// Muted text colour for body copy
const MUTED = 'color-mix(in srgb, var(--atlas-ink-soft) 58%, transparent)'

// ── Page ──────────────────────────────────────────────────────────
/**
 * Renders the public marketing landing page and its product sections.
 *
 * @remarks Accepts no props.
 * @returns The landing page content.
 */
export function LandingPage() {
  return (
    <>

      <div style={{ fontFamily:"'DM Sans',sans-serif", background:'var(--page-gradient)', color:C.void, minHeight:'100vh', overflowX:'hidden' }}>

        {/* ── Background: soft blue-green glows + noise texture ── */}
        <div aria-hidden style={{ position:'fixed', inset:0, pointerEvents:'none', zIndex:0, overflow:'hidden' }}>
          <div style={{ position:'absolute', top:-240, left:-240, width:750, height:750, borderRadius:'50%',
            background:`radial-gradient(circle,color-mix(in srgb,${C.glow} 33.33%,transparent) 0%,transparent 68%)` }} />
          <div style={{ position:'absolute', top:'38%', right:-320, width:820, height:820, borderRadius:'50%',
            background:`radial-gradient(circle,color-mix(in srgb,${C.bright} 18.82%,transparent) 0%,transparent 68%)` }} />
          <div style={{ position:'absolute', bottom:-180, left:'28%', width:640, height:640, borderRadius:'50%',
            background:`radial-gradient(circle,color-mix(in srgb,${C.glow} 26.67%,transparent) 0%,transparent 68%)` }} />
          {/* noise texture */}
          <div style={{
            position:'absolute', inset:0,
            backgroundImage:`url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.06'/%3E%3C/svg%3E")`,
            opacity: 0.55,
          }} />
        </div>

        {/* ════════ NAV ════════ */}
        <nav style={{
          position:'sticky', top:0, zIndex:100,
          padding:'0 clamp(20px,4vw,48px)', height:70,
          display:'flex', alignItems:'center', justifyContent:'space-between',
          backdropFilter:'blur(24px)', WebkitBackdropFilter:'blur(24px)',
          background:'color-mix(in srgb, var(--atlas-paper) 82%, transparent)',
          borderBottom:`1px solid color-mix(in srgb, var(--atlas-petrol) 8%, transparent)`,
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:36, height:36, borderRadius:10, background:`linear-gradient(135deg,${C.rich},${C.vivid})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>💬</div>
            <span style={{ fontFamily:"var(--habla-heading-font)", fontSize:24, fontWeight:700, letterSpacing:'-0.5px', color:C.void }}>habla</span>
          </div>

          <div className="lp-nav-links" style={{ display:'flex', gap:32, alignItems:'center' }}>
            <a href="#how-it-works" className="lp-nav-link">How it works</a>
            <a href="#features"     className="lp-nav-link">Features</a>
            <a href="#testimonials" className="lp-nav-link">Reviews</a>
          </div>

          <div style={{ display:'flex', gap:14, alignItems:'center' }}>
            <Link to="/login" className="lp-nav-link">Sign in</Link>
            <Link to="/login" className="lp-btn-primary" style={{ padding:'10px 22px', fontSize:14 }}>Get started</Link>
          </div>
        </nav>

        {/* ════════ HERO ════════ */}
        <section style={{ position:'relative', zIndex:1, maxWidth:1180, margin:'0 auto', padding:'clamp(64px,10vw,110px) clamp(20px,4vw,48px) 80px' }}>
          <svg className="lp-hero-map" viewBox="0 0 760 560" aria-hidden="true" fill="none">
            <g stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
              <path d="M-20 125 276 9 772 54M-14 177 284 60 773 103M-10 228 296 111 773 151M3 281 307 162 777 201M39 324 320 214 776 250M97 357 334 267 779 299M163 390 347 322 780 351M206 425 362 371 781 400M258 459 376 423 780 447M309 492 390 476 779 495M370 534 405 526 780 544" />
              <path d="M-5 27 179 498M47 2 245 508M111-8 308 524M178-12 371 536M245-16 426 574M343-10 332 165 382 373 450 567M420-10 405 173 455 381 514 570M498-10 477 179 528 385 579 566M578-10 550 188 604 392 647 566M655-10 625 195 677 402 717 570M731-10 699 201 749 406 777 508" />
              <path d="M483 219 541 225 554 267 495 260Z" fill="var(--atlas-mist)" fillOpacity=".18" />
              <path d="M500 225 547 262M544 230 495 254" strokeWidth="1" />
              <path d="M-20 355Q156 301 267 259T475 217Q580 216 780 113" strokeWidth="3" />
            </g>
          </svg>
          <div className="lp-hero-grid" style={{ display:'flex', gap:60, alignItems:'center' }}>

            {/* Left copy */}
            <div style={{ flex:1, minWidth:0 }}>
              <div className="lp-fade-up" style={{
                animationDelay:'.08s',
                display:'inline-flex', alignItems:'center', gap:8,
                background:`color-mix(in srgb, var(--atlas-petrol-light) 10%, transparent)`,
                border:`1px solid color-mix(in srgb, var(--atlas-petrol-light) 22%, transparent)`,
                borderRadius:50, padding:'6px 16px',
                marginBottom:32, fontSize:13, fontWeight:500, color:C.rich,
              }}>
                <span style={{ width:7, height:7, borderRadius:'50%', background:C.vivid, boxShadow:`0 0 8px color-mix(in srgb,${C.vivid} 33.33%,transparent)`, display:'inline-block', flexShrink:0 }} />
                Powered by real-time AI voice
              </div>

              <h1 className="lp-fade-up" style={{
                animationDelay:'.18s',
                fontFamily:"var(--habla-heading-font)",
                fontSize:'clamp(54px,7.5vw,92px)',
                fontWeight:700, lineHeight:1.04,
                margin:'0 0 4px', letterSpacing:'-2.5px', color:C.void,
              }}>
                Speak Spanish.
              </h1>
              <h1 className="lp-fade-up lp-glow-text" style={{
                animationDelay:'.28s',
                fontFamily:"var(--habla-heading-font)",
                fontSize:'clamp(54px,7.5vw,92px)',
                fontWeight:700, lineHeight:1.04,
                margin:'0 0 36px', letterSpacing:'-2.5px', fontStyle:'italic',
              }}>
                For real.
              </h1>

              <p className="lp-fade-up" style={{
                animationDelay:'.38s',
                fontSize:18, lineHeight:1.75,
                color:MUTED,
                margin:'0 0 48px', maxWidth:480,
              }}>
                Practice Spanish conversation with an AI that talks back — naturally,
                patiently, in context. Get detailed scored feedback after every session.
                Build real confidence, fast.
              </p>

              <div className="lp-fade-up" style={{ animationDelay:'.48s', display:'flex', gap:16, flexWrap:'wrap', alignItems:'center' }}>
                <Link to="/login" className="lp-btn-primary">Start speaking →</Link>
                <a href="#how-it-works" className="lp-btn-ghost">See how it works</a>
              </div>

              <div className="lp-fade-up lp-hero-stats" style={{
                animationDelay:'.66s',
                marginTop:52, display:'flex', gap:40, flexWrap:'wrap',
              }}>
                {([['2,400+','active learners'],['50+','real scenarios'],['98%','satisfaction']] as [string,string][]).map(([n, l]) => (
                  <div key={l}>
                    <div style={{ fontFamily:"var(--habla-heading-font)", fontSize:34, fontWeight:700, color:C.rich, lineHeight:1 }}>{n}</div>
                    <div style={{ fontSize:12, color:MUTED, marginTop:5, textTransform:'uppercase', letterSpacing:'1px' }}>{l}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right mockup */}
            <div className="lp-mockup-wrap lp-float" style={{ flex:'0 0 420px', position:'relative', paddingBottom:40 }}>
              <div className="lp-orb-glow" style={{ position:'absolute', inset:-50, borderRadius:'50%', background:`radial-gradient(circle,color-mix(in srgb,${C.bright} 15.69%,transparent) 0%,transparent 70%)`, zIndex:-1 }} />

              {/* Main card */}
              <div className="lp-glass" style={{ padding:28, maxWidth:420, position:'relative', overflow:'hidden' }}>

                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:22 }}>
                  <div>
                    <div style={{ fontSize:11, color:MUTED, textTransform:'uppercase', letterSpacing:'1.5px', marginBottom:5 }}>Active session</div>
                    <div style={{ fontSize:15, fontWeight:600, color:C.void }}>Ordering at a Restaurant</div>
                  </div>
                  <div style={{ background:`color-mix(in srgb, var(--atlas-petrol-light) 10%, transparent)`, border:`1px solid color-mix(in srgb, var(--atlas-petrol-light) 20%, transparent)`, borderRadius:8, padding:'4px 10px', fontSize:12, color:C.rich, whiteSpace:'nowrap', marginLeft:12 }}>4:23</div>
                </div>

                {/* Chat */}
                <div style={{ display:'flex', flexDirection:'column', gap:12, marginBottom:20 }}>

                  <div style={{ display:'flex', gap:10, alignItems:'flex-end' }}>
                    <div style={{ width:30, height:30, borderRadius:'50%', flexShrink:0, background:`linear-gradient(135deg,${C.rich},${C.vivid})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14 }}>🤖</div>
                    <div style={{ background:`color-mix(in srgb, var(--atlas-petrol-light) 9%, transparent)`, border:`1px solid color-mix(in srgb, var(--atlas-petrol-light) 12%, transparent)`, borderRadius:'4px 16px 16px 16px', padding:'10px 14px', fontSize:14, color:C.void, lineHeight:1.5, maxWidth:'78%' }}>
                      ¡Buenos días! ¿Qué le apetece tomar hoy?
                    </div>
                  </div>

                  <div style={{ display:'flex', gap:10, alignItems:'flex-end', justifyContent:'flex-end' }}>
                    <div style={{ background:`color-mix(in srgb, var(--atlas-petrol) 10%, transparent)`, border:`1px solid color-mix(in srgb, var(--atlas-petrol) 14%, transparent)`, borderRadius:'16px 4px 16px 16px', padding:'10px 14px', fontSize:14, color:C.void, lineHeight:1.5, maxWidth:'78%' }}>
                      Um… quiero un café, por favor.
                    </div>
                    <div style={{ width:30, height:30, borderRadius:'50%', flexShrink:0, background:`color-mix(in srgb, var(--atlas-glow) 40%, transparent)`, border:`1px solid color-mix(in srgb, var(--atlas-petrol) 15%, transparent)`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:13 }}>👤</div>
                  </div>

                  <div style={{ display:'flex', gap:10, alignItems:'flex-end' }}>
                    <div style={{ width:30, height:30, borderRadius:'50%', flexShrink:0, background:`linear-gradient(135deg,${C.rich},${C.vivid})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14 }}>🤖</div>
                    <div style={{ background:`color-mix(in srgb, var(--atlas-petrol-light) 9%, transparent)`, border:`1px solid color-mix(in srgb, var(--atlas-petrol-light) 12%, transparent)`, borderRadius:'4px 16px 16px 16px', padding:'10px 14px', fontSize:14, color:C.void, lineHeight:1.5, maxWidth:'78%' }}>
                      ¡Claro! ¿Solo o con leche?
                    </div>
                  </div>
                </div>

                {/* Waveform */}
                <div style={{ background:`color-mix(in srgb, var(--atlas-petrol) 6%, transparent)`, borderRadius:12, padding:'10px 16px', display:'flex', alignItems:'center', gap:12 }}>
                  <div className="lp-rec-dot" style={{ width:8, height:8, borderRadius:'50%', background:'#e63b5c', boxShadow:'0 0 8px rgba(230,59,92,.45)', flexShrink:0 }} />
                  <WaveformBars />
                  <div style={{ fontSize:12, color:MUTED, flexShrink:0 }}>0:12</div>
                </div>
              </div>

              {/* Score card */}
              <div className="lp-glass-sm" style={{ position:'absolute', bottom:-24, right:-28, padding:'14px 18px', minWidth:165 }}>
                <div style={{ fontSize:10, color:MUTED, marginBottom:10, textTransform:'uppercase', letterSpacing:'1.5px' }}>Session score</div>
                {([['Grammar',82],['Fluency',74],['Vocab',89]] as [string,number][]).map(([label, val]) => (
                  <div key={label} style={{ display:'flex', alignItems:'center', gap:7, marginBottom:6 }}>
                    <div style={{ fontSize:11, color:MUTED, width:46 }}>{label}</div>
                    <div style={{ flex:1, height:4, background:'color-mix(in srgb, var(--atlas-petrol) 10%, transparent)', borderRadius:2, overflow:'hidden' }}>
                      <div style={{ height:'100%', width:`${val}%`, background:`linear-gradient(to right,${C.rich},${C.vivid})`, borderRadius:2 }} />
                    </div>
                    <div style={{ fontSize:11, color:C.rich, width:24, textAlign:'right' }}>{val}</div>
                  </div>
                ))}
              </div>

            </div>
          </div>
        </section>

        {/* ════════ HOW IT WORKS ════════ */}
        <section id="how-it-works" style={{ position:'relative', zIndex:1, padding:'100px clamp(20px,4vw,48px)' }}>
          <div style={{ maxWidth:1100, margin:'0 auto' }}>
            <div style={{ textAlign:'center', marginBottom:64 }}>
              <div style={{ fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'3.5px', color:C.vivid, marginBottom:16 }}>How Habla works</div>
              <h2 style={{ fontFamily:"var(--habla-heading-font)", fontSize:'clamp(36px,5vw,62px)', fontWeight:700, color:C.void, margin:0, letterSpacing:'-1.5px' }}>
                Three steps to <em className="lp-glow-text">fluency</em>
              </h2>
            </div>

            <div className="lp-steps-grid" style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:28 }}>
              {STEPS.map((step) => (
                <div key={step.n} className="lp-glass" style={{ padding:36 }}>
                  <div style={{ fontFamily:"var(--habla-heading-font)", fontSize:76, fontWeight:700, color:`color-mix(in srgb, var(--atlas-petrol-light) 12%, transparent)`, lineHeight:1, marginBottom:4, userSelect:'none' }}>{step.n}</div>
                  <h3 style={{ fontSize:20, fontWeight:600, color:C.void, margin:'0 0 12px' }}>{step.title}</h3>
                  <p style={{ fontSize:15, lineHeight:1.75, color:MUTED, margin:0 }}>{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ════════ FEATURES ════════ */}
        <section id="features" style={{ position:'relative', zIndex:1, padding:'80px clamp(20px,4vw,48px)' }}>
          <div style={{ maxWidth:1100, margin:'0 auto' }}>
            <div style={{ textAlign:'center', marginBottom:64 }}>
              <div style={{ fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'3.5px', color:C.vivid, marginBottom:16 }}>Everything you need</div>
              <h2 style={{ fontFamily:"var(--habla-heading-font)", fontSize:'clamp(36px,5vw,62px)', fontWeight:700, color:C.void, margin:0, letterSpacing:'-1.5px' }}>
                Built for <em className="lp-glow-text">speakers</em>,<br />not just learners
              </h2>
            </div>

            <div className="lp-feat-grid" style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:20 }}>
              {FEATURES.map((f) => (
                <div key={f.title} className="lp-glass lp-feature-card" style={{ padding:28 }}>
                  <div style={{ fontSize:34, marginBottom:16 }}>{f.icon}</div>
                  <h3 style={{ fontSize:18, fontWeight:600, color:C.void, margin:'0 0 10px' }}>{f.title}</h3>
                  <p style={{ fontSize:14, lineHeight:1.75, color:MUTED, margin:0 }}>{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ════════ TESTIMONIALS ════════ */}
        <section id="testimonials" style={{ position:'relative', zIndex:1, padding:'100px clamp(20px,4vw,48px)' }}>
          <div style={{ maxWidth:1100, margin:'0 auto' }}>
            <div style={{ textAlign:'center', marginBottom:64 }}>
              <div style={{ fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'3.5px', color:C.vivid, marginBottom:16 }}>What learners say</div>
              <h2 style={{ fontFamily:"var(--habla-heading-font)", fontSize:'clamp(36px,5vw,62px)', fontWeight:700, color:C.void, margin:0, letterSpacing:'-1.5px' }}>
                Real people.<br /><em className="lp-glow-text">Real progress.</em>
              </h2>
            </div>

            <div className="lp-testi-grid" style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:24 }}>
              {TESTIMONIALS.map((t) => (
                <div key={t.name} className="lp-glass lp-testi-card" style={{ padding:32, display:'flex', flexDirection:'column' }}>
                  <Stars />
                  <p style={{ fontSize:15, lineHeight:1.85, color:'color-mix(in srgb, var(--atlas-ink-soft) 72%, transparent)', margin:'18px 0 24px', fontStyle:'italic', flex:1 }}>
                    "{t.quote}"
                  </p>
                  <div style={{ borderTop:`1px solid color-mix(in srgb, var(--atlas-petrol) 10%, transparent)`, paddingTop:20, display:'flex', alignItems:'center', gap:14 }}>
                    <div style={{ width:44, height:44, borderRadius:'50%', flexShrink:0, background:`linear-gradient(135deg,${t.accentColor},${C.vivid})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, fontWeight:700, color:'#fff' }}>
                      {t.initials}
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:14, fontWeight:600, color:C.void }}>{t.name}</div>
                      <div style={{ fontSize:11, color:MUTED, marginTop:2 }}>{t.location} · {t.months} with Habla</div>
                    </div>
                    <div style={{ background:`color-mix(in srgb, var(--atlas-petrol-light) 9%, transparent)`, border:`1px solid color-mix(in srgb, var(--atlas-petrol-light) 15%, transparent)`, borderRadius:7, padding:'4px 10px', fontSize:10, color:C.rich, whiteSpace:'nowrap', flexShrink:0 }}>{t.level}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ════════ FINAL CTA ════════ */}
        <section style={{ position:'relative', zIndex:1, padding:'0 clamp(20px,4vw,48px) 120px' }}>
          <div style={{
            maxWidth:820, margin:'0 auto', textAlign:'center',
            padding:'80px clamp(28px,5vw,64px)',
            borderRadius:28,
            background:`linear-gradient(145deg,color-mix(in srgb, var(--atlas-glow) 22%, transparent) 0%,color-mix(in srgb, var(--atlas-mist) 14%, transparent) 100%)`,
            border:`1px solid color-mix(in srgb, var(--atlas-petrol) 12%, transparent)`,
            position:'relative', overflow:'hidden',
            boxShadow:`0 4px 60px color-mix(in srgb, var(--atlas-petrol) 8%, transparent)`,
          }}>
            <div style={{ position:'absolute', top:-100, left:'50%', transform:'translateX(-50%)', width:480, height:300, background:`radial-gradient(ellipse,color-mix(in srgb,${C.bright} 15.69%,transparent) 0%,transparent 70%)`, pointerEvents:'none' }} />
            <div style={{ position:'relative' }}>
              <h2 style={{ fontFamily:"var(--habla-heading-font)", fontSize:'clamp(38px,5.5vw,68px)', fontWeight:700, color:C.void, margin:'0 0 20px', letterSpacing:'-2px' }}>
                Your next conversation<br />starts <em className="lp-glow-text">now.</em>
              </h2>
              <p style={{ fontSize:17, lineHeight:1.75, color:MUTED, margin:'0 0 44px' }}>
                No scheduling. No awkward silences. No judgment.<br />
                Just you, the AI, and real Spanish.
              </p>
              <Link to="/login" className="lp-btn-primary" style={{ fontSize:17, padding:'17px 44px' }}>
                Begin speaking →
              </Link>
            </div>
          </div>
        </section>

        {/* ════════ FOOTER ════════ */}
        <footer style={{ position:'relative', zIndex:1, borderTop:`1px solid color-mix(in srgb, var(--atlas-petrol) 8%, transparent)` }}>
          <div className="lp-footer-inner" style={{ maxWidth:1100, margin:'0 auto', padding:'44px clamp(20px,4vw,48px)', display:'flex', justifyContent:'space-between', alignItems:'center', gap:24 }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ width:30, height:30, borderRadius:8, background:`linear-gradient(135deg,${C.rich},${C.vivid})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14 }}>💬</div>
              <span style={{ fontFamily:"var(--habla-heading-font)", fontSize:20, fontWeight:700, color:C.void }}>habla</span>
            </div>
            <div style={{ display:'flex', gap:28, flexWrap:'wrap' }}>
              {['Privacy','Terms','Contact','Blog'].map(l => (
                <a key={l} href="#" className="lp-nav-link" style={{ fontSize:13 }}>{l}</a>
              ))}
            </div>
            <div style={{ fontSize:12, color:'color-mix(in srgb, var(--atlas-ink-soft) 30%, transparent)' }}>© 2025 Habla. All rights reserved.</div>
          </div>
        </footer>

      </div>
    </>
  )
}
