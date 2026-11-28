import { Link } from 'react-router-dom'

// ── Colour palette ────────────────────────────────────────────────
const C = {
  void:   '#10002b',
  abyss:  '#240046',
  deep:   '#3c096c',
  core:   '#5a189a',
  rich:   '#7b2cbf',
  vivid:  '#9d4edd',
  bright: '#c77dff',
  glow:   '#e0aaff',
  // Light-mode surfaces
  bg:     '#faf7ff',
  bgCard: 'rgba(255,255,255,0.72)',
  bgCardSm: 'rgba(255,255,255,0.62)',
}

// ── Injected CSS ──────────────────────────────────────────────────
const STYLES = `
  @keyframes pulseGlow {
    0%,100% { transform:scale(1);   box-shadow:0 0 60px 20px rgba(157,78,221,.14); }
    50%      { transform:scale(1.04); box-shadow:0 0 110px 50px rgba(157,78,221,.26); }
  }
  @keyframes floatY {
    0%,100% { transform:translateY(0);    }
    50%      { transform:translateY(-14px); }
  }
  @keyframes waveBar {
    0%,100% { transform:scaleY(.22); }
    50%      { transform:scaleY(1);   }
  }
  @keyframes fadeUp {
    from { opacity:0; transform:translateY(36px); }
    to   { opacity:1; transform:translateY(0);    }
  }
  @keyframes recordPulse {
    0%,100% { opacity:1; }
    50%      { opacity:.4; }
  }

  .lp-fade-up  { animation:fadeUp  .9s cubic-bezier(.16,1,.3,1) both; }
  .lp-float    { animation:floatY  5s ease-in-out infinite;           }
  .lp-orb-glow { animation:pulseGlow 4s ease-in-out infinite;         }
  .lp-rec-dot  { animation:recordPulse 1.2s ease-in-out infinite;     }
  .lp-wave-bar { animation:waveBar 1.4s ease-in-out infinite; transform-origin:bottom; }

  /* Light glass cards */
  .lp-glass {
    background: rgba(255,255,255,0.72);
    backdrop-filter: blur(22px);
    -webkit-backdrop-filter: blur(22px);
    border: 1px solid rgba(123,44,191,.1);
    border-radius: 20px;
    box-shadow: 0 2px 24px rgba(90,24,154,.06);
  }
  .lp-glass-sm {
    background: rgba(255,255,255,0.62);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border: 1px solid rgba(123,44,191,.1);
    border-radius: 14px;
    box-shadow: 0 2px 16px rgba(90,24,154,.06);
  }

  /* Gradient headline text – richer purples on light bg */
  .lp-glow-text {
    background: linear-gradient(135deg,#5a189a 0%,#7b2cbf 45%,#9d4edd 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  /* Primary CTA – unchanged (vivid purple, stands out on light bg) */
  .lp-btn-primary {
    background: linear-gradient(135deg,#7b2cbf,#9d4edd);
    color: #fff;
    border: none;
    padding: 14px 32px;
    border-radius: 50px;
    font-family: 'DM Sans',sans-serif;
    font-weight: 600;
    font-size: 16px;
    cursor: pointer;
    transition: transform .18s, box-shadow .18s;
    box-shadow: 0 4px 32px rgba(157,78,221,.3);
    text-decoration: none;
    display: inline-block;
    line-height: 1;
  }
  .lp-btn-primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 44px rgba(157,78,221,.48);
  }

  /* Ghost button – purple border on light bg */
  .lp-btn-ghost {
    background: transparent;
    color: #7b2cbf;
    border: 1.5px solid rgba(123,44,191,.28);
    padding: 13px 28px;
    border-radius: 50px;
    font-family: 'DM Sans',sans-serif;
    font-weight: 500;
    font-size: 16px;
    cursor: pointer;
    transition: background .18s, border-color .18s;
    text-decoration: none;
    display: inline-block;
    line-height: 1;
  }
  .lp-btn-ghost:hover {
    background: rgba(123,44,191,.07);
    border-color: rgba(123,44,191,.5);
  }

  /* Nav links – dark on light bg */
  .lp-nav-link {
    color: rgba(58,15,100,.6);
    text-decoration: none;
    font-size: 15px;
    transition: color .18s;
  }
  .lp-nav-link:hover { color:#10002b; }

  /* Card hover lifts */
  .lp-feature-card { transition: transform .22s, box-shadow .22s; }
  .lp-feature-card:hover {
    transform: translateY(-5px);
    box-shadow: 0 8px 40px rgba(90,24,154,.1) !important;
  }
  .lp-testi-card { transition: transform .22s, box-shadow .22s; }
  .lp-testi-card:hover {
    transform: translateY(-5px);
    box-shadow: 0 8px 40px rgba(90,24,154,.1) !important;
  }

  /* Scrollbar */
  ::-webkit-scrollbar { width:5px; }
  ::-webkit-scrollbar-track { background:#faf7ff; }
  ::-webkit-scrollbar-thumb { background:#c77dff; border-radius:3px; }

  /* Responsive breakpoints */
  @media(max-width:900px) {
    .lp-hero-grid    { flex-direction:column !important; }
    .lp-mockup-wrap  { display:none !important; }
    .lp-feat-grid    { grid-template-columns:repeat(2,1fr) !important; }
    .lp-testi-grid   { grid-template-columns:1fr !important; }
    .lp-price-grid   { grid-template-columns:1fr !important; max-width:420px !important; }
    .lp-steps-grid   { grid-template-columns:1fr !important; }
    .lp-nav-links    { display:none !important; }
    .lp-footer-inner { flex-direction:column !important; align-items:flex-start !important; }
  }
  @media(max-width:520px) {
    .lp-feat-grid  { grid-template-columns:1fr !important; }
    .lp-hero-stats { gap:20px !important; }
  }
`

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
  { icon:'⚡', title:'XP & Levels',            desc:'Earn experience points, level up, and track your journey from absolute beginner to fluent.' },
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
  { n:'03', title:'See your scores',  desc:'Detailed feedback breaks down grammar, fluency, and vocabulary. Earn XP and watch your level rise.' },
]

