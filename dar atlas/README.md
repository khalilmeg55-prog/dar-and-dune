# Dar & Dune

Marketplace e-commerce pour artisans marocains vendant à l'international.
Site trilingue (français, anglais, arabe RTL), marge plateforme de 50 % ajoutée au prix artisan,
prix publics TTC avec TVA 20 % incluse, livraison internationale assurée par DHL, paiement sécurisé
via PayPal, Stripe ou ChariPay (ou mode démo sans clés).

## Fonctionnalités

- Catalogue : 9 catégories, 14 produits de démonstration, recherche par catégorie/ville.
- Fiches produit avec galerie, stock, prix public calculé automatiquement.
- Panier client persistant (localStorage) + validation serveur des prix et du stock.
- Commande : adresse internationale, livraison DHL sans estimation de frais en ligne, prix TTC avec TVA 20 % détaillée, paiement PayPal, Stripe, ChariPay ou simulé.
- Suivi de commande public (numéro court + e-mail) et facture PDF téléchargeable.
- E-mails transactionnels : confirmation de commande, expédition,
  réinitialisation de mot de passe (Resend si configuré, sinon fichier `.dev-emails.log` en développement).
- Espace artisan : tableau de bord, CRUD produits avec upload d'images, gestion de la boutique,
  changement de mot de passe, suivi des commandes reçues, onboarding Stripe Connect et reversements.
- Espace admin : volume d'affaires, marge plateforme, commandes avec transporteur/suivi.
- Authentification par e-mail/mot de passe (bcrypt + JWT en cookie httpOnly), rôles client / artisan / admin.
- Inscription immédiate sans e-mail de confirmation : le compte est créé et la session ouverte dès
  l'envoi du formulaire (client redirigé vers l'accueil, artisan vers son tableau de bord).
- Mot de passe oublié : lien signé à usage unique (hash SHA-256 en base, expiration 1 heure).
- 3 langues avec dictionnaires typés et bascule FR / EN / AR (RTL complet).
- E2E Playwright (Edge) couvrant achat, paiement démo, e-mails, facture, suivi, reset et admin.
- Déploiement prêt : Dockerfile multi-étapes, docker-compose (volumes SQLite/uploads), Caddy HTTPS.
- Paiement international via PayPal et carte, ou ChariPay en dirhams pour le Maroc.

## Stack

Next.js 15 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS 3,
Prisma 6 + SQLite, jose, bcryptjs, PayPal REST, Stripe, lucide-react. Tests : playwright-core (canal Edge local).

## Démarrage rapide

Prérequis : Node.js 20+ (testé avec Node 24) et npm.

> Sous Windows PowerShell, utilisez `npm.cmd` (l'exécution du script `npm.ps1` est bloquée
> par la policy par défaut).

```powershell
npm.cmd install
Copy-Item .env.example .env
npm.cmd run db:push
npm.cmd run db:seed
npm.cmd run dev
```

Si npm 11 bloque les scripts d'installation, autoriser Prisma/esbuild puis relancer :

```powershell
npm.cmd install-scripts approve @prisma/client @prisma/engines esbuild prisma
```

Ouvrir http://localhost:3000 (redirection automatique vers `/fr`).

> `db:seed` réinitialise entièrement la base locale. Ne le lancez pas sur une base contenant de
> vraies commandes ou de vrais comptes sans sauvegarde.

Production locale :

```powershell
npm.cmd run build
npm.cmd run start
```

