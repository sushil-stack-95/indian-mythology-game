# Custom Server + Domain Deployment Guide (GitHub Actions CI/CD)

Yes — [deploy-web-game.yml](../.github/workflows/deploy-web-game.yml) automates **Test → Production Build → Rsync Deploy to Your Server** on every push to `main`.

---

## 1. One-Time Server Setup (Ubuntu / Debian VPS)

1. Point your domain's DNS **`A` record** (`yourdomain.com` & `www.yourdomain.com`) to your server's public IP.
2. SSH into your server and install Nginx + Certbot:
   ```bash
   sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx rsync
   sudo mkdir -p /var/www/jatayu-game
   sudo chown -R $USER:$USER /var/www/jatayu-game
   ```
3. Copy `deploy/nginx-jatayu.conf` to `/etc/nginx/sites-available/jatayu-game`, replace `yourdomain.com` with your real domain, and enable it:
   ```bash
   sudo ln -s /etc/nginx/sites-available/jatayu-game /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```
4. Enable free HTTPS SSL:
   ```bash
   sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
   ```

---

## 2. Create Deploy SSH Key (On Server or Local)

Generate a dedicated key pair for GitHub Actions (do NOT commit the private key anywhere):
```bash
ssh-keygen -t ed25519 -C "github-actions-jatayu-deploy" -f ~/.ssh/jatayu_deploy -N ""
cat ~/.ssh/jatayu_deploy.pub >> ~/.ssh/authorized_keys
cat ~/.ssh/jatayu_deploy   # Copy this private key into GitHub Secret: SSH_PRIVATE_KEY
```

---

## 3. Add GitHub Repository Secrets

In GitHub: **Repository → Settings → Secrets and variables → Actions → New repository secret**:

| Secret Name | Example Value | Required |
| :--- | :--- | :--- |
| `SERVER_HOST` | `123.45.67.89` (or `server.yourdomain.com`) | Yes |
| `SERVER_USER` | `ubuntu` or `root` | Yes |
| `SERVER_PASSWORD` | Your SSH password (or use `SSH_PRIVATE_KEY` instead) | Yes (or key) |
| `SSH_PRIVATE_KEY` | Optional alternative to `SERVER_PASSWORD` | Optional |
| `DEPLOY_PATH` | `/var/www/jatayu-game` (defaults to `/var/www/jatayu-game` if omitted) | Optional |
| `SERVER_PORT` | `22` (only if using a non-standard SSH port) | Optional |

---

## 4. Trigger & Verify Live

* Push any change in `web-game/` to `main`, or go to **GitHub → Actions → Deploy Web Game to Server → Run workflow**.
* After the green check, open `https://yourdomain.com` and verify `200 OK` on `/assets/models/Parrot.glb`, `/assets/hdri/sky_day.hdr`, and zero console errors.
