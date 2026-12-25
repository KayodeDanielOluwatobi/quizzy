# Quizzy

An AI-assisted interactive study and exam preparation platform built with Next.js, TypeScript, and Supabase.

**Live App:** [quizzy-weld-phi.vercel.app](https://quizzy-weld-phi.vercel.app)

---

## Features

- **AI Study Assistance & Explanations:** Contextual question explanations powered by Google Gemini (`@google/genai`).
- **Math & Chemistry Rendering:** Crisp equation and formula rendering using **KaTeX** and custom chemistry formatting components.
- **Timed Quiz Arenas & Mock Exams:** Structured practice modes including JAMB mock exams, solo/timed quiz arenas, and guided study flows.
- **PDF Export:** Export study materials and quiz summaries with `jspdf`.
- **Authentication & Data Persistence:** Account management, progress tracking, streaks, and notifications backed by **Supabase**.
- **Web Push Notifications:** Opt-in study reminders via the Web Push API.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework & Language** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling & Motion** | Tailwind CSS v4, Framer Motion, Hugeicons |
| **Backend & Database** | Supabase |
| **AI & Rendering** | Google Gemini API (`@google/genai`), KaTeX, jsPDF |
| **Notifications & Hosting** | Web Push, Vercel |

---

## Local Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/KayodeDanielOluwatobi/quizzy.git
   cd quizzy
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Copy `.env.example` to `.env.local` and fill in your Supabase, Gemini API, and Web Push credentials:
   ```bash
   cp .env.example .env.local
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.