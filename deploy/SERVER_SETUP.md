# PauranicVerse — Server & Subdomain Setup (`pauranicverse.onlinetooldesk.com`)

[deploy-web-game.yml](../.github/workflows/deploy-web-game.yml) automates **Test → Production Build → Rsync Deploy to Your Server** on every push to `main`.

---

## 1. One-Time Server Setup (Ubuntu / Debian VPS `2.29.187.137`)

1. DNS **`A` record** is already pointed: `pauranicverse.onlinetooldesk.com` → `2.29.187.137`.
2. SSH into your server and install Nginx + Certbot + rsync:
   ```bash
   sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx rsync
   sudo mkdir -p /var/www/pauranicverse
   sudo chown -R $USER:$USER /var/www/pauranicverse
   ```
3. Copy `deploy/nginx-pauranicverse.conf` to `/etc/nginx/sites-available/pauranicverse` and enable it:
   ```bash
   sudo ln -sf /etc/nginx/sites-available/pauranicverse /etc/nginx/sites-enabled/pauranicverse
   sudo nginx -t && sudo systemctl reload nginx
   ```
4. Enable HTTPS SSL:
   ```bash
   sudo certbot --nginx -d pauranicverse.onlinetooldesk.com
   ```

---

## 2. GitHub Repository Secrets

In GitHub: **Repository → Settings → Secrets and variables → Actions → New repository secret**:

| Secret Name | Value / Notes | Status |
| :--- | :--- | :--- |
| `SERVER_HOST` | `2.29.187.137` | Configured |
| `SERVER_USER` | SSH username | Configured |
| `SERVER_PASSWORD` | SSH password | Configured |
| `DEPLOY_PATH` | `/var/www/pauranicverse` (default if omitted) | Optional |
| `SERVER_PORT` | `22` (only if non-standard SSH port) | Optional |

---

## 3. Live Verification

* Open `https://pauranicverse.onlinetooldesk.com/` after GitHub Actions completes.
* Confirm `200 OK` on `/assets/models/Parrot.glb`, `/assets/hdri/sky_day.hdr`, and zero console errors.
