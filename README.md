# wfp-snd-admin

Internal admin portal for the **WFP SND Samburu Offline Learning programme**
(OneLensMedia OLRA engine). Web application for programme staff: communities,
participants, facilitators, devices & sync, languages, course content, IVR
tracking, learning analytics, reports and alerts.

- **Stack:** Next.js (App Router, TypeScript, Tailwind CSS 4)
- **Design:** `WFP_Samburu_Admin_Portal_UI_UX_Walkthrough.pdf` + developer brief
- **Data:** FastAPI backend (`wfp-snd-backend`) when `NEXT_PUBLIC_API_BASE_URL`
  is set; otherwise deterministic demo fixtures (badge: "Demo data")
- **Access:** internal OLM/project staff only — WFP receives approved report
  exports, never dashboard accounts

## Development

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (CI runs this)
```

## Docs

- Admin brief: `../design/WFP_Samburu_Admin_Portal_Developer_Brief.pdf`
- UI walkthrough: `../design/WFP_Samburu_Admin_Portal_UI_UX_Walkthrough.pdf`
- Ticket board: Notion → WFP SND — Project Hub → Tickets

## Production wiring

- **Portal:** https://wfp-snd-admin.vercel.app (Vercel, auto-deploys from `main`)
- **API:** https://wfpsndapi.tathmini.africa (FastAPI on the programme VPS,
  auto-deployed from `vidakpop/wfp-snd-backend` main via GitHub Actions →
  SSH → systemd `wfp-snd-api` behind nginx with TLS)
- `NEXT_PUBLIC_API_BASE_URL` (Vercel env, production + preview) points at the
  API — set it via Vercel project settings; a new deployment is required for
  it to take effect (it is inlined at build time).
- Without the env var the portal serves the labelled demo fixtures with the
  demo entry on `/sign-in`; with it, real staff sign-in and live programme
  data ("Project admin • Live data").