// Muted text colour for body copy
const MUTED = 'rgba(58,15,100,.58)'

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
      <style>{STYLES}</style>

      <div style={{ fontFamily:"'DM Sans',sans-serif", background:C.bg, color:C.void, minHeight:'100vh', overflowX:'hidden' }}>

        {/* ── Background: soft lavender blobs + noise texture ── */}
        <div aria-hidden style={{ position:'fixed', inset:0, pointerEvents:'none', zIndex:0, overflow:'hidden' }}>
          <div style={{ position:'absolute', top:-240, left:-240, width:750, height:750, borderRadius:'50%',
            background:`radial-gradient(circle,${C.glow}55 0%,transparent 68%)` }} />
          <div style={{ position:'absolute', top:'38%', right:-320, width:820, height:820, borderRadius:'50%',
            background:`radial-gradient(circle,${C.bright}30 0%,transparent 68%)` }} />
          <div style={{ position:'absolute', bottom:-180, left:'28%', width:640, height:640, borderRadius:'50%',
            background:`radial-gradient(circle,${C.glow}44 0%,transparent 68%)` }} />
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
          background:'rgba(250,247,255,.82)',
          borderBottom:`1px solid rgba(123,44,191,.08)`,
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:36, height:36, borderRadius:10, background:`linear-gradient(135deg,${C.rich},${C.vivid})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>💬</div>
            <span style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:24, fontWeight:700, letterSpacing:'-0.5px', color:C.void }}>habla</span>
          </div>

          <div className="lp-nav-links" style={{ display:'flex', gap:32, alignItems:'center' }}>
            <a href="#how-it-works" className="lp-nav-link">How it works</a>
            <a href="#features"     className="lp-nav-link">Features</a>
            <a href="#testimonials" className="lp-nav-link">Reviews</a>
            <a href="#pricing"      className="lp-nav-link">Pricing</a>
          </div>

          <div style={{ display:'flex', gap:14, alignItems:'center' }}>
            <Link to="/login" className="lp-nav-link">Sign in</Link>
            <Link to="/login" className="lp-btn-primary" style={{ padding:'10px 22px', fontSize:14 }}>Start free</Link>
          </div>
        </nav>

        {/* ════════ HERO ════════ */}
        <section style={{ position:'relative', zIndex:1, maxWidth:1180, margin:'0 auto', padding:'clamp(64px,10vw,110px) clamp(20px,4vw,48px) 80px' }}>
          <div className="lp-hero-grid" style={{ display:'flex', gap:60, alignItems:'center' }}>

            {/* Left copy */}
            <div style={{ flex:1, minWidth:0 }}>
              <div className="lp-fade-up" style={{
                animationDelay:'.08s',
                display:'inline-flex', alignItems:'center', gap:8,
                background:`rgba(157,78,221,.1)`,
                border:`1px solid rgba(157,78,221,.22)`,
                borderRadius:50, padding:'6px 16px',
                marginBottom:32, fontSize:13, fontWeight:500, color:C.rich,
              }}>
                <span style={{ width:7, height:7, borderRadius:'50%', background:C.vivid, boxShadow:`0 0 8px ${C.vivid}55`, display:'inline-block', flexShrink:0 }} />
                Powered by real-time AI voice
              </div>

              <h1 className="lp-fade-up" style={{
                animationDelay:'.18s',
                fontFamily:"'Cormorant Garamond',serif",
                fontSize:'clamp(54px,7.5vw,92px)',
                fontWeight:700, lineHeight:1.04,
                margin:'0 0 4px', letterSpacing:'-2.5px', color:C.void,
              }}>
                Speak Spanish.
              </h1>
              <h1 className="lp-fade-up lp-glow-text" style={{
                animationDelay:'.28s',
                fontFamily:"'Cormorant Garamond',serif",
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
                <Link to="/login" className="lp-btn-primary">Start speaking free →</Link>
                <a href="#how-it-works" className="lp-btn-ghost">See how it works</a>
              </div>

              <div className="lp-fade-up lp-hero-stats" style={{
                animationDelay:'.66s',
                marginTop:52, display:'flex', gap:40, flexWrap:'wrap',
              }}>
                {([['2,400+','active learners'],['50+','real scenarios'],['98%','satisfaction']] as [string,string][]).map(([n, l]) => (
                  <div key={l}>
                    <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:34, fontWeight:700, color:C.rich, lineHeight:1 }}>{n}</div>
                    <div style={{ fontSize:12, color:MUTED, marginTop:5, textTransform:'uppercase', letterSpacing:'1px' }}>{l}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right mockup */}
            <div className="lp-mockup-wrap lp-float" style={{ flex:'0 0 420px', position:'relative', paddingBottom:40 }}>
              <div className="lp-orb-glow" style={{ position:'absolute', inset:-50, borderRadius:'50%', background:`radial-gradient(circle,${C.bright}28 0%,transparent 70%)`, zIndex:-1 }} />

              {/* Main card */}
              <div className="lp-glass" style={{ padding:28, maxWidth:420, position:'relative', overflow:'hidden' }}>

                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:22 }}>
                  <div>
                    <div style={{ fontSize:11, color:MUTED, textTransform:'uppercase', letterSpacing:'1.5px', marginBottom:5 }}>Active session</div>
                    <div style={{ fontSize:15, fontWeight:600, color:C.void }}>Ordering at a Restaurant</div>
                  </div>
                  <div style={{ background:`rgba(157,78,221,.1)`, border:`1px solid rgba(157,78,221,.2)`, borderRadius:8, padding:'4px 10px', fontSize:12, color:C.rich, whiteSpace:'nowrap', marginLeft:12 }}>4:23</div>
                </div>

                {/* Chat */}
                <div style={{ display:'flex', flexDirection:'column', gap:12, marginBottom:20 }}>

                  <div style={{ display:'flex', gap:10, alignItems:'flex-end' }}>
                    <div style={{ width:30, height:30, borderRadius:'50%', flexShrink:0, background:`linear-gradient(135deg,${C.rich},${C.vivid})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14 }}>🤖</div>
                    <div style={{ background:`rgba(157,78,221,.09)`, border:`1px solid rgba(157,78,221,.12)`, borderRadius:'4px 16px 16px 16px', padding:'10px 14px', fontSize:14, color:C.void, lineHeight:1.5, maxWidth:'78%' }}>
                      ¡Buenos días! ¿Qué le apetece tomar hoy?
                    </div>
                  </div>

                  <div style={{ display:'flex', gap:10, alignItems:'flex-end', justifyContent:'flex-end' }}>
                    <div style={{ background:`rgba(123,44,191,.1)`, border:`1px solid rgba(123,44,191,.14)`, borderRadius:'16px 4px 16px 16px', padding:'10px 14px', fontSize:14, color:C.void, lineHeight:1.5, maxWidth:'78%' }}>
                      Um… quiero un café, por favor.
                    </div>
                    <div style={{ width:30, height:30, borderRadius:'50%', flexShrink:0, background:`rgba(224,170,255,.4)`, border:`1px solid rgba(123,44,191,.15)`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:13 }}>👤</div>
                  </div>

                  <div style={{ display:'flex', gap:10, alignItems:'flex-end' }}>
                    <div style={{ width:30, height:30, borderRadius:'50%', flexShrink:0, background:`linear-gradient(135deg,${C.rich},${C.vivid})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14 }}>🤖</div>
                    <div style={{ background:`rgba(157,78,221,.09)`, border:`1px solid rgba(157,78,221,.12)`, borderRadius:'4px 16px 16px 16px', padding:'10px 14px', fontSize:14, color:C.void, lineHeight:1.5, maxWidth:'78%' }}>
                      ¡Claro! ¿Solo o con leche?
                    </div>
                  </div>
                </div>

                {/* Waveform */}
                <div style={{ background:`rgba(123,44,191,.06)`, borderRadius:12, padding:'10px 16px', display:'flex', alignItems:'center', gap:12 }}>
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
                    <div style={{ flex:1, height:4, background:'rgba(123,44,191,.1)', borderRadius:2, overflow:'hidden' }}>
                      <div style={{ height:'100%', width:`${val}%`, background:`linear-gradient(to right,${C.rich},${C.vivid})`, borderRadius:2 }} />
                    </div>
                    <div style={{ fontSize:11, color:C.rich, width:24, textAlign:'right' }}>{val}</div>
                  </div>
                ))}
              </div>

              {/* XP badge */}
              <div className="lp-glass-sm" style={{ position:'absolute', top:-14, left:-24, padding:'9px 14px' }}>
                <div style={{ fontSize:12, color:C.rich, fontWeight:600 }}>⚡ +85 XP earned</div>
              </div>
            </div>
          </div>
        </section>

        {/* ════════ HOW IT WORKS ════════ */}
        <section id="how-it-works" style={{ position:'relative', zIndex:1, padding:'100px clamp(20px,4vw,48px)' }}>
          <div style={{ maxWidth:1100, margin:'0 auto' }}>
            <div style={{ textAlign:'center', marginBottom:64 }}>
              <div style={{ fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'3.5px', color:C.vivid, marginBottom:16 }}>How Habla works</div>
              <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'clamp(36px,5vw,62px)', fontWeight:700, color:C.void, margin:0, letterSpacing:'-1.5px' }}>
                Three steps to <em className="lp-glow-text">fluency</em>
              </h2>
            </div>

            <div className="lp-steps-grid" style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:28 }}>
              {STEPS.map((step) => (
                <div key={step.n} className="lp-glass" style={{ padding:36 }}>
                  <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:76, fontWeight:700, color:`rgba(157,78,221,.12)`, lineHeight:1, marginBottom:4, userSelect:'none' }}>{step.n}</div>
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
              <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'clamp(36px,5vw,62px)', fontWeight:700, color:C.void, margin:0, letterSpacing:'-1.5px' }}>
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
              <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'clamp(36px,5vw,62px)', fontWeight:700, color:C.void, margin:0, letterSpacing:'-1.5px' }}>
                Real people.<br /><em className="lp-glow-text">Real progress.</em>
              </h2>
            </div>

            <div className="lp-testi-grid" style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:24 }}>
              {TESTIMONIALS.map((t) => (
                <div key={t.name} className="lp-glass lp-testi-card" style={{ padding:32, display:'flex', flexDirection:'column' }}>
                  <Stars />
                  <p style={{ fontSize:15, lineHeight:1.85, color:'rgba(58,15,100,.72)', margin:'18px 0 24px', fontStyle:'italic', flex:1 }}>
                    "{t.quote}"
                  </p>
                  <div style={{ borderTop:`1px solid rgba(123,44,191,.1)`, paddingTop:20, display:'flex', alignItems:'center', gap:14 }}>
                    <div style={{ width:44, height:44, borderRadius:'50%', flexShrink:0, background:`linear-gradient(135deg,${t.accentColor},${C.vivid})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, fontWeight:700, color:'#fff' }}>
                      {t.initials}
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:14, fontWeight:600, color:C.void }}>{t.name}</div>
                      <div style={{ fontSize:11, color:MUTED, marginTop:2 }}>{t.location} · {t.months} with Habla</div>
                    </div>
                    <div style={{ background:`rgba(157,78,221,.09)`, border:`1px solid rgba(157,78,221,.15)`, borderRadius:7, padding:'4px 10px', fontSize:10, color:C.rich, whiteSpace:'nowrap', flexShrink:0 }}>{t.level}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ════════ PRICING ════════ */}
        <section id="pricing" style={{ position:'relative', zIndex:1, padding:'80px clamp(20px,4vw,48px) 120px' }}>
          <div style={{ maxWidth:820, margin:'0 auto' }}>
            <div style={{ textAlign:'center', marginBottom:64 }}>
              <div style={{ fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'3.5px', color:C.vivid, marginBottom:16 }}>Simple pricing</div>
              <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'clamp(36px,5vw,58px)', fontWeight:700, color:C.void, margin:0, letterSpacing:'-1.5px' }}>
                Start free. <em className="lp-glow-text">Go further.</em>
              </h2>
            </div>

            <div className="lp-price-grid" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:24, margin:'0 auto' }}>

              {/* Free */}
              <div className="lp-glass" style={{ padding:36 }}>
                <div style={{ fontSize:13, fontWeight:600, color:MUTED, textTransform:'uppercase', letterSpacing:'1.5px', marginBottom:14 }}>Free</div>
                <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:56, fontWeight:700, color:C.void, lineHeight:1, marginBottom:6 }}>$0</div>
                <div style={{ fontSize:13, color:MUTED, marginBottom:36 }}>No credit card needed</div>
                <ul style={{ listStyle:'none', padding:0, margin:'0 0 36px', display:'flex', flexDirection:'column', gap:13 }}>
                  {['10 conversation sessions','All beginner scenarios','Basic feedback scores','XP & level tracking'].map(item => (
                    <li key={item} style={{ display:'flex', gap:10, fontSize:14, color:'rgba(58,15,100,.68)', alignItems:'flex-start' }}>
                      <span style={{ color:C.vivid, flexShrink:0, lineHeight:'22px' }}>✓</span> {item}
                    </li>
                  ))}
                </ul>
                <Link to="/login" className="lp-btn-ghost" style={{ width:'100%', textAlign:'center', display:'block', boxSizing:'border-box' }}>
                  Get started
                </Link>
              </div>

              {/* Pro */}
              <div style={{
                position:'relative', padding:36, borderRadius:20, overflow:'hidden',
                background:`linear-gradient(145deg,${C.deep} 0%,${C.core} 100%)`,
                border:`1px solid rgba(199,125,255,.2)`,
                boxShadow:`0 8px 60px rgba(90,24,154,.2)`,
              }}>
                <div style={{ position:'absolute', top:-60, right:-60, width:200, height:200, borderRadius:'50%', background:`radial-gradient(circle,${C.rich}55,transparent)`, pointerEvents:'none' }} />
                <div style={{ position:'absolute', top:18, right:18, background:`linear-gradient(135deg,${C.rich},${C.vivid})`, borderRadius:50, padding:'4px 12px', fontSize:11, fontWeight:600, color:'#fff' }}>POPULAR</div>

                <div style={{ position:'relative' }}>
                  <div style={{ fontSize:13, fontWeight:600, color:C.bright, textTransform:'uppercase', letterSpacing:'1.5px', marginBottom:14 }}>Pro</div>
                  <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:56, fontWeight:700, color:'#fff', lineHeight:1, marginBottom:6 }}>
                    $12<span style={{ fontSize:22, fontWeight:400, opacity:.7 }}>/mo</span>
                  </div>
                  <div style={{ fontSize:13, color:'rgba(224,170,255,.5)', marginBottom:36 }}>Cancel anytime</div>
                  <ul style={{ listStyle:'none', padding:0, margin:'0 0 36px', display:'flex', flexDirection:'column', gap:13 }}>
                    {['Unlimited conversations','All 50+ scenarios','Detailed AI feedback','XP & level tracking','Vocabulary builder','Priority AI response'].map(item => (
                      <li key={item} style={{ display:'flex', gap:10, fontSize:14, color:'rgba(224,170,255,.85)', alignItems:'flex-start' }}>
                        <span style={{ color:C.bright, flexShrink:0, lineHeight:'22px' }}>✓</span> {item}
                      </li>
                    ))}
                  </ul>
                  <Link to="/login" className="lp-btn-primary" style={{ width:'100%', textAlign:'center', display:'block', boxSizing:'border-box' }}>
                    Start 7-day free trial
                  </Link>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ════════ FINAL CTA ════════ */}
        <section style={{ position:'relative', zIndex:1, padding:'0 clamp(20px,4vw,48px) 120px' }}>
          <div style={{
            maxWidth:820, margin:'0 auto', textAlign:'center',
            padding:'80px clamp(28px,5vw,64px)',
            borderRadius:28,
            background:`linear-gradient(145deg,rgba(224,170,255,.22) 0%,rgba(199,125,255,.14) 100%)`,
            border:`1px solid rgba(123,44,191,.12)`,
            position:'relative', overflow:'hidden',
            boxShadow:`0 4px 60px rgba(123,44,191,.08)`,
          }}>
            <div style={{ position:'absolute', top:-100, left:'50%', transform:'translateX(-50%)', width:480, height:300, background:`radial-gradient(ellipse,${C.bright}28 0%,transparent 70%)`, pointerEvents:'none' }} />
            <div style={{ position:'relative' }}>
              <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'clamp(38px,5.5vw,68px)', fontWeight:700, color:C.void, margin:'0 0 20px', letterSpacing:'-2px' }}>
                Your next conversation<br />starts <em className="lp-glow-text">now.</em>
              </h2>
              <p style={{ fontSize:17, lineHeight:1.75, color:MUTED, margin:'0 0 44px' }}>
                No scheduling. No awkward silences. No judgment.<br />
                Just you, the AI, and real Spanish.
              </p>
              <Link to="/login" className="lp-btn-primary" style={{ fontSize:17, padding:'17px 44px' }}>
                Begin speaking for free →
              </Link>
            </div>
          </div>
        </section>

        {/* ════════ FOOTER ════════ */}
        <footer style={{ position:'relative', zIndex:1, borderTop:`1px solid rgba(123,44,191,.08)` }}>
          <div className="lp-footer-inner" style={{ maxWidth:1100, margin:'0 auto', padding:'44px clamp(20px,4vw,48px)', display:'flex', justifyContent:'space-between', alignItems:'center', gap:24 }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ width:30, height:30, borderRadius:8, background:`linear-gradient(135deg,${C.rich},${C.vivid})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14 }}>💬</div>
              <span style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:20, fontWeight:700, color:C.void }}>habla</span>
            </div>
            <div style={{ display:'flex', gap:28, flexWrap:'wrap' }}>
              {['Privacy','Terms','Contact','Blog'].map(l => (
                <a key={l} href="#" className="lp-nav-link" style={{ fontSize:13 }}>{l}</a>
              ))}
            </div>
            <div style={{ fontSize:12, color:'rgba(58,15,100,.3)' }}>© 2025 Habla. All rights reserved.</div>
          </div>
        </footer>

      </div>
    </>
  )
}
