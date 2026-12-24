
import { lazy, Suspense, useEffect, useState } from 'react'
import { motion, useReducedMotion, useScroll } from 'framer-motion'
import { Activity, ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, Brain, CalendarDays, Check, Clock3, HeartPulse, Menu, MessageCircle, MoveUpRight, Phone, ShieldCheck, Sparkles, Target, X } from 'lucide-react'
import { getClinicCopy, getUiText, languageLabels } from './translations.js'
import physiotherapistPortrait from './assets/optimized/siddhi.webp'
import ClinicMediaGallery from './components/ClinicMediaGallery.jsx'
import ClinicChatWidget from './components/ClinicChatWidget.jsx'
import './App.css'

const SpineScene = lazy(() => import('./components/SpineScene.jsx'))
const serviceIcons = [HeartPulse, Activity, Sparkles, Brain, BadgeCheck, Target, ShieldCheck]

function useLocalClinicStatus() {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    function updateStatus() {
      const parts = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      }).formatToParts(new Date())

      const values = Object.fromEntries(
        parts.map(({ type, value }) => [type, value])
      )

      const minutes = Number(values.hour) * 60 + Number(values.minute)
      setIsOpen(values.weekday !== 'Sun' && minutes >= 540 && minutes < 1260)
    }

    updateStatus()
    const timer = window.setInterval(updateStatus, 60_000)

    return () => window.clearInterval(timer)
  }, [])

  return isOpen
}

function isSunday(dateValue) {
  return dateValue && new Date(`${dateValue}T00:00:00`).getDay() === 0
}

function todayForInput() {
  const now = new Date()
  const offset = now.getTimezoneOffset()
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10)
}

