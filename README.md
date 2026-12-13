
<div align="center">

# 🪙 DHAC COIN PORTAL

### Digital Coin & Student Achievement Management System

<a href="https://dhac-coin.onrender.com/">
  <img src="https://img.shields.io/badge/Live%20Website-Visit%20Now-16A34A?style=for-the-badge&logo=googlechrome&logoColor=white" />
</a>

</div>

---

## 🚀 Project Overview

DHAC Coin Portal is a web-based student achievement and coin management system designed to manage student activities, reward points, and performance through a centralized dashboard.

## 🛠️ Technology Stack

### 1. Frontend — HTML, CSS & JavaScript

<p>
  <img src="https://skillicons.dev/icons?i=html,css,js" height="45" />
</p>

- **HTML5:** Website structure and content.
- **CSS3:** Styling and responsive design.
- **JavaScript:** Interactive functionality and API communication.

### 2. Backend — Node.js

<p>
  <img src="https://skillicons.dev/icons?i=nodejs,express" height="45" />
</p>

- **Node.js:** Server-side runtime environment.
- **Express.js:** Backend API and server management.
- Handles application logic and database communication.

### 3. Database — Supabase

<p>
  <img src="https://skillicons.dev/icons?i=supabase,postgres" height="45" />
</p>

- **Supabase:** Backend database platform.
- **PostgreSQL:** Relational database management.
- Stores student information, coin records, and application data.
- Provides secure database access through Supabase APIs.

### 4. Hosting & Deployment — Render

<p>
  <img src="https://skillicons.dev/icons?i=render,github" height="45" />
</p>

- **Render:** Hosts the application and backend server.
- **GitHub:** Source code management and version control.
- Automatic deployment from the connected GitHub repository.

---

## 📦 Installation & Local Setup

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### Step 2: Open Project Directory

```bash
cd YOUR_PROJECT_FOLDER
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Configure Environment Variables

Create a `.env` file in the project root and add your required configuration:

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_secret_key
PORT=3000
```

**Security:** Never expose your Supabase service-role key in frontend JavaScript or upload your `.env` file to GitHub.

### Step 5: Run the Application

```bash
npm run dev
```

Open your browser and visit:

```text
http://localhost:3000
```

---

## ☁️ Deployment Configuration

**Platform:** Render

| Configuration | Details |
|---|---|
| Hosting | Render Web Service |
| Repository | GitHub |
| Runtime | Node.js |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Database | Supabase PostgreSQL |
| Live Status | Online |

### Live Website

🌐 https://dhac-coin.onrender.com/

---

## 🔄 Application Architecture

```text
        USER
          |
          v
    FRONTEND WEBSITE
     HTML / CSS / JS
          |
          v
      NODE.JS SERVER
        Express.js
          |
          v
     SUPABASE API
          |
          v
    POSTGRESQL DATABASE
```

## 🔐 Security

- Server-side environment variables.
- Protected database credentials.
- Supabase Row Level Security (RLS).
- Role-based access control.
- Secure API communication.

---

<div align="center">

### Developed with ❤️ for DHAC

**DHAC COIN PORTAL**

</div>
