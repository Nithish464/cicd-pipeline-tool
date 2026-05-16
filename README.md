# CI/CD Pipeline Tool

A full-stack CI/CD pipeline automation dashboard with live build logs and stage tracking.

## Features
- JWT Authentication
- Create & manage pipelines
- Trigger builds manually
- Live stage-by-stage progress tracking
- Build logs per stage
- Build history
- Dark mode dashboard
- Docker support

## Tech Stack
- **Frontend**: React 18, Vite, React Router
- **Backend**: Node.js, Express, MongoDB
- **Auth**: JWT
- **DevOps**: Docker, Docker Compose

## Quick Start

```bash
docker-compose up --build
```

Open http://localhost:5175

## Default Pipeline Stages
1. Install — `npm install`
2. Lint — `npm run lint`
3. Test — `npm test`
4. Build — `npm run build`
5. Deploy — `docker build && docker push`