const validName = (value) => /^[\p{L}\p{M}][\p{L}\p{M} '\-]*$/u.test(value)
const validIndianMobile = (value) => /^(?:\+91)?[6-9]\d{9}$/.test(value.replace(/[\s()-]/g, ''))

function App() {
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll()

  const [language, setLanguage] = useState(() => {
    try {
      const savedLanguage = localStorage.getItem('clinic-language')
      return ['en', 'hi', 'mr'].includes(savedLanguage) ? savedLanguage : 'en'
    } catch {
      return 'en'
    }
  })

  const clinic = getClinicCopy(language)
  const text = getUiText(language)
  const navItems = [
    [text.nav.about, '#about'],
    [text.nav.conditions, '#conditions'],
    [text.nav.services, '#services'],
    [text.nav.gallery, '#inside-clinic'],
    [text.nav.contact, '#contact']
  ]

  const isOpen = useLocalClinicStatus()

  const [menuOpen, setMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [activeCondition, setActiveCondition] = useState(0)
  const [canRender3d, setCanRender3d] = useState(false)
  const [formError, setFormError] = useState('')
  const [formSent, setFormSent] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    document.documentElement.lang = language
    document.title = text.pageTitle

    const description = document.querySelector('meta[name="description"]')
    if (description) description.content = text.metaDescription

    try {
      localStorage.setItem('clinic-language', language)
    } catch {}
  }, [language, text.metaDescription, text.pageTitle])

  useEffect(() => {
    function updateHeader() {
      setIsScrolled(window.scrollY > 12)
    }

    updateHeader()
    window.addEventListener('scroll', updateHeader, { passive: true })

    return () => window.removeEventListener('scroll', updateHeader)
  }, [])

  useEffect(() => {
    const memory = navigator.deviceMemory
    const cores = navigator.hardwareConcurrency
    const smallScreen = window.matchMedia('(max-width: 640px)').matches
    const lowPower = (memory && memory <= 4) || (cores && cores <= 4)

    if (reduceMotion || smallScreen || lowPower) return

    try {
      const canvas = document.createElement('canvas')
      setCanRender3d(Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl')))
    } catch {
      setCanRender3d(false)
    }
  }, [reduceMotion])

  // Save appointment in MongoDB and then open WhatsApp
  async function handleBooking(event) {
    event.preventDefault()

    const form = event.currentTarget
    const data = new FormData(form)

    const name = data.get('name')?.trim() || ''
    const phone = data.get('phone')?.trim() || ''
    const date = data.get('date')
    const time = data.get('time')
    const concern = data.get('concern')?.trim() || ''

    if (!validName(name)) {
      setFormError('Please enter a valid name using letters only.')
      return
    }
    if (!validIndianMobile(phone)) {
      setFormError('Please enter a valid 10-digit mobile number.')
      return
    }
    if (!date || date < todayForInput()) {
      setFormError('Please select today or a future date.')
      return
    }
    if (isSunday(date)) {
      setFormError('Appointments are not available on Sundays.')
      return
    }

    if (!time || time < '09:00' || time > '21:00') {
      setFormError('Appointments are only available between 9 AM and 9 PM.')
      return
    }
    if (!concern) {
      setFormError('Please describe your concern.')
      return
    }
    if (concern.length > 500) {
      setFormError('Concern must be 500 characters or fewer.')
      return
    }

    setFormError('')
    setFormSent(false)
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name,
          phone,
          date,
          time,
          concern
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to save appointment.')
      }

      const booking = text.bookingMessage

      const message = [
        `${booking.intro} ${clinic.name}.`,
        `${booking.name}: ${name}`,
        `${booking.phone}: ${phone}`,
        `${booking.date}: ${date}`,
        `${booking.time}: ${time}`,
        `${booking.concern}: ${concern}`
      ].join('\n')

      setFormSent(true)

      window.open(
        `${clinic.whatsappUrl}?text=${encodeURIComponent(message)}`,
        '_blank',
        'noopener,noreferrer'
      )

      form.reset()

    } catch (error) {
      setFormError(error.message || 'Something went wrong. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const sectionMotion = reduceMotion
    ? { initial: false, whileInView: { opacity: 1, y: 0 } }
    : {
        initial: { opacity: 0, y: 22 },
        whileInView: { opacity: 1, y: 0 }
      }

  return <>
    <motion.div
      className="scroll-progress"
      style={{ scaleY: reduceMotion ? 0 : scrollYProgress }}
      aria-hidden="true"
    />

    <header className={isScrolled ? 'site-header is-scrolled' : 'site-header'}>
      <div className="nav-shell">
        <a className="wordmark header-wordmark" href="#home" aria-label={`${clinic.name}, home`}>
          <img src="/spine-logo.png" alt="" />
        </a>

        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? text.nav.close : text.nav.open}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>

        <nav
          className={menuOpen ? 'primary-nav is-open' : 'primary-nav'}
          aria-label={text.nav.mainLabel}
        >
          {navItems.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setMenuOpen(false)}>
              {label}
            </a>
          ))}

          <div className="mobile-nav-actions">
            <a className="nav-appointment" href="#appointment" onClick={() => setMenuOpen(false)}>
              {text.nav.book} <ArrowUpRight size={15} aria-hidden="true" />
            </a>

            <label className="language-picker">
              <span className="sr-only">{text.language}</span>
              <select
                aria-label={text.language}
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              >
                {Object.entries(languageLabels).map(([code, label]) => (
                  <option value={code} key={code}>{label}</option>
                ))}
              </select>
            </label>
          </div>
        </nav>

        <div className="nav-actions">
          <a className="nav-appointment" href="#appointment">
            {text.nav.book} <ArrowUpRight size={15} aria-hidden="true" />
          </a>

          <label className="language-picker">
            <span className="sr-only">{text.language}</span>
            <select
              aria-label={text.language}
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
            >
              {Object.entries(languageLabels).map(([code, label]) => (
                <option value={code} key={code}>{label}</option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </header>

    <main>
      <section className="hero section-wrap" id="home">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-line" /> {text.hero.eyebrow}
          </p>

          <h1>{clinic.name}</h1>
          <p className="hero-motto">{clinic.motto}</p>
          <p className="hero-intro">{text.hero.intro}</p>

          <div className="hero-actions">
            <a className="button button-dark" href={clinic.whatsappUrl} target="_blank" rel="noreferrer">
              <MessageCircle size={17} aria-hidden="true" />
              {text.nav.book}
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>

            <a className="button button-light" href={clinic.phoneUrl}>
              <Phone size={17} aria-hidden="true" />
              {text.contact.call}
            </a>
          </div>

          <a className="hero-scroll" href="#about">
            <span>{text.hero.scroll}</span>
            <ArrowDown size={15} />
          </a>
        </div>

        <div className="hero-visual" aria-label={text.hero.visual} role="img">
          <div className="visual-caption">
            <span>{text.hero.visualCaption}</span>
            <span className="caption-dot" />
          </div>

          <div className="spine-orbit orbit-one" />
          <div className="spine-orbit orbit-two" />

          {canRender3d
            ? <Suspense fallback={<SpineFallback />}><SpineScene /></Suspense>
            : <SpineFallback />}

          <span className="visual-index">01 / 08</span>
        </div>
      </section>

      <section className="intro-band" aria-label={text.intro.aria}>
        <div className="intro-band-inner">
          <span className="intro-number">01</span>
          <p>{text.intro.first}<br /><em>{text.intro.second}</em></p>
          <span className="intro-rule" />
          <span className="intro-note">{text.intro.location}</span>
        </div>
      </section>

      <motion.section
        className="section-wrap about-section"
        id="about"
        {...sectionMotion}
        viewport={{ once: true, amount: 0.18 }}
      >
        <div className="section-kicker">
          <span>02</span><span>{text.about.kicker}</span>
        </div>

        <div className="about-grid">
          <h2>{text.about.first}<br /><em>{text.about.second}</em></h2>
          <div className="about-copy">
            <p>{clinic.about}</p>
            <a className="text-link" href="#appointment">
              {text.about.link} <ArrowRight size={16} />
            </a>
          </div>
        </div>

        <div className="about-statement">
          <span className="statement-mark">“</span>
          <p>{text.about.quoteFirst}<br /><em>{text.about.quoteSecond}</em></p>
        </div>
      </motion.section>

      <motion.section
        className="therapist-section"
        id="physiotherapist"
        {...sectionMotion}
        viewport={{ once: true, amount: 0.18 }}
      >
        <div className="section-wrap therapist-grid">
          <div className="therapist-portrait">
            <img
              className="therapist-photo"
              src={physiotherapistPortrait}
              alt={text.therapist.imageAlt}
              loading="lazy"
              decoding="async"
            />
          </div>

          <div className="therapist-copy">
            <p className="eyebrow">
              <span className="eyebrow-line" /> {text.therapist.eyebrow}
            </p>

            <h2>{text.therapist.titleFirst}<br /><em>{text.therapist.titleSecond}</em></h2>
            <h3>{clinic.physiotherapist.name}</h3>
            <p className="therapist-qualifications">{clinic.physiotherapist.qualifications}</p>
            <p className="therapist-introduction">{clinic.physiotherapist.introduction}</p>
          </div>
        </div>
      </motion.section>

      <motion.section
        className="conditions-section"
        id="conditions"
        {...sectionMotion}
        viewport={{ once: true, amount: 0.12 }}
      >
        <div className="section-wrap conditions-inner">
          <div className="section-kicker">
            <span>03</span><span>{text.conditions.kicker}</span>
          </div>

          <div className="section-heading-row">
            <h2>{text.conditions.titleFirst}<br /><em>{text.conditions.titleSecond}</em></h2>
            <p>{text.conditions.intro}</p>
          </div>

          <div className="condition-tabs" role="tablist" aria-label={text.conditions.tabs}>
            {clinic.conditions.map((condition, index) => (
              <button
                key={condition.title}
                id={`condition-tab-${index}`}
                className={activeCondition === index ? 'condition-tab active' : 'condition-tab'}
                role="tab"
                type="button"
                aria-selected={activeCondition === index}
                aria-controls={`condition-panel-${index}`}
                onClick={() => setActiveCondition(index)}
              >
                <span className="tab-index">0{index + 1}</span>
                {condition.title}
              </button>
            ))}
          </div>

          <div className="condition-mobile-list">
            {clinic.conditions.map((condition, index) => (
              <div className="mobile-condition" key={condition.title}>
                <button
                  className="mobile-condition-trigger"
                  type="button"
                  aria-expanded={activeCondition === index}
                  aria-controls={`mobile-condition-panel-${index}`}
                  onClick={() => setActiveCondition(activeCondition === index ? -1 : index)}
                >
                  <span>
                    <span className="tab-index">0{index + 1}</span>
                    {condition.title}
                  </span>
                  <span className="accordion-symbol">
                    {activeCondition === index ? '−' : '+'}
                  </span>
                </button>

                {activeCondition === index && (
                  <ul id={`mobile-condition-panel-${index}`} className="mobile-condition-panel">
                    {condition.items.map((item) => (
                      <li key={item}>
                        <span className="condition-bullet" />{item}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>

          {clinic.conditions.map((condition, index) => (
            <div
              key={condition.title}
              id={`condition-panel-${index}`}
              className={activeCondition === index ? 'condition-panel active' : 'condition-panel'}
              role="tabpanel"
              aria-labelledby={`condition-tab-${index}`}
              hidden={activeCondition !== index}
            >
              <h3>{condition.title} {text.conditions.panel}</h3>
              <ul>
                {condition.items.map((item) => (
                  <li key={item}>
                    <span className="condition-bullet" />{item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </motion.section>

      <motion.section
        className="section-wrap services-section"
        id="services"
        {...sectionMotion}
        viewport={{ once: true, amount: 0.1 }}
      >
        <div className="section-kicker">
          <span>04</span><span>{text.services.kicker}</span>
        </div>

        <div className="section-heading-row services-heading">
          <h2>{text.services.titleFirst}<br /><em>{text.services.titleSecond}</em></h2>
          <p>{text.services.intro}</p>
        </div>

        <div className="services-grid">
          {clinic.services.map((service, index) => {
            const Icon = serviceIcons[index % serviceIcons.length]
            const descriptionId = `service-description-${index}`
            const zoom = reduceMotion ? undefined : { zIndex: 10 }

            return (
              <motion.article
                className="service-item"
                key={service}
                tabIndex={0}
                aria-describedby={descriptionId}
                whileHover={zoom}
                whileFocus={zoom}
                transition={{ duration: 0.2 }}
              >
                <span className="service-icon">
                  <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                </span>
                <h3>{service}</h3>
                <div className="service-hover-info" aria-hidden="true">
                  <span>{service}</span>
                  <p id={descriptionId}>{clinic.serviceDescriptions[service]}</p>
                </div>
              </motion.article>
            )
          })}
        </div>
      </motion.section>

      <ClinicMediaGallery language={language} />

      <motion.section
        className="why-section"
        id="why-us"
        {...sectionMotion}
        viewport={{ once: true, amount: 0.14 }}
      >
        <div className="section-wrap why-inner">
          <div className="section-kicker">
            <span>05</span><span>{text.why.kicker}</span>
          </div>

          <div className="why-grid">
            <div className="why-heading">
              <h2>{text.why.first}<br />{text.why.second}</h2>
              <p>{text.why.intro}</p>
              <a className="button button-dark" href="#appointment">
                {text.why.link} <ArrowRight size={16} />
              </a>
            </div>

            <ul className="reasons-list">
              {clinic.reasons.map((reason, index) => (
                <li key={reason}>
                  <span>0{index + 1}</span>
                  <p>{reason}</p>
                  <Check size={17} aria-hidden="true" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </motion.section>

      {/* APPOINTMENT SECTION */}
      <motion.section
        className="section-wrap appointment-section"
        id="appointment"
        {...sectionMotion}
        viewport={{ once: true, amount: 0.1 }}
      >
        <div className="section-kicker">
          <span>06</span><span>{text.appointment.kicker}</span>
        </div>

        <div className="appointment-grid">
          <div className="appointment-copy">
            <h2>
              {text.appointment.titleFirst}<br />
              <em>{text.appointment.titleSecond}</em>
            </h2>

            <p>{text.appointment.intro}</p>

            <div className="appointment-note">
              <CalendarDays size={18} />
              <span>
                {text.appointment.hoursFirst}<br />
                {text.appointment.hoursSecond}
              </span>
            </div>
          </div>

          <form className="booking-form" onSubmit={handleBooking}>
            <div className="form-row">
              <label>
                {text.appointment.name}
                <input
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder={text.appointment.namePlaceholder}
                  required
                  pattern="[\\p{L}\\p{M}][\\p{L}\\p{M} '\\-]*"
                />
              </label>

              <label>
                {text.appointment.phone}
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder={text.appointment.phonePlaceholder}
                  required
                  pattern="(?:\\+91)?[6-9][0-9]{9}"
                />
              </label>
            </div>

            <div className="form-row">
              <label>
                {text.appointment.date}
                <input
                  name="date"
                  type="date"
                  min={todayForInput()}
                  onChange={() => {
                    setFormError('')
                    setFormSent(false)
                  }}
                  required
                />
              </label>

              <label>
                {text.appointment.time}
                <input
                  name="time"
                  type="time"
                  min="09:00"
                  max="21:00"
                  onChange={() => {
                    setFormError('')
                    setFormSent(false)
                  }}
                  required
                />
              </label>
            </div>

            <label>
              {text.appointment.concern}
              <textarea
                name="concern"
                rows="3"
                maxLength="500"
                placeholder={text.appointment.concernPlaceholder}
                required
              />
            </label>

            {formError && (
              <p className="form-message error" role="alert">
                {formError}
              </p>
            )}

            {formSent && (
              <p className="form-message success" role="status">
                {text.appointment.sent}
              </p>
            )}

            <button
              className="button button-dark form-submit"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving...' : text.appointment.submit}
              <ArrowUpRight size={16} />
            </button>

            <p className="form-footnote">{text.appointment.footnote}</p>
          </form>
        </div>
      </motion.section>

      <motion.section
        className="contact-section"
        id="contact"
        {...sectionMotion}
        viewport={{ once: true, amount: 0.12 }}
      >
        <div className="section-wrap contact-inner">
          <div className="section-kicker">
            <span>07</span><span>{text.contact.kicker}</span>
          </div>

          <div className="contact-grid">
            <div className="contact-heading">
              <h2>{text.contact.first}<br /><em>{text.contact.second}</em></h2>
              <p>{text.contact.intro}</p>
            </div>

            <div className="contact-details">
              <div className="contact-detail">
                <span className="detail-label">{text.contact.visit}</span>
                <address>{clinic.address}</address>
                <a className="text-link" href={clinic.directionsUrl} target="_blank" rel="noreferrer">
                  {text.contact.directions} <MoveUpRight size={15} />
                </a>
              </div>

              <div className="contact-detail">
                <span className="detail-label">{text.contact.call}</span>
                <a href={clinic.phoneUrl}>{clinic.phoneDisplay}</a>
              </div>

              <div className="contact-detail hours-detail">
                <span className="detail-label">{text.contact.hours}</span>
                <p>{clinic.hours}</p>
                <span className={isOpen ? 'status-badge is-open' : 'status-badge'}>
                  <span />
                  {isOpen ? text.contact.open : text.contact.closed}
                </span>
                <span className="ist-note">
                  <Clock3 size={13} /> {text.contact.ist}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      <section className="map-section" id="directions" aria-label={text.contact.mapLabel}>
        <div className="map-frame">
          <iframe
            title={text.contact.mapTitle}
            src={clinic.mapEmbedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
          <a className="map-directions" href={clinic.directionsUrl} target="_blank" rel="noreferrer">
            {text.contact.directions} <ArrowUpRight size={16} />
          </a>
        </div>
      </section>
    </main>

    <footer className="site-footer">
      <div className="footer-main section-wrap">
        <a className="wordmark footer-wordmark" href="#home">
          <span className="wordmark-mark" aria-hidden="true">S</span>
          <span>{clinic.name}</span>
        </a>

        <p>{clinic.motto}</p>

        <a href="#home" className="back-top" aria-label={text.footer.top}>
          <ArrowUpRight size={18} />
        </a>
      </div>

      <div className="footer-bottom section-wrap">
        <span>{text.footer.location}</span>
        <span>{text.footer.hours}</span>
        <span>© {new Date().getFullYear()} {text.footer.copyright}</span>
      </div>
    </footer>

    <ClinicChatWidget language={language} />
  </>
}

function SpineFallback() {
  return (
    <div className="spine-fallback" aria-hidden="true">
      <span className="spine-thread" />
      {Array.from({ length: 17 }, (_, index) => (
        <span
          className="spine-bead"
          key={index}
          style={{
            width: `${12 + (1 - Math.abs(index - 8) / 8) * 5}px`,
            height: `${12 + (1 - Math.abs(index - 8) / 8) * 5}px`,
            marginLeft: `${Math.sin(index * 0.55) * 23}px`
          }}
        />
      ))}
    </div>
  )
}

export default App
