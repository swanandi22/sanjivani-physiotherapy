# Sanjivani Physiotherapy Rehabilitation Center

<<<<<<< HEAD
> Restoring Movement, Rebuilding Confidence, Improving Lives.

Website for a physiotherapy clinic in Hatkanangle, Maharashtra.

## Features
- Mobile-first, responsive design in beige and blue
- 3D hero and subtle scroll animations
- Conditions treated and services offered
- WhatsApp appointment booking and direct call buttons
- Opening hours with live "Open now" status
- Google Maps location

## Tech Stack
React, Vite, Tailwind CSS, Framer Motion, React Three Fiber

## Getting Started
```bash
git clone https://github.com/<your-username>/sanjivani-physiotherapy.git
cd sanjivani-physiotherapy
npm install
npm run dev
```

## Project Structure
```text
public/assets/   logo, photos and videos
src/components/  page sections
src/content.js   clinic details and text
```

## Clinic Details
- **Address:** Petha Vibhag, Opposite KDCC Bank, Hatkanangle, Maharashtra
- **Phone:** 8329673090
- **Hours:** Monday to Saturday, 9 AM to 9 PM. Sunday closed.

## Rights
Clinic name, logo, photos and videos belong to Sanjivani Physiotherapy
Rehabilitation Center. Do not reuse without permission.
=======
Single-page React and Vite website for the clinic, including appointment requests through WhatsApp, clinic media, and a physiotherapy information chat.

## Run Locally

Install dependencies with `npm install`, then start the website and API together with `npm run dev:full`. Vite serves the site at `http://localhost:5173` and proxies `/api` requests to the local chat server.

The chat works without credentials in Clinic Q&A mode using the clinic's published details and conservative general physiotherapy information. To enable generated answers, copy `.env.example` to `.env` and set `OPENAI_API_KEY` there. The key stays on the server and must never be added to client-side code. `OPENAI_MODEL` is optional and defaults to `gpt-4.1-mini`.

Chat history is held in page memory only and is not saved by this site. When generated answers are enabled, messages are sent to OpenAI; do not enter private health details. The assistant gives general information only and cannot diagnose, prescribe an individual treatment plan, or handle emergencies.

## Production

Run `npm run build`, set the server environment variables in the hosting environment, then launch the Express server with `npm start`. The host must run the Node server so the `/api/chat` endpoint is available. If no OpenAI key is set, the clinic Q&A mode remains available.
>>>>>>> 05c533f (Initial commit)