Variables de `.env` :

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | SQLite, `file:./dev.db` par défaut |
| `AUTH_SECRET` | Secret de signature JWT et des liens de facture — **32 caractères minimum, obligatoire en production** |
| `NEXT_PUBLIC_SITE_URL` | URL publique du site (liens dans les e-mails issus des webhooks) |
| `RESEND_API_KEY` | Clé Resend ; vide = e-mails écrits dans `.dev-emails.log` |
| `EMAIL_FROM` | Expéditeur, ex. `Dar & Dune <contact@dardune.com>` |
| `DOMAIN` | Domaine public servi par Caddy (production), ex. `dardune.com` |
| `ACME_EMAIL` | E-mail Let's Encrypt pour le certificat HTTPS automatique |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Compte administrateur créé par le seed |
| `SEED_DEMO_PASSWORD` | Mot de passe commun des comptes client/artisans en production (12 caractères minimum) |
| `PAYPAL_CLIENT_ID` | Client ID de l'application REST PayPal ; avec le secret = paiement PayPal (prioritaire) |
| `PAYPAL_CLIENT_SECRET` | Secret de l'application REST PayPal |
| `PAYPAL_MODE` | `sandbox` ou `live` |
| `PAYPAL_WEBHOOK_ID` | ID du webhook PayPal pour vérifier les notifications |
| `CHARIPAY_API_KEY` | Clé API ChariPay ; renseignée = paiement ChariPay (fallback, HTTPS requis) |
| `CHARIPAY_WEBHOOK_SECRET` | Secret de signature du webhook ChariPay (`X-CHARI-SIGNATURE`) |
| `CHARIPAY_BASE_URL` | API ChariPay, `https://api-psp.charipay.ma` par défaut |
| `STRIPE_SECRET_KEY` | Renseignée = Stripe réel (fallback après PayPal et ChariPay) |
| `STRIPE_WEBHOOK_SECRET` | Secret du webhook Stripe (`stripe listen`) |
| `STRIPE_CONNECT_COUNTRY` | Pays des comptes Express artisans (`FR` par défaut) |

Les visuels produits sont des SVG générés ; pour les régénérer : `npm.cmd run images`.

## Comptes de démonstration

| Rôle | E-mail | Mot de passe |
| --- | --- | --- |
| Admin | `admin@dardune.com` | `Admin123!` |
| Client | `client@dardune.com` | `Client123!` |
| Artisan | `fatima@dardune.com` (Zellige & Co) | `Artisan123!` |

Autres artisans : `youssef@dardune.com`, `khadija@dardune.com`, `omar@dardune.com`,
`amina@dardune.com`, `hamza@dardune.com` — même mot de passe `Artisan123!`.

Ces mots de passe ne valent qu'en développement. En production, le seed exige
`SEED_ADMIN_PASSWORD` et `SEED_DEMO_PASSWORD` et refuse de s'exécuter sans `SEED_RESET=true` :
il **efface toutes les données existantes**. Ne le relancez jamais sur une base contenant de vraies
commandes sans sauvegarde préalable.

Les nouvelles inscriptions sont actives immédiatement, sans e-mail de confirmation.

## Paiement

Le fournisseur est choisi dans cet ordre : PayPal > ChariPay > Stripe > démo.

### PayPal (recommandé)

