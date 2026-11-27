# Smart School Connect 🏫

A full-stack school management platform that connects **Teachers, Students, and Parents** through homework tracking, messaging, and an AI Writing Assistant.

---

## ✨ Features

| Role | Features |
|------|----------|
| **Teacher** | Assign & delete homework · Send messages to parents · Link parent–student accounts · AI Writing Assistant (rewrite, summarise, improve announcements) |
| **Student** | View assigned homework · Mark homework as completed · Progress stats |
| **Parent** | View children's homework and progress · Read messages from teachers · Mark messages as read |

### AI Writing Assistant (Teacher)
- **Rewrite Message** — Makes teacher messages clearer and more professional.
- **Summarise Homework** — Bullet-point summary of a homework assignment.
- **Improve Announcement** — Polishes school announcements with a proper greeting and sign-off.
- Powered by **Google Gemini 2.0 Flash** when `GEMINI_API_KEY` is configured; otherwise clearly-labelled demo responses are shown.

---

## 🛠 Tech Stack

### Backend (`/backend`)
| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | 18+ | Runtime |
| Express 5 | ^5.3 | HTTP server |
| MongoDB + Mongoose | ^9 | Database |
| bcryptjs | ^3 | Password hashing |
| jsonwebtoken | ^9 | JWT authentication |
| @google/genai | latest | Gemini AI |
| dotenv | ^18 | Environment variables |
| cors | ^2.8 | CORS middleware |

### Frontend (`/frontend`)
| Tool | Version | Purpose |
|------|---------|---------|
| React 19 | ^19 | UI framework |
| Vite 8 | ^8 | Build tool |
| MUI v9 | ^9.6 | Component library |
| MUI Icons | ^6 | Icons |
| axios | ^1 | HTTP client |
| react-router-dom 7 | ^7 | Routing |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm 9+
- MongoDB Atlas account (or local MongoDB)

### 1. Clone
```bash
git clone <repo-url>
cd Smart-School-Connect
```

### 2. Backend setup
```bash
cd backend
cp .env.example .env     # or edit .env directly
npm install
npm run dev              # starts on http://localhost:5000
```

