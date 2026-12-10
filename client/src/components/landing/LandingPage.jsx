import { useEffect } from 'react'
import { formatEventDate } from '../../utils/eventForm.js'
import {
  buttonRadiusClass,
  googleFontHref,
  normalizeTheme,
  themeStyleObject,
} from '../../utils/theme.js'
import AboutSection from './AboutSection.jsx'
import ContactSection from './ContactSection.jsx'
import FaqsSection from './FaqsSection.jsx'
import ScheduleSection from './ScheduleSection.jsx'
import SpeakersSection from './SpeakersSection.jsx'
import SponsorsSection from './SponsorsSection.jsx'
import VenueSection from './VenueSection.jsx'

const SECTION_COMPONENTS = {
  about: AboutSection,
  schedule: ScheduleSection,
  speakers: SpeakersSection,
  sponsors: SponsorsSection,
  venue: VenueSection,
  faqs: FaqsSection,
  contact: ContactSection,
}

export default function LandingPage({
  event = {},
  pageContent = {},
  sections = [],
  theme = {},
  registration = null,
  preview = false,
}) {
  const themeValue = normalizeTheme(theme)
  const heading = pageContent.heroHeading || event.name || 'Event'
  const showEventName = Boolean(event.name && event.name !== heading)
  const highlights = (pageContent.highlights ?? []).filter((item) => item?.trim())
  const ctaText = pageContent.ctaText || 'Register Now'
  const venueLabel = event.mode === 'online' ? 'Online event' : (event.venue || 'Venue TBD')
  const visibleSections = [...(Array.isArray(sections) ? sections : [])]
    .filter((section) => section && section.visible !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  const radiusClass = buttonRadiusClass(themeValue.buttonStyle)
  const pageStyles = themeStyleObject(themeValue)

  useEffect(() => {
    const href = googleFontHref(themeValue.fontFamily)
    let link = document.getElementById('eventhive-theme-font')

    if (!link) {
      link = document.createElement('link')
      link.id = 'eventhive-theme-font'
      link.rel = 'stylesheet'
      document.head.appendChild(link)
    }

    if (link.getAttribute('href') !== href) link.setAttribute('href', href)
  }, [themeValue.fontFamily])

  return (
    <div
      className="min-h-screen bg-[var(--page-bg)] text-[var(--page-text)]"
      style={pageStyles}
    >
      <header className="relative isolate overflow-hidden bg-stone-950 text-white">
        {event.banner ? (
          <img
            src={event.banner}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(135deg, ${themeValue.primaryColor} 0%, #1e293b 55%, #0f172a 100%)`,
            }}
          />
        )}
        <div className="absolute inset-0 bg-stone-950/40" />

        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              {event.category && (
                <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 backdrop-blur-sm">
                  {event.category}
                </span>
              )}
              <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 backdrop-blur-sm">
                {formatEventDate(event.date)}
              </span>
              {event.startTime && (
                <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 backdrop-blur-sm">
                  {event.startTime}{event.endTime ? ` – ${event.endTime}` : ''}
                </span>
              )}
              <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 backdrop-blur-sm">
                {venueLabel}
              </span>
            </div>

            {event.logo && (
              <img
                src={event.logo}
                alt=""
                className="mt-6 h-14 w-14 rounded-xl border border-white/20 object-cover"
              />
            )}

            {showEventName && (
              <p className="mt-6 text-sm font-semibold uppercase tracking-[0.2em] text-white/75">
                {event.name}
              </p>
            )}

            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              {heading}
            </h1>

            {pageContent.heroSubheading && (
              <p className="mt-4 whitespace-pre-line text-base leading-7 text-white/80 sm:text-lg">
                {pageContent.heroSubheading}
              </p>
            )}

            {highlights.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {highlights.map((highlight, index) => (
                  <li
                    key={index}
                    className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-sm"
                  >
                    <span className="text-white/80">✓</span>
                    {highlight}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-8">
              <a
                href="#registration"
                onClick={preview ? (clickEvent) => clickEvent.preventDefault() : undefined}
                className={`inline-flex px-5 py-3 text-sm font-semibold shadow-lg transition duration-200 hover:-translate-y-0.5 hover:opacity-95 hover:shadow-xl ${radiusClass}`}
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--primary-contrast)',
                }}
              >
                {ctaText}
              </a>
            </div>
          </div>
        </div>
      </header>

      {visibleSections.map((section, index) => {
        const SectionComponent = SECTION_COMPONENTS[section.type]
        if (!SectionComponent) return null

        return (
          <SectionComponent
            key={section._id || section.tempId || `${section.type}-${index}`}
            section={section}
            muted={index % 2 === 1}
            preview={preview}
          />
        )
      })}

      <section id="registration" style={{ backgroundColor: 'var(--muted-bg)' }}>
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
          {registration ?? (
            <div
              className="rounded-2xl border border-dashed p-8 text-center shadow-sm"
              style={{
                borderColor: 'var(--border-color)',
                backgroundColor: 'var(--card-bg)',
              }}
            >
              <p className="text-sm font-semibold" style={{ color: 'var(--muted-text)' }}>
                Registration form appears here
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--soft-text)' }}>
                Attendee registration will be connected in Phase 5B.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
