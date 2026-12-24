import clinicExterior from './assets/optimized/WhatsApp Image 2026-12-20 at 11.14.38 PM.webp'
import treatmentRoom from './assets/optimized/WhatsApp Image 2026-12-20 at 11.14.31 PM.webp'
import exerciseEquipment from './assets/optimized/WhatsApp Image 2026-12-20 at 11.14.32 PM.webp'
import cuppingTherapy from './assets/optimized/WhatsApp Image 2026-12-20 at 11.14.33 PM.webp'
import clinicVideo from './assets/WhatsApp Video 2026-12-20 at 11.14.37 PM.mp4'

export const clinicMedia = {
  photos: [
    { src: clinicExterior, alt: 'Exterior entrance and signage for Sanjivani Physiotherapy Rehabilitation Center', title: 'The clinic entrance', description: 'The Sanjivani Physiotherapy Rehabilitation Center entrance on the street.' },
    { src: treatmentRoom, alt: 'Therapy bed beside electrotherapy equipment in a treatment room', title: 'Treatment room', description: 'A therapy bed and electrotherapy equipment are set up in the treatment room.' },
    { src: exerciseEquipment, alt: 'Exercise therapy equipment including a stability ball, resistance bands and foam roller', title: 'Exercise equipment', description: 'A stability ball, resistance bands, a foam roller and wall-mounted exercise equipment.' },
    { src: cuppingTherapy, alt: 'Cupping cups placed on a patient while a handheld percussion device is used nearby', title: 'Cupping and percussion device', description: 'Cupping cups are applied while a handheld percussion device is used on the nearby area.' },
  ],
  video: clinicVideo,
  videoPoster: treatmentRoom,
}
