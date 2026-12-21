# 3-minute demo script

**Setup (once, before the demo)**
1. Deploy per [DEPLOY.md](DEPLOY.md) and register the Telegram webhook.
2. Sign in at `/sign-in` → `/setup` → create "Demo Bistro" → copy the venue id into `NEXT_PUBLIC_DEMO_RESTAURANT_ID` (frontend project) and redeploy, so the landing page shows **Try the guest check-in**.
3. Have Telegram open on your phone. Open the staff dashboard on a laptop (`/host/<id>`) and the QR on a second screen.

**Story**
1. *(30s)* Landing page → "restaurants lose guests to chaotic waitlists." Show staff dashboard: empty queue.
2. *(30s)* Click **Fill with 3 demo guests** → queue fills, ETAs appear.
3. *(45s)* Scan the QR with your phone → join as yourself (party of 2) → status page shows `#4`, ETA.
4. *(30s)* Tap **Get Telegram alerts** → Telegram opens → press **Start** → bot replies with position + ETA. Lock the phone.
5. *(45s)* On the dashboard, **Seat** the first three. Position drops live. Click **Table ready** on your row → phone buzzes with the Telegram message; status page shows the pulsing "Your table is ready" countdown.
6. *(15s)* Show metrics, audit log ("who did what"), and CSV export.

**If something fails**: the queue and ETA work without Telegram; the bot only needs a working webhook (`/api/telegram/webhook` → check Vercel logs).
