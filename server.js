
import 'dotenv/config'
import express from 'express'
import OpenAI from 'openai'
import mongoose from 'mongoose'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getClinicCopy } from './src/translations.js'
import { localClinicReply } from './src/chatAssistant.js'

const app = express()
const port = Number(process.env.PORT || 3001)
const apiKey = process.env.OPENAI_API_KEY?.trim()
const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini'
const openai = apiKey ? new OpenAI({ apiKey }) : null
const requestWindows = new Map()
const currentDirectory = path.dirname(fileURLToPath(import.meta.url))

const mongoURI = process.env.MONGODB_URI ||
  'mongodb://127.0.0.1:27017/sanjivani'

app.disable('x-powered-by')
app.use(express.json({ limit: '16kb' }))

// ==========================================
// MONGODB APPOINTMENT MODEL
// ==========================================

const appointmentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  phone: {
    type: String,
    required: true,
    trim: true,
    maxlength: 20
  },
  date: {
    type: String,
    required: true
  },
  time: {
    type: String,
    required: true
  },
  concern: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  status: {
    type: String,
    default: 'Pending'
  }
}, {
  timestamps: true
})

const Appointment = mongoose.model('Appointment', appointmentSchema)

const namePattern = /^[\p{L}\p{M}][\p{L}\p{M} '\-]*$/u
const indianMobilePattern = /^(?:\+91)?[6-9]\d{9}$/

function normalizePhone(phone) {
  return phone.trim().replace(/[\s()-]/g, '').replace(/^91(?=[6-9]\d{9}$)/, '+91')
}

function todayISO() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date())
}

function validAppointmentDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const parsed = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return false
  return date >= todayISO() && parsed.getUTCDay() !== 0
}

function validAppointmentTime(time) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time) && time >= '09:00' && time <= '21:00'
}

function sanitizePatientText(value) {
  return typeof value === 'string' ? value.replace(/[<>]/g, '').trim() : ''
}

// ==========================================
// APPOINTMENT BOOKING API
// ==========================================

app.post('/api/appointments', async (request, response) => {
  try {
    const body = request.body || {}
    const name = sanitizePatientText(body.name)
    const phone = typeof body.phone === 'string' ? normalizePhone(body.phone) : ''
    const date = typeof body.date === 'string' ? body.date.trim() : ''
    const time = typeof body.time === 'string' ? body.time.trim() : ''
    const concern = sanitizePatientText(body.concern)

    if (!name || !phone || !date || !time || !concern) {
      return response.status(400).json({ error: 'Please fill in all appointment details.' })
    }
    if (name.length > 100 || !namePattern.test(name)) {
      return response.status(400).json({ error: 'Please enter a valid name using letters only.' })
    }
    if (!indianMobilePattern.test(phone) || phone.length > 20) {
      return response.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' })
    }
    if (!validAppointmentDate(date)) {
      const parsed = new Date(`${date}T00:00:00Z`)
      if (!Number.isNaN(parsed.getTime()) && parsed.getUTCDay() === 0) {
        return response.status(400).json({ error: 'Appointments are not available on Sundays.' })
      }
      return response.status(400).json({ error: 'Please select today or a future date.' })
    }
    if (!validAppointmentTime(time)) {
      return response.status(400).json({ error: 'Appointments are only available between 9 AM and 9 PM.' })
    }
    if (concern.length > 500) {
      return response.status(400).json({ error: 'Concern must be 500 characters or fewer.' })
    }

    const appointment = await Appointment.create({
      name,
      phone,
      date,
      time,
      concern
    })
    return response.status(201).json({ success: true, message: 'Appointment saved successfully!', appointmentId: appointment._id })
  } catch (error) {
    console.error('Appointment save failed:', error.message)
    return response.status(500).json({ error: 'Unable to save appointment. Please try again.' })
  }
})

// ==========================================
// CHAT RATE LIMITING
// ==========================================

function isWithinRateLimit(request) {
  const now = Date.now()
  const clientKey = request.ip || request.socket.remoteAddress || 'unknown'
  const window = requestWindows.get(clientKey)

  if (!window || now - window.startedAt > 60_000) {
    requestWindows.set(clientKey, {
      startedAt: now,
      count: 1
    })
    return true
  }

  window.count += 1
  return window.count <= 20
}

