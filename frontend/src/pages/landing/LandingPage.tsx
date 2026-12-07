import { ArrowRight, CirclePlay, MapPin, MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cities } from '@/pages/cities/cities'
import './LandingPage.css'

const postcards = [...cities].reverse()

const steps = [
  {
    title: 'Pick a scenario',
    description: 'Choose a real-life situation, like ordering at a café or finding your way around a city.',
  },
  {
    title: 'Start speaking',
    description: 'The AI voices the other person. You respond out loud in Spanish.',
  },
  {
    title: 'Review your feedback',
    description: 'See what went well and get useful corrections to try in your next conversation.',
  },
]

export function LandingPage() {
  return (
    <div className="landing-page">
      <header className="lp-header">
        <nav className="lp-container lp-header-inner" aria-label="Primary navigation">
          <Link className="lp-brand" to="/" aria-label="Habla home">
            <span className="lp-brand-icon"><MessageCircle aria-hidden="true" /></span>
            habla
          </Link>
          <div className="lp-nav-links">
            <a href="#how-it-works">How it works</a>
            <Link to="/login">Sign in</Link>
          </div>
        </nav>
      </header>

      <main>
        <section className="lp-hero" aria-labelledby="landing-heading">
          <div className="lp-container lp-hero-inner">
            <div className="lp-hero-copy">
              <h1 id="landing-heading">
                Practice Spanish without the <span className="lp-real">pressure.</span>
              </h1>
              <p>
                Explore everyday life across the Spanish-speaking world—from cafés and markets to city streets.
                Practice real conversations with an AI partner, make mistakes without judgment, and build
                confidence one conversation at a time.
              </p>
              <div className="lp-hero-actions">
                <Link className="lp-btn-primary" to="/login">
                  Start speaking
                  <ArrowRight aria-hidden="true" />
                </Link>
                <a className="lp-btn-secondary" href="#how-it-works">
                  <CirclePlay aria-hidden="true" />
                  See how it works
                </a>
              </div>
            </div>

            <figure className="lp-postcard-visual">
              <div className="lp-postcard-deck" aria-hidden="true">
                {postcards.map(({ slug, image }, index) => (
                  <div className="lp-postcard" key={slug}>
                    <img
                      src={`${import.meta.env.BASE_URL}images/${encodeURIComponent(image)}`}
                      alt=""
                      fetchPriority={index === postcards.length - 1 ? 'high' : 'auto'}
                    />
                  </div>
                ))}
              </div>
              <figcaption className="lp-postcard-caption">
                <span className="lp-postcard-caption-pin">
                  <MapPin aria-hidden="true" />
                </span>
                <span className="lp-postcard-caption-copy">
                  <span className="lp-postcard-caption-label">Practice Spanish in</span>
                  <span className="lp-postcard-caption-destinations">
                    Mexico City, Buenos Aires, Medellín and Barcelona
                  </span>
                </span>
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="lp-how-it-works" id="how-it-works" aria-labelledby="landing-steps-heading">
          <div className="lp-container">
            <h2 id="landing-steps-heading">How Habla works</h2>
            <ol className="lp-steps">
              {steps.map(({ title, description }) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <Link className="lp-brand" to="/" aria-label="Habla home">habla</Link>
          <Link to="/login">Sign in</Link>
        </div>
      </footer>
    </div>
  )
}
