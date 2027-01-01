# PauranicVerse — Custom Server + Subdomain Deployment Guide (GitHub Actions CI/CD)

[deploy-web-game.yml](../.github/workflows/deploy-web-game.yml) automates **Test → Production Build → Rsync Deploy to Your Server** on every push to `main`.

---

## 1. One-Time Server Setup (Ubuntu / Debian VPS)

1. Point your subdomain's DNS **`A` record** (`pauranicverse.yourdomain.com`) to your server's public IP.
2. SSH into your server and install Nginx + Certbot:
   ```bash
   sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx rsync
   sudo mkdir -p /var/www/pauranicverse
   sudo chown -R $USER:$USER /var/www/pauranicverse
   ```
3. Copy `deploy/nginx-pauranicverse.conf` to `/etc/nginx/sites-available/pauranicverse`, replace `pauranicverse.yourdomain.com` with your real subdomain, and enable it:
   ```bash
   sudo ln -s /etc/nginx/sites-available/pauranicverse /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```
4. Enable free HTTPS SSL:
   ```bash
   sudo certbot --nginx -d pauranicverse.yourdomain.com
   ```

---

## 2. GitHub Repository Secrets

In GitHub: **Repository → Settings → Secrets and variables → Actions → New repository secret**:

| Secret Name | Example Value | Required |
| :--- | :--- | :--- |
| `SERVER_HOST` | `123.45.67.89` (or `server.yourdomain.com`) | Yes |
| `SERVER_USER` | `ubuntu` or `root` | Yes |
| `SERVER_PASSWORD` | Your SSH password (or use `SSH_PRIVATE_KEY` instead) | Yes (or key) |
| `SSH_PRIVATE_KEY` | Optional alternative to `SERVER_PASSWORD` | Optional |
| `DEPLOY_PATH` | `/var/www/pauranicverse` (defaults to `/var/www/pauranicverse` if omitted) | Optional |
| `SERVER_PORT` | `22` (only if using a non-standard SSH port) | Optional |

---

## 3. Trigger & Verify Live

* Push any change in `web-game/` to `main`, or go to **GitHub → Actions → Deploy Web Game to Server → Run workflow**.
* After the green check, open `https://pauranicverse.yourdomain.com` and verify `200 OK` on `/assets/models/Parrot.glb`, `/assets/hdri/sky_day.hdr`, and zero console errors.
