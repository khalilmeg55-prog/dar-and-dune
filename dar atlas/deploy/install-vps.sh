#!/usr/bin/env bash
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Lancez ce script avec sudo : sudo bash deploy/install-vps.sh"
  exit 1
fi

echo "==> Mise à jour du système"
apt-get update
apt-get install -y ca-certificates curl git ufw

echo "==> Swap 2 Go (utile pour le build sur les petits VPS)"
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> Installation de Docker"
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

echo "==> Pare-feu (SSH, HTTP, HTTPS)"
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

systemctl enable --now docker

echo ""
echo "OK. Prochaine étape :"
echo "  cp .env.production.example .env"
echo "  nano .env   # DOMAIN, ACME_EMAIL, AUTH_SECRET, SEED_ADMIN_PASSWORD, SEED_DEMO_PASSWORD"
echo "  chmod 600 .env"
echo "  docker compose -f docker-compose.prod.yml up -d --build --wait"
echo "  docker compose -f docker-compose.prod.yml exec -T -e SEED_RESET=true app npx tsx prisma/seed.ts"
