# STEAM100

Full-stack analytics dashboard for tracking the **Top 100 games on Steam** through live activity metrics, historical trend data, and user-driven engagement systems.

![Dashboard](assets/screenshots/Dashboard.png)

---

## Overview

STEAM100 is a data-centric dashboard application built to monitor and visualize the performance of Steam’s most active titles. The platform consolidates key performance indicators into a single interface, enabling users to evaluate market activity, player engagement, and comparative trends.

Core metrics include:

- Concurrent Players (CCU)
- Rolling 14-day activity trends
- Today's peak players per game
- Steam review score, weekly most-played rank and current discount
- Community ratings and recommendations
- Personalized favorites management

The application follows a modern client-server architecture with a dedicated frontend, REST API backend, and persistent database layer.

---

## Key Features

### Analytics Dashboard
- A plain "worth buying?" verdict with reasons for every game, from reviews, price and price history
- Deals and New Releases pages with filters that can be shared as a link
- Search for any game on Steam, with a shareable link per game
- Steam prices in the visitor's own currency, plus other stores and the all-time low from CheapShark (US dollars)
- Tracks the Top 100 games on Steam
- Live player counts from Valve's Steam Web API (Valve recounts every 5 minutes)
- Sortable performance metrics
- Search and pagination support

### Trend Visualization
- 14-day historical sparkline trends
- Comparative performance indicators
- Daily peak player history

### Authentication System
- JWT-based authentication
- Google OAuth integration
- Protected user actions
- Persistent login sessions

### User Features
- Favorites management
- Ratings and recommendation voting
- Profile settings and account controls

### UI / UX
- Fully responsive layout
- Built for mobile, tablet, desktop, and high-resolution displays
- Adaptive tables, navigation, and modal layouts across screen sizes
- Dark, Light, and Retro CRT themes
- Custom dashboard interface design
- Data-dense presentation optimized for usability

---

## Screenshots

### Main Dashboard

![Main Dashboard](assets/screenshots/Dashboard.png)

### Retro Theme

![Retro Theme](assets/screenshots/Retro%20Theme.png)

### Game Detail Modal

![Game Modal](assets/screenshots/Game%20Modal.png)

---

## Tech Stack

### Frontend
- React
- TypeScript
- Vite
- TanStack Query
- Axios

### Backend
- Node.js
- Express.js
- TypeScript

### Database
- MongoDB

### Authentication
- JWT
- Google OAuth 2.0
- Passport.js

### Security / Middleware
- Helmet
- CORS
- Express Rate Limit
- Request Validation Middleware

---

## Architecture

STEAM100 follows a decoupled full-stack architecture:

```text
Frontend (React + Vite)
        ↓
REST API (Express + Node.js)
        ↓
MongoDB Database
```

---

## Live Demo

https://steam-100-dashboard.vercel.app

---

## Local Setup

### Clone Repository

```bash
git clone https://github.com/AdityaYe/steam100-dashboard.git
cd steam100-dashboard
```

### Server

Needs Node.js 20.19 or newer and a MongoDB database. Create `server/.env.local`:

```text
PORT=5000
MONGO_URI=
JWT_SECRET=
REFRESH_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
CLIENT_URL=http://localhost:5173
```

```bash
cd server
npm install
npm run dev
```

In production set `NODE_ENV=production`. It selects `.env.production` and turns on the secure cross-site refresh cookie.

### Client

Create `client/.env.local` with `VITE_API_URL=http://localhost:5000`, then:

```bash
cd client
npm install
npm run dev
```

### Tests

```bash
cd server
npm test
```