**Backend `.env`:**
```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/<db>?retryWrites=true&w=majority
JWT_SECRET=change_this_to_a_long_random_string_in_production
NODE_ENV=development
CORS_ORIGINS=http://localhost:5173
# Optional — enables real Gemini AI responses:
# GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Frontend setup
```bash
cd frontend
npm install
npm run dev              # starts on http://localhost:5173
```

**Frontend `.env`:**
```env
VITE_API_URL=http://localhost:5000/api
VITE_AI_ENABLED=false   # set to "true" when GEMINI_API_KEY is configured
```

---

## 🔑 Demo Accounts

> **Never commit real credentials.** The following are example test credentials — register them through the app or the API.

| Role | Email | Password |
|------|-------|----------|
| Teacher | teacher@demo.com | teacher123 |
| Student | student@demo.com | student123 |
| Parent | parent@demo.com | parent123 |

**To create demo accounts**, POST to `/api/auth/register` with:
```json
{ "name": "Demo Teacher", "email": "teacher@demo.com", "password": "teacher123", "role": "teacher" }
```

**To link a parent to a student**, log in as Teacher and use the **Link Accounts** form in the Teacher Dashboard (or POST to `/api/link`).

---

## 🔌 API Reference

### Authentication
| Method | Endpoint | Access | Body |
|--------|----------|--------|------|
| POST | `/api/auth/register` | Public | `{ name, email, password, role }` |
| POST | `/api/auth/login` | Public | `{ email, password }` |
| GET | `/api/auth/me` | Authenticated | — |

### Homework
| Method | Endpoint | Access | Notes |
|--------|----------|--------|-------|
| POST | `/api/homework` | Teacher | Create homework |
| GET | `/api/homework/teacher` | Teacher | List own assignments |
| DELETE | `/api/homework/:id` | Teacher | Delete own assignment |
| GET | `/api/homework/students` | Teacher | List all students (for dropdown) |
| GET | `/api/homework/student` | Student | My assignments |
| PATCH | `/api/homework/:id/complete` | Student | Mark completed |
| GET | `/api/homework/parent` | Parent | Children's assignments |

### Messages
| Method | Endpoint | Access | Notes |
|--------|----------|--------|-------|
| POST | `/api/messages` | Teacher | Send to parent |
| GET | `/api/messages/parents` | Teacher | List all parents (for dropdown) |
| GET | `/api/messages/parent` | Parent | Inbox |
| PATCH | `/api/messages/:id/read` | Parent | Mark as read |

### Parent–Student Links
| Method | Endpoint | Access | Notes |
|--------|----------|--------|-------|
| POST | `/api/link` | Teacher | Link parent to student |
| GET | `/api/link/student/:id` | Teacher | View links for student |

### AI Writing Assistant
| Method | Endpoint | Access | Body |
|--------|----------|--------|------|
| POST | `/api/ai/rewrite` | Teacher | `{ text }` |
| POST | `/api/ai/summarize` | Teacher | `{ text }` |
| POST | `/api/ai/announcement` | Teacher | `{ text }` |
| POST | `/api/ai/chat` | All roles | `{ message, role }` |

All protected endpoints require: `Authorization: Bearer <token>`

---

## 🤖 Enabling Real AI (Google Gemini)

1. Get a free API key at [ai.google.dev](https://ai.google.dev/)
2. Add it to `backend/.env`:
   ```env
   GEMINI_API_KEY=your_key_here
   ```
3. Set `VITE_AI_ENABLED=true` in `frontend/.env`
4. Restart both servers

The backend will automatically use **gemini-2.0-flash** when the key is set, and falls back gracefully to demo responses if the API is unavailable.

---

## 🏗 Project Structure

```
Smart-School-Connect/
├── backend/
│   ├── config/
│   │   └── db.js                 # MongoDB connection
│   ├── controllers/
│   │   ├── aiController.js       # Gemini AI + demo fallback
│   │   ├── authController.js     # Register, login, getMe
│   │   ├── homeworkController.js # Homework CRUD
│   │   ├── linkController.js     # Parent–student linking
│   │   └── messageController.js  # Teacher–parent messaging
│   ├── middleware/
│   │   └── authMiddleware.js     # JWT protect + role authorize
│   ├── models/
│   │   ├── Homework.js
│   │   ├── Message.js
│   │   └── User.js
│   ├── routes/
│   │   ├── aiRoutes.js
│   │   ├── authRoutes.js
│   │   ├── homeworkRoutes.js
│   │   ├── linkRoutes.js
│   │   └── messageRoutes.js
│   ├── .env                      # (not committed)
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── ProtectedRoute.jsx
    │   │   └── Sidebar.jsx
    │   ├── pages/
    │   │   ├── Login.jsx           # Login + Register tabs
    │   │   ├── TeacherDashboard.jsx
    │   │   ├── StudentDashboard.jsx
    │   │   └── ParentDashboard.jsx
    │   ├── services/
    │   │   └── api.jsx             # Axios + interceptors
    │   ├── App.jsx
    │   └── main.jsx
    └── .env                        # (not committed)
```

---

## 🔒 Security Notes

- Passwords are hashed with **bcryptjs (cost factor 12)**.
- JWT tokens expire after **1 day**.
- Expired/invalid tokens → automatic logout and redirect to login.
- Role validation happens on **both frontend (route guard) and backend (middleware)**.
- Users cannot register with unauthorized role values beyond `student`, `teacher`, `parent`.
- Input lengths are validated on both sides.
- MongoDB ObjectId params are validated before any DB query (prevents `CastError`).
- CORS is restricted to configured origins only.

---

## 🚢 Production Deployment

### Environment variables to update
```env
# Backend
NODE_ENV=production
JWT_SECRET=<256-bit random string>
CORS_ORIGINS=https://your-frontend-domain.com
GEMINI_API_KEY=<your key>

# Frontend
VITE_API_URL=https://your-backend-domain.com/api
VITE_AI_ENABLED=true
```

### Build frontend
```bash
cd frontend
npm run build   # outputs to dist/
```

### Recommended hosting
| Service | Backend | Frontend |
|---------|---------|----------|
| Railway / Render | ✅ Node.js | — |
| Vercel | — | ✅ Static |
| Netlify | — | ✅ Static |
| Fly.io | ✅ Docker | — |

---

## 📄 License

MIT — free to use and modify.
