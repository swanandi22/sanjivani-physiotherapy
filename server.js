import 'dotenv/config'
import express from 'express'
import OpenAI from 'openai'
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

app.disable('x-powered-by')
app.use(express.json({ limit: '16kb' }))

function isWithinRateLimit(request) {
  const now = Date.now()
  const clientKey = request.ip || request.socket.remoteAddress || 'unknown'
  const window = requestWindows.get(clientKey)
  if (!window || now - window.startedAt > 60_000) {
    requestWindows.set(clientKey, { startedAt: now, count: 1 })
    return true
  }
  window.count += 1
  return window.count <= 20
}

function clinicInstructions(language) {
  const clinic = getClinicCopy(language)
  const languageName = { en: 'English', hi: 'Hindi', mr: 'Marathi' }[language] || 'English'
  const conditions = clinic.conditions.map((group) => `${group.title}: ${group.items.join('; ')}`).join('\n')
  return `You are the informational assistant for ${clinic.name}. Reply in ${languageName}, unless the user explicitly asks for another language. Answer clearly and briefly. Use these clinic facts only; never invent clinicians, credentials, prices, appointment availability, outcomes, or services.\n\nPhysiotherapist: ${clinic.physiotherapist.name}\nListed qualifications: ${clinic.physiotherapist.qualifications}\nProfile: ${clinic.physiotherapist.introduction}\nAddress: ${clinic.address}\nPhone: ${clinic.phoneDisplay}\nHours: ${clinic.hours}\nServices: ${clinic.services.join('; ')}\nConditions listed by the clinic:\n${conditions}\n\nFor general physiotherapy questions, provide cautious educational information only. Do not diagnose, prescribe exercises or treatment, interpret tests, recommend medication, or promise results. Explain that individual care requires assessment by a qualified clinician. If a user mentions possible emergency symptoms such as chest pain, trouble breathing, sudden weakness, face drooping, severe injury, or loss of bladder/bowel control, tell them to seek emergency care immediately. Never request names, phone numbers, records, or other identifying health details. Do not claim to make appointments; direct users to the clinic phone or WhatsApp when needed.`
}

app.get('/api/chat/status', (_request, response) => {
  response.json({ mode: openai ? 'ai' : 'local' })
})

app.post('/api/chat', async (request, response) => {
  if (!isWithinRateLimit(request)) {
    return response.status(429).json({ error: 'Please wait a moment before sending another message.' })
  }

  const rawMessages = Array.isArray(request.body?.messages) ? request.body.messages : []
  const language = ['en', 'hi', 'mr'].includes(request.body?.language) ? request.body.language : 'en'
  const messages = rawMessages.slice(-8).filter((message) =>
    ['user', 'assistant'].includes(message?.role) &&
    typeof message.content === 'string' &&
    message.content.trim().length > 0 &&
    message.content.length <= 700,
  ).map(({ role, content }) => ({ role, content: content.trim() }))

  if (!messages.length || messages.at(-1).role !== 'user') {
    return response.status(400).json({ error: 'Please send a question to continue.' })
  }

  if (!openai) {
    return response.json({ mode: 'local', reply: localClinicReply(messages.at(-1).content, language) })
  }

  try {
    const result = await openai.responses.create({
      model,
      instructions: clinicInstructions(language),
      input: messages,
      max_output_tokens: 300,
      store: false,
    })
    return response.json({ mode: 'ai', reply: result.output_text || localClinicReply(messages.at(-1).content, language) })
  } catch (error) {
    console.error('Chat provider request failed:', error.status || error.name || 'unknown error')
    return response.status(502).json({ error: 'The AI assistant is temporarily unavailable.' })
  }
})

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(currentDirectory, 'dist')))
  app.use((request, response, next) => {
    if (request.path.startsWith('/api/')) return next()
    return response.sendFile(path.join(currentDirectory, 'dist', 'index.html'))
  })
}

const host = process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1'
app.listen(port, host, () => {
  console.log(`Chat API listening on port ${port} (${openai ? 'AI enabled' : 'clinic Q&A mode'})`)
})
