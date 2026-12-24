import { useEffect, useRef } from 'react'
import { clinicMedia } from '../media.js'
import { getUiText } from '../translations.js'

export default function ClinicMediaGallery({ language = 'en' }) {
  const videoRef = useRef(null)
  const text = getUiText(language).gallery

  useEffect(() => {
    const video = videoRef.current
    if (!video) return undefined

    const observer = new IntersectionObserver(([entry]) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      if (entry.isIntersecting) {
        video.muted = true
        video.play().catch(() => {})
      } else {
        video.pause()
      }
    }, { threshold: 0.35 })

    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  return (
    <section className="clinic-gallery" id="inside-clinic" aria-labelledby="gallery-title">
      <div className="section-wrap">
        <div className="section-kicker"><span>{text.inside}</span><span>{text.kicker}</span></div>
        <div className="gallery-heading">
          <h2 id="gallery-title">{text.titleFirst}<br /><em>{text.titleSecond}</em></h2>
          <p>{text.intro}</p>
        </div>
        <div className="media-grid">
          {clinicMedia.photos.map((photo, index) => (
            <figure className="media-tile" key={photo.title} tabIndex={0} role="group">
              <div className="media-frame">
                <img src={photo.src} alt={text.photos[index].alt} loading="lazy" decoding="async" />
              </div>
              <figcaption>
                <span>{text.photos[index].title}</span>
                <p>{text.photos[index].description}</p>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="media-video-row">
          <figure className="media-tile media-video">
            <div className="media-frame">
              <video ref={videoRef} controls muted playsInline preload="metadata" poster={clinicMedia.videoPoster} aria-label={text.videoLabel}>
                <source src={clinicMedia.video} type="video/mp4" />
                {text.videoUnsupported}
              </video>
            </div>
            <figcaption>
              <span>{text.videoTitle}</span>
              <p>{text.videoDescription}</p>
            </figcaption>
          </figure>
          <p className="video-context">{text.videoContext}</p>
        </div>
      </div>
    </section>
  )
}