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
