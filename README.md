# EduBridge 360

> A full-stack education sponsorship and academic progress tracking platform.  
> Built with HTML/CSS/JS · Node.js + Express · Firebase Firestore + Auth

---

## 🚀 Quick Start

### 1. Clone & Setup

```bash
git clone https://github.com/YOUR_USERNAME/edubridge360.git
cd "EduBridge 360"
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# → Edit .env with your Firebase Admin SDK credentials
node server.js
```

### 3. Frontend Setup

Open `frontend/index.html` with VS Code **Live Server** extension.

> Make sure to fill in your Firebase web config in `frontend/public/js/firebase-config.js`

---

## 🔥 Firebase Setup

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Create a new project
3. Enable **Email/Password** authentication
4. Create a **Firestore** database (start in test mode)
5. Enable **Firebase Storage**
6. Copy the **web config** into `frontend/public/js/firebase-config.js`
7. Download **Admin SDK** service account JSON → extract values into `backend/.env`

---

## 📁 Project Structure

```
EduBridge 360/
├── frontend/           ← All HTML pages + CSS + JS
│   ├── index.html          Landing page
│   ├── login.html          Sign in
│   ├── register.html       Create account
│   ├── student-dashboard.html
│   ├── sponsor-dashboard.html
│   ├── admin-dashboard.html
│   └── public/
│       ├── css/style.css        Global styles
│       ├── css/dashboard.css    Dashboard styles
│       └── js/
│           ├── firebase-config.js  Shared Firebase setup
│           ├── auth.js             Login/register/logout
│           ├── student.js          Student dashboard logic
│           ├── sponsor.js          Sponsor dashboard logic
│           └── admin.js            Admin dashboard logic
│
├── backend/            ← Node.js + Express API server
│   ├── server.js           Entry point
│   ├── config/firebase-admin.js
│   ├── middleware/verifyToken.js
│   └── routes/
│       ├── auth.routes.js
│       ├── student.routes.js
│       ├── sponsor.routes.js
│       └── admin.routes.js
│
└── firebase/
    └── firestore.rules     Database security rules
```

---

## 👥 Team Work Division

| Feature | Member |
|---------|--------|
| Auth (Login/Register) + Middleware | Member 1 |
| Student dashboard + Application form | Member 2 |
| Sponsor + Admin dashboards + Deploy | Member 3 |

---

## 📋 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Save user role to Firestore |
| POST | `/api/auth/login` | Get user role after login |
| GET | `/api/students` | List approved students |
| POST | `/api/students/apply` | Submit application |
| GET | `/api/students/me` | Get own profile |
| PUT | `/api/students/:id/progress` | Add academic report |
| POST | `/api/sponsors/register` | Create sponsor profile |
| POST | `/api/sponsors/sponsor-student` | Fund a student |
| GET | `/api/admin/dashboard` | Platform stats |
| GET | `/api/admin/applications` | All applications |
| PUT | `/api/admin/applications/:id` | Approve/reject |

---

## 🛡️ Security Notes

- Never commit `.env` or `serviceAccountKey.json` to GitHub
- Always verify Firebase tokens on the backend before processing requests
- Update Firestore rules before going to production

---

*Built for university BTech project — EduBridge 360 Team, 2026*
