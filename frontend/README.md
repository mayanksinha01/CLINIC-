# Smart Clinic Frontend

React + Vite frontend for the Smart Clinic Appointment and Medical Record Management System.

## Tech Stack

- React.js
- Vite
- React Router
- Axios
- Context API
- Tailwind CSS

## Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The app expects the backend API at:

```text
VITE_API_BASE_URL=http://localhost:4000/api/v1
```

## Modules

- Patient: dashboard, appointment booking, results, medical history, profile, follow-up.
- Doctor: dashboard, appointments, patients, consultation, prescription, availability.
- Supervisor: appointments, rescheduler, doctor availability, analytics.

All pages consume backend APIs through `src/services`.
