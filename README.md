# Whitlock Accounting

Interactive multi-page accounting website with a small Node backend.

## Run Locally

```bash
npm start
```

Then open:

```text
http://localhost:5173
```

## Backend Routes

- `GET /api/health` checks that the server is running.
- `POST /api/consultations` saves consultation requests to `data/consultations.json`.

## Deploy To Render

This app includes a `render.yaml` Blueprint for Render. Put this folder in a GitHub, GitLab, or Bitbucket repository, then create a Render Blueprint from that repo.

Render settings if you create the Web Service manually:

- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/api/health`
- Port: Render provides `PORT` automatically

For a production accounting firm site, connect the contact form to email, a CRM, or a database instead of relying only on local JSON storage.