// ==========================================
// AI CHATBOT INSTRUCTIONS
// ==========================================

function clinicInstructions(language) {
  const clinic = getClinicCopy(language)

  const languageName = {
    en: 'English',
    hi: 'Hindi',
    mr: 'Marathi'
  }[language] || 'English'

  const conditions = clinic.conditions
    .map((group) => `${group.title}: ${group.items.join('; ')}`)
    .join('\n')

  return `You are the informational assistant for ${clinic.name}. Reply in ${languageName}, unless the user explicitly asks for another language. Answer clearly and briefly. Use these clinic facts only; never invent clinicians, credentials, prices, appointment availability, outcomes, or services.

Physiotherapist: ${clinic.physiotherapist.name}
Listed qualifications: ${clinic.physiotherapist.qualifications}
Profile: ${clinic.physiotherapist.introduction}
Address: ${clinic.address}
Phone: ${clinic.phoneDisplay}
Hours: ${clinic.hours}
Services: ${clinic.services.join('; ')}
Conditions listed by the clinic:
${conditions}

For general physiotherapy questions, provide cautious educational information only. Do not diagnose, prescribe exercises or treatment, interpret tests, recommend medication, or promise results. Explain that individual care requires assessment by a qualified clinician. If a user mentions possible emergency symptoms such as chest pain, trouble breathing, sudden weakness, face drooping, severe injury, or loss of bladder/bowel control, tell them to seek emergency care immediately. Never request names, phone numbers, records, or other identifying health details. Do not claim to make appointments; direct users to the clinic phone or WhatsApp when needed.`
}

// ==========================================
// CHATBOT STATUS API
// ==========================================

app.get('/api/chat/status', (_request, response) => {
  response.json({
    mode: openai ? 'ai' : 'local'
  })
})

// ==========================================
// AI CHATBOT API
// ==========================================

app.post('/api/chat', async (request, response) => {
  if (!isWithinRateLimit(request)) {
    return response.status(429).json({
      error: 'Please wait a moment before sending another message.'
    })
  }

  const rawMessages = Array.isArray(request.body?.messages)
    ? request.body.messages
    : []

  const language = ['en', 'hi', 'mr'].includes(request.body?.language)
    ? request.body.language
    : 'en'

  const messages = rawMessages
    .slice(-8)
    .filter((message) =>
      ['user', 'assistant'].includes(message?.role) &&
      typeof message.content === 'string' &&
      message.content.trim().length > 0 &&
      message.content.length <= 700
    )
    .map(({ role, content }) => ({
      role,
      content: content.trim()
    }))

  if (!messages.length || messages.at(-1).role !== 'user') {
    return response.status(400).json({
      error: 'Please send a question to continue.'
    })
  }

  if (!openai) {
    return response.json({
      mode: 'local',
      reply: localClinicReply(messages.at(-1).content, language)
    })
  }

  try {
    const result = await openai.responses.create({
      model,
      instructions: clinicInstructions(language),
      input: messages,
      max_output_tokens: 300,
      store: false
    })

    return response.json({
      mode: 'ai',
      reply: result.output_text ||
        localClinicReply(messages.at(-1).content, language)
    })

  } catch (error) {
    console.error(
      'Chat provider request failed:',
      error.status || error.name || 'unknown error'
    )

    return response.status(502).json({
      error: 'The AI assistant is temporarily unavailable.'
    })
  }
})

// ==========================================
// PRODUCTION FRONTEND
// ==========================================

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(currentDirectory, 'dist')))

  app.use((request, response, next) => {
    if (request.path.startsWith('/api/')) {
      return next()
    }

    return response.sendFile(
      path.join(currentDirectory, 'dist', 'index.html')
    )
  })
}

// ==========================================
// START SERVER AFTER MONGODB CONNECTION
// ==========================================

const host = process.env.NODE_ENV === 'production'
  ? '0.0.0.0'
  : '127.0.0.1'

async function startServer() {
  try {
    await mongoose.connect(mongoURI)

    console.log('MongoDB connected successfully')
    console.log('Database: sanjivani')

    app.listen(port, host, () => {
      console.log(
        `Chat API listening on port ${port} (${openai ? 'AI enabled' : 'clinic Q&A mode'})`
      )
    })

  } catch (error) {
    console.error('MongoDB connection failed:', error.message)
    process.exit(1)
  }
}

startServer()
