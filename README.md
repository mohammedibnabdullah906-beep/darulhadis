# 📝 Online Exam System

A full-stack online examination system built with React, Node.js, MongoDB, and Socket.io.

## Features

**Teacher (Admin):**
- Create/edit/delete exams with duration and marks
- Add questions: Multiple Choice, True/False, Short Answer
- Register and manage students
- View all results with filtering and CSV export
- 🔴 Live monitor active exam sessions in real-time
- ⏱ Give extra time to individual students or all students (real-time update)

**Student:**
- Login and see available exams
- Take exam with live countdown timer
- Auto-submit when time runs out
- Receive extra time from teacher instantly (no refresh needed)
- View own results and answer breakdown

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | Node.js + Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT (JSON Web Tokens) |
| Real-time | Socket.io |

## Project Structure

```
├── backend/
│   ├── controllers/      # Business logic
│   ├── middleware/        # JWT auth middleware
│   ├── models/           # Mongoose schemas
│   ├── routes/           # API routes
│   ├── socket/           # Socket.io handlers
│   ├── .env              # Environment variables
│   └── server.js         # Entry point
│
└── frontend/
    └── src/
        ├── api/          # Axios instance
        ├── components/   # Shared UI components
        ├── context/      # Auth + Socket contexts
        └── pages/
            ├── teacher/  # Teacher pages
            └── student/  # Student pages
```

## Setup & Installation

### Prerequisites
- Node.js (v18+)
- MongoDB (local or MongoDB Atlas)

### 1. Backend Setup

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and update values:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/online_exam_db
JWT_SECRET=your_super_secret_key_here
CLIENT_URL=http://localhost:3000
```

Start the backend:
```bash
npm run dev
```

### 2. Create Default Teacher Account

After starting the backend, run this once to create the teacher account:
```bash
curl -X POST http://localhost:5000/api/auth/seed-teacher
```
Or open in browser: `http://localhost:5000/api/auth/seed-teacher` (POST)

Default credentials:
- **Username:** `teacher`
- **Password:** `teacher123`

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Deploy to Vercel + Render

The message **"Login failed. Check your credentials."** on the live site usually means the **frontend cannot reach the backend** (wrong/missing env vars or CORS), not that the password is wrong. Wrong password shows **"Invalid username or password."**

### 1. Render (backend)

Create a **Web Service** pointing to the `backend` folder.

| Variable | Example |
|----------|---------|
| `MONGODB_URI` | Your MongoDB Atlas connection string |
| `JWT_SECRET` | A long random secret |
| `CLIENT_URL` | `https://your-app.vercel.app` |
| `PORT` | Leave blank — Render sets this |

In **MongoDB Atlas → Network Access**, allow `0.0.0.0/0` (Render has no fixed IP).

After deploy, create the teacher account once:

```text
POST https://your-app.onrender.com/api/auth/seed-teacher
```

Test health: `https://your-app.onrender.com/api/health`

### 2. Vercel (frontend)

Create a project from the `frontend` folder.

| Variable | Example |
|----------|---------|
| `VITE_API_URL` | `https://your-app.onrender.com` (no trailing slash) |

**Important:** Vite reads `VITE_API_URL` at **build time**. After adding or changing it, click **Redeploy** on Vercel.

### 3. Checklist if login still fails

1. Open browser DevTools → **Network** → try login → see if the request goes to your Render URL or to Vercel `/api/...`
2. On Render, confirm `CLIENT_URL` exactly matches your Vercel URL (including `https://`)
3. Wait ~30–60s on first visit (Render free tier sleeps)
4. Call `seed-teacher` on the **production** Render URL if you never created the teacher account there

## API Endpoints

| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/auth/me` | Auth | Get current user |
| GET | `/api/exams` | Auth | List exams |
| POST | `/api/exams` | Teacher | Create exam |
| PUT | `/api/exams/:id` | Teacher | Update exam |
| DELETE | `/api/exams/:id` | Teacher | Delete exam |
| GET | `/api/questions/exam/:id` | Auth | Get questions |
| POST | `/api/questions` | Teacher | Add question |
| GET | `/api/students` | Teacher | List students |
| POST | `/api/students` | Teacher | Register student |
| POST | `/api/results/submit` | Student | Submit exam |
| GET | `/api/results` | Teacher | View all results |
| GET | `/api/results/my/:examId` | Student | View own result |
| POST | `/api/sessions/start` | Student | Start exam session |
| GET | `/api/sessions/all` | Teacher | Live monitoring |
| POST | `/api/sessions/extra-time` | Teacher | Give extra time |

## Socket.io Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `teacher_join_exam` | Client → Server | Teacher monitors an exam |
| `student_join_exam` | Client → Server | Student enters exam room |
| `student_started` | Server → Teacher | A student started the exam |
| `student_submitted` | Server → Teacher | A student submitted |
| `timer_update` | Student → Teacher | Timer sync every 5s |
| `extra_time_granted` | Server → Student | Teacher added extra time |
