# 🌐 Local Sharing — Share SocioReach with Teammates

Share your locally running SocioReach instance with teammates using **Cloudflare Tunnel**.  
No port forwarding. No public IP. No paid services.

---

## How It Works

```
Your Machine                         Teammate's Browser
─────────────                        ──────────────────
Frontend :5173  ◄──── Cloudflare ────► https://abc.trycloudflare.com
Backend  :5000  ◄──── Cloudflare ────► https://xyz.trycloudflare.com
```

Cloudflare Tunnel creates a secure, encrypted tunnel between your localhost and a public URL.  
The teammate opens the **frontend URL** — that's all they need.

---

## Step 1: Install Cloudflared

Cloudflared is the CLI tool that creates the tunnel. Install it once.

### Windows
```powershell
# Using winget (Windows Package Manager)
winget install cloudflare.cloudflared

# Or download the installer manually:
# https://github.com/cloudflare/cloudflared/releases/latest
# → cloudflared-windows-amd64.msi
```

### macOS
```bash
brew install cloudflare/cloudflare/cloudflared
```

### Linux (Debian/Ubuntu)
```bash
curl -L --output cloudflared.deb \
  https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared.deb
```

### Verify installation
```bash
cloudflared --version
```

---

## Step 2: Start Your Dev Servers

```bash
# Terminal 1 — Backend
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend
npm run dev
```

Both must be running before you start the tunnels.

---

## Step 3: Start the Tunnels

Open **two new terminal windows**:

```bash
# Terminal 3 — Backend tunnel
cd backend
npm run tunnel:backend
```

```bash
# Terminal 4 — Frontend tunnel
cd frontend
npm run tunnel:frontend
```

Each tunnel will print output like:
```
INF | Thank you for trying Cloudflare Tunnel. Doing so, without a Cloudflare account, is a quick way to experiment and try Cloudflare Tunnel. Don't leave your tokens in plain text and be sure to revoke them afterwards.
...
+--------------------------------------------------------------------------------------------+
|  Your quick Tunnel has been created! Visit it at (it may take some time to be reachable):  |
|  https://abc123-sounds-nice.trycloudflare.com                                              |
+--------------------------------------------------------------------------------------------+
```

✅ **Copy both URLs** — you'll need the backend URL in Step 4.

> **Tip:** Alternatively, run everything at once:
> ```bash
> cd frontend
> npm run share
> ```

---

## Step 4: Configure the Frontend to Use the Tunnel Backend

When the frontend runs in a tunnel, it can't reach `localhost:5000`.  
You need to tell it to use the **backend tunnel URL** instead.

1. Open `frontend/.env.development`
2. Change `VITE_API_URL`:

```env
# Before (local)
VITE_API_URL=http://localhost:5000

# After (tunnel)
VITE_API_URL=https://xyz.trycloudflare.com
```

3. **Restart** the frontend dev server:
```bash
# Stop it with Ctrl+C, then:
npm run dev
```

4. Stop and restart the **frontend tunnel** as well:
```bash
npm run tunnel:frontend
```

> ℹ️ You only need to change `VITE_API_URL` when you want **teammates** to be able to use the app.
> For your own local use, keep it as `http://localhost:5000`.

---

## Step 5: Share the Frontend URL

Send the **frontend tunnel URL** to your teammate:
```
https://abc123.trycloudflare.com
```

**That's the only URL they need.**

They can open it in any browser, log in with their credentials, and use SocioReach normally.

---

## Teammate's Experience

1. Open the frontend tunnel URL in their browser
2. A Cloudflare security page may appear — they click **"Click to proceed"**
3. The SocioReach login page appears
4. They log in with their account credentials
5. They use SocioReach exactly as if it were deployed

---

## Settings → Development → Local Sharing

Inside SocioReach, navigate to **Settings → Local Sharing** (bottom of the sidebar).

This page shows:
- 🟢 Live server status
- Frontend and Backend URLs (with copy buttons)
- Service health: Database, Redis, BullMQ
- A quick-start guide

The status polls the backend every **30 seconds** automatically.

---

## Switching Between Modes

| Mode | `VITE_API_URL` value | Use case |
|------|----------------------|----------|
| Local dev | `http://localhost:5000` | Only you using it |
| Shared dev | `https://xyz.trycloudflare.com` | Teammates access from outside |

To switch, edit `frontend/.env.development` and restart `npm run dev`.

---

## Troubleshooting

### "Tunnel not connecting"
- Ensure `cloudflared` is installed and in your PATH
- Check if another program is using port 5000 or 5173

### "Frontend loads but API calls fail (CORS error)"
- Your `VITE_API_URL` still points to `localhost:5000` — teammates can't reach that
- Update `VITE_API_URL` to the backend tunnel URL and restart

### "Teammate sees a Cloudflare warning page"
- Normal for free tunnels — they click "Click to proceed"
- The page warns about the tunnel being temporary, not a security threat

### "Tunnel URL changed after restart"
- Free (temporary) tunnels generate a new URL each time
- Update `VITE_API_URL` each session, or use a persistent named tunnel (requires Cloudflare account)

### "Backend shows as offline on the Local Sharing page"
- Confirm the backend is running: `cd backend && npm run dev`
- Check if Redis is running (required for BullMQ)
- The status endpoint is at `/api/system/status`

---

## Persistent Named Tunnels (Optional, requires free Cloudflare account)

With a Cloudflare account, you can get **fixed URLs** that don't change on restart.

```bash
# One-time setup
cloudflared tunnel login
cloudflared tunnel create socioreah-backend
cloudflared tunnel create socioreah-frontend

# Run with the named tunnel
cloudflared tunnel run socioreah-backend
cloudflared tunnel run socioreah-frontend
```

Named tunnels give you stable URLs like `https://socioreah-backend.yourdomain.com`.

---

## Security Notes

- JWT authentication is **fully intact** — teammates must log in
- All API traffic is encrypted via Cloudflare's TLS
- CORS is configured to allow `*.trycloudflare.com` domains only
- This is **development only** — not a production deployment
- Tunnels automatically close when you stop `cloudflared`
- Database, Redis, and all data stay on your local machine

---

## Limitations

| Limitation | Details |
|-----------|---------|
| Your machine must stay ON | If you close your laptop, tunnel closes |
| Tunnel URL changes on restart | Update `VITE_API_URL` each session |
| Internet required | Tunnel needs internet to route traffic |
| Cloudflare trust page | First visit may show a warning — expected |
| No guaranteed uptime | Development only, not for production |

---

## Quick Reference

```bash
# Install cloudflared (once)
winget install cloudflare.cloudflared

# Start everything at once
cd frontend && npm run share

# Or individually:
cd backend  && npm run dev              # Backend
cd frontend && npm run dev              # Frontend
cd backend  && npm run tunnel:backend   # Backend tunnel
cd frontend && npm run tunnel:frontend  # Frontend tunnel

# Check status in app
# Settings → Local Sharing (sidebar)
```