1. Utiliser un **compte PayPal professionnel** et créer une application REST dans le
   [PayPal Developer Dashboard](https://developer.paypal.com/dashboard/applications).
2. Renseigner `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` et `PAYPAL_MODE` (`sandbox` ou `live`).
3. Déclarer le webhook vers `https://votre-domaine/api/paypal/webhook` avec les événements
   `CHECKOUT.ORDER.COMPLETED`, `PAYMENT.CAPTURE.COMPLETED` et `PAYMENT.CAPTURE.DENIED`,
   puis copier l'ID du webhook dans `PAYPAL_WEBHOOK_ID`.
4. Redémarrer l'application. En sandbox, utiliser un compte acheteur de test PayPal.

Le montant est débité en **euros (EUR)**, devise du catalogue. Le retour après approbation passe par
`/api/paypal/return`, qui capture le paiement côté serveur et vérifie le montant avant de marquer la
commande `PAID`. Le webhook vérifie la signature auprès de PayPal et sert de secours si le navigateur
ferme avant le retour. Les IDs PayPal sont conservés dans `Order.paypalOrderId` et
`Order.paypalCaptureId`.

Le compte PayPal de la plateforme encaisse la totalité du paiement. Les gains artisans sont enregistrés
en `Payout` avec le provider `PAYPAL` et le statut `PENDING` : ils doivent être réglés manuellement
depuis le solde PayPal (pas de split automatique dans cette intégration).

### Mode démo (par défaut)

Sans PayPal, ChariPay ni Stripe configuré, le checkout crée la commande puis redirige vers
`/[locale]/commande/demo/[orderId]`. Le bouton « Simuler le paiement » appelle
`/api/checkout/demo-pay`, marque la commande `PAID` et décrémente le stock.

### ChariPay (Maroc)

1. Renseigner `CHARIPAY_API_KEY` et `CHARIPAY_WEBHOOK_SECRET` dans `.env`.
2. Servir le site en HTTPS (`NEXT_PUBLIC_SITE_URL` doit être l'URL publique) : ChariPay refuse
   les origines non HTTPS (`HTTPS_REQUIRED`).
3. Déclarer le webhook vers `https://votre-domaine/api/charipay/webhook` avec les événements
   `payment.succeeded`, `payment.failed` et `order.paid`, puis redémarrer.

La route vérifie `X-CHARI-SIGNATURE` (HMAC-SHA256 hexadécimal de `${timestamp}.${corps brut}`)
et `X-CHARI-TIMESTAMP`, puis déduplique via `Chari-Event-Id` (table `WebhookEvent`). Un paiement
réussi marque la commande `PAID`, décrémente le stock et crée les reversements (`Payout`) vers
les wallets ChariPay des artisans ; les montants sont convertis EUR → MAD (`MAD_PER_EUR`).

### Mode Stripe réel

1. Renseigner `STRIPE_SECRET_KEY` (`sk_test_...` ou `sk_live_...`) dans `.env`.
2. Redémarrer le serveur.
3. Écouter les webhooks en développement :

```powershell
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

4. Copier le secret `whsec_...` affiché dans `STRIPE_WEBHOOK_SECRET`, redémarrer.
5. Carte de test : `4242 4242 4242 4242`, date future, CVC quelconque.

La commande est marquée payée et le stock décrémenté dans une transaction Prisma à la réception
de `checkout.session.completed` (voir `src/lib/orders.ts`). L'e-mail de confirmation est envoyé
après la transaction ; si le compte Stripe de l'artisan est validé, les reversements Connect sont
créés dans la foulée (voir ci-dessous).

### Reversements Stripe Connect

Chaque artisan configure ses paiements depuis `/[locale]/tableau-de-bord/paiements` :
création d'un compte **Express** dans `STRIPE_CONNECT_COUNTRY`, puis onboarding Stripe.
Le retour d'onboarding (`/api/stripe/connect/return`) et le webhook `account.updated`
mettent à jour `stripeOnboarded`.

Après chaque commande payée, `syncPayouts` crée un `Payout` par artisan
(montant = somme des `artisanNetCents × quantité`) et exécute un transfert Stripe
(`transfer_group = order.id`, clé d'idempotence `transfer_<orderId>_<artisanId>`).
Les transferts ne partent que si le compte artisan est validé ; sinon ils sont rejoués au retour
d'onboarding ou via `account.updated`.

Événements webhook à activer : `checkout.session.completed`, `checkout.session.expired`,
et `account.updated` (événements Connect). Le compte plateforme doit avoir Connect activé.
En test, utiliser `stripe listen --forward-to localhost:3000/api/stripe/webhook` et les comptes
de test Express.

## E-mails transactionnels

Sans `RESEND_API_KEY`, chaque e-mail est ajouté à `.dev-emails.log` (à la racine) et un résumé
est écrit dans les logs serveur : pratique pour tester les liens de réinitialisation.
Avec Resend, renseigner `RESEND_API_KEY` et `EMAIL_FROM` (domaine vérifié). Les e-mails envoyés
depuis les webhooks utilisent `NEXT_PUBLIC_SITE_URL` pour construire les liens.

## Suivi et facture

- Page `/[locale]/commande/suivi` : numéro de commande (8 derniers caractères) + e-mail.
- L'admin peut saisir transporteur, numéro de suivi et URL ; le passage au statut `SHIPPED`
  horodate `shippedAt` et envoie l'e-mail d'expédition.
- Facture PDF : `/api/invoice/[orderId]?token=...`, token HMAC dérivé de `AUTH_SECRET`
  (stable, sans stockage). Accessible depuis la page de remerciement et le suivi.

## Commission et prix

- `Product.priceCents` stocke le **prix net artisan**.
- Prix public affiché = `priceCents × 1.5` (`COMMISSION_RATE` dans `src/lib/money.ts`).
  La marge plateforme représente donc 33 % du prix public, et l'artisan ~67 %.
- `OrderItem` conserve `artisanNetCents` et `unitPriceCents` (prix public TTC) pour la comptabilité.
- La TVA de 20 % est incluse dans les prix publics : `Total HT = TTC ÷ 1,20`, puis `TVA = TTC − HT`.
  Les récapitulatifs, e-mails et factures PDF détaillent le HT, la TVA et le TTC.
- La marge plateforme est calculée sur le prix public HT (hors TVA).
- La livraison DHL est traitée hors ligne et n'entre pas dans la commission plateforme.

## Livraison

Livraison internationale assurée par DHL. Aucun tarif de livraison n'est estimé ni ajouté au total
en ligne ; les éventuels frais DHL sont traités hors ligne. Les commandes historiques conservent
leur montant `Order.shippingCents`, et la table `ShippingZone` reste disponible pour compatibilité
mais n'est plus utilisée par le checkout ni par l'administration.

## Langues

Dictionnaires dans `src/lib/i18n/dictionaries.ts` (FR = source de typage, EN et AR doivent
exposer les mêmes clés). Le middleware détecte/préfixe la locale et injecte l'en-tête `x-locale`
utilisé par le layout racine pour `lang`/`dir`.

## Structure

```
prisma/            schéma, seed, base SQLite
public/images/     visuels produits générés
public/uploads/    images produits uploadées
scripts/           génération d'images, test E2E
deploy/            exemple de configuration nginx
src/app/[locale]/  pages publiques, espace artisan, admin, API
src/components/    UI réutilisable (header, panier, formulaires…)
src/lib/           auth, Prisma, i18n, prix, livraison, e-mails, factures, actions serveur
```

## Accès depuis un autre réseau (tunnel temporaire)

Pour montrer/tester le site depuis un autre Wi-Fi ou un téléphone en 4G, exposer le serveur local
via un tunnel Cloudflare (aucun compte requis) :

```powershell
cloudflared tunnel --url http://localhost:3000 --protocol http2
```

L'URL `https://....trycloudflare.com` s'affiche dans la sortie. Elle change à chaque lancement et
reste valable tant que le processus tourne. Si `cloudflared` n'est pas installé :
`winget install Cloudflare.cloudflared` ou téléchargement sur
https://github.com/cloudflare/cloudflared/releases.

> Le tunnel est public : toute personne ayant l'URL peut se connecter avec les comptes de démo,
> y compris l'admin. À réserver aux démonstrations et à arrêter après usage.

## Tests E2E

Prérequis : serveur démarré sur `http://localhost:3000` et Microsoft Edge installé
(le test lance `chromium` avec `channel: 'msedge'`, aucun téléchargement de navigateur).

```powershell
npm.cmd run test:e2e
```

Le scénario de paiement utilise le mode démo. Avec des clés PayPal dans `.env`, démarrer une
instance de test sans `PAYPAL_CLIENT_ID` ni `PAYPAL_CLIENT_SECRET` avant de lancer l'E2E.

Pour tester l'URL publique d'un tunnel (DNS local parfois bloqué), pointer le test vers l'URL
et fournir l'IP résolue via DNS public :

```powershell
$env:E2E_BASE_URL='https://xxx.trycloudflare.com'
$env:E2E_RESOLVE_IP='104.16.230.132'
$env:E2E_TIMEOUT='45000'
npm.cmd run test:e2e
```

Le script réinitialise le stock du produit testé et supprime ses données (produit, image,
commande, comptes de test) à la fin. Il vérifie notamment :

- rendu FR/EN et arabe RTL, header sticky, menu mobile, endpoint de santé ;
- panier, checkout, prix TTC avec TVA 20 %, paiement démo, commande `PAID` en base ;
- e-mail de confirmation dans `.dev-emails.log`, facture PDF téléchargée et valide ;
- suivi de commande avant et après expédition (transporteur + numéro) ;
- connexion artisan, création produit avec upload d'image et marge ×1.5 ;
- inscription client et artisan sans vérification e-mail : compte actif et connexion immédiate ;
  slug boutique unique, mise à jour de la boutique, changement de mot de passe (hash vérifié) ;
- réinitialisation du mot de passe par e-mail (lien envoyé, hash mis à jour, reconnexion) ;
- page paiements en mode démo ;
- connexion admin, statut + suivi de commande DHL, e-mail d'expédition.

## Déploiement

### Héberger depuis ce PC (tunnel Cloudflare)

`tools/cloudflared.exe` est fourni. Le script démarre un tunnel rapide, met à jour
`NEXT_PUBLIC_SITE_URL` dans `.env` avec l'URL publique, puis lance `next start` :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\start-host.ps1
```

Ou double-cliquer sur `tools\start-host.cmd`. L'URL `https://*.trycloudflare.com` s'affiche
à la fin et reste valable tant que le processus tourne ; elle change à chaque redémarrage
(le script met alors `.env` à jour et redémarre le serveur). Pour arrêter :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\stop-host.ps1
```

Pour maintenir le lien en vie, lancer le watchdog (vérifie toutes les 60 s, relance
serveur/tunnel si besoin et met à jour `lien-public.txt` ainsi que
`dar-and-dune-lien-public.txt` sur le Bureau) :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\watch-host.ps1
```

Pour un domaine stable, créer un tunnel nommé (`cloudflared tunnel login`,
`cloudflared tunnel create dardune`, `cloudflared tunnel route dns ...`) et lancer
`cloudflared tunnel run` avec la même URL dans `NEXT_PUBLIC_SITE_URL`.

### Lancement officiel : VPS + domaine (recommandé)

Prérequis : un nom de domaine (ex. `dardune.com`) et un VPS Ubuntu 24.04 (2 Go de RAM minimum).

1. Chez le registrar/DNS, supprimer le parking/la redirection GoDaddy, puis créer un
   enregistrement `A` pour `@` et `www` vers l'IP du VPS (désactiver le proxy Cloudflare pendant
   la création du certificat). Vérifier aussi que le pare-feu du fournisseur autorise 22, 80 et 443.
2. Sur le PC, créer l'archive sans secrets ni données locales :
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File deploy\package-for-vps.ps1
   scp dar-and-dune-site.tar.gz root@IP_DU_VPS:/root/
   ```
3. Sur le VPS :
   ```bash
   mkdir -p /opt/dar-and-dune
   tar -xzf /root/dar-and-dune-site.tar.gz -C /opt/dar-and-dune
   chmod -R u+rwX,go-w /opt/dar-and-dune
   cd /opt/dar-and-dune
   sudo bash deploy/install-vps.sh
   cp .env.production.example .env
   nano .env   # DOMAIN, ACME_EMAIL, AUTH_SECRET, PAYPAL_*, SEED_ADMIN_PASSWORD, SEED_DEMO_PASSWORD
   chmod 600 .env
   docker compose -f docker-compose.prod.yml up -d --build --wait
   docker compose -f docker-compose.prod.yml exec -T -e SEED_RESET=true app npx tsx prisma/seed.ts
   ```
   `--wait` attend que l'application soit saine avant le seed. Caddy obtient automatiquement le
   certificat HTTPS du domaine principal et redirige `www` vers celui-ci. Vérifier :
   `https://VOTRE_DOMAINE/api/health` → `{"ok":true,"service":"dar-and-dune"}`.
4. Pour donner un mot de passe distinct à certains comptes :
   ```bash
   docker compose -f docker-compose.prod.yml exec -T app npx tsx prisma/set-password.ts admin@dardune.com 'MotDePasseFort!'
   docker compose -f docker-compose.prod.yml exec -T app npx tsx prisma/set-password.ts fatima@dardune.com 'AutreMotDePasse!'
   ```
5. Sauvegarde des données (arrêt bref de l'app pour une copie SQLite cohérente) :
   ```bash
   docker compose -f docker-compose.prod.yml stop app
   docker run --rm -v dardune-db:/data -v "$PWD":/backup alpine tar czf /backup/backup-$(date +%F-%H%M).tgz /data
   docker compose -f docker-compose.prod.yml start app
   ```
   Les uploads sont dans le volume `dardune-uploads` : répéter la commande `docker run` avec
   `-v dardune-uploads:/data` et un nom de fichier `uploads-...tgz`.

Persistance : base SQLite `dardune-db` (`/data/dardune.db`), uploads `dardune-uploads`,
certificats `caddy-data`. `prisma db push` est exécuté au démarrage du conteneur. Le reverse proxy
et le TLS sont gérés par `deploy/Caddyfile`. Pour plusieurs instances ou une charge réelle,
basculer sur PostgreSQL (changer `provider` dans `prisma/schema.prisma` et `DATABASE_URL`).

### PayPal en production

1. Créer une application REST PayPal en mode **Live** et renseigner `PAYPAL_CLIENT_ID`,
   `PAYPAL_CLIENT_SECRET`, `PAYPAL_MODE=live`.
2. Créer le webhook vers `https://votre-domaine/api/paypal/webhook` avec
   `CHECKOUT.ORDER.COMPLETED`, `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.DENIED`,
   puis renseigner `PAYPAL_WEBHOOK_ID`.
3. Vérifier que `NEXT_PUBLIC_SITE_URL` est bien en HTTPS et faire un achat test avant ouverture.

### Stripe en production

1. Clés live dans `.env`, URL publique HTTPS dans `NEXT_PUBLIC_SITE_URL`.
2. Créer le webhook Stripe vers `https://votre-domaine/api/stripe/webhook` avec les événements
   listés plus haut ; copier le secret dans `STRIPE_WEBHOOK_SECRET`.
3. Activer Connect sur la plateforme et vérifier que `STRIPE_CONNECT_COUNTRY` est éligible.

## Limites connues / roadmap

- SQLite : adapté à une instance unique ; passer à PostgreSQL pour scaler.
- **Uploads** : disque local (`public/uploads`) — utiliser S3/R2 en production multi-instances.
- E-mails/Connect : code prêt mais non exécuté sans clés Resend/Stripe réelles.
- PayPal : encaissement central uniquement ; les reversements artisans sont enregistrés `PENDING`
  et doivent être réglés manuellement.
- Facture PDF informative (pas de TVA ni numérotation fiscale).
- Pas de rate limiting, de révocation de session JWT ni de vérification du domaine expéditeur
  au-delà de la configuration Resend.
- `AUTH_SECRET` est obligatoire en production (vérifié au démarrage) ; restreindre l'accès à
  `/admin` avant mise en ligne.
