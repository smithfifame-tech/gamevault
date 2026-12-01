# GAMEVAULT — boutique premium de jeux vidéo numériques

Boutique e-commerce complète : catalogue, fiches produits, panier, checkout, paiement **SaaSPay** (avec mode test intégral),
confirmation serveur des paiements, **livraison numérique automatique** (clés chiffrées, téléchargements temporaires),
espace client, e-mails transactionnels et tableau de bord administrateur.

## Pile technique

| Élément | Choix |
|---|---|
| Frontend + API | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS |
| Base de données | PostgreSQL (Supabase), schéma isolé `gamevault`, rôle applicatif dédié `gamevault_app` (droits limités au schéma) |
| Paiement | SaaSPay : session hébergée, webhook signé HMAC-SHA256, relecture systématique de la transaction par l'API |
| Livraison | Clés AES-256-GCM, attribution verrouillée (`FOR UPDATE SKIP LOCKED`), fichiers en base servis par liens à usage unique |
| E-mails | Resend ou SMTP (Nodemailer), tous journalisés (`email_logs`) |
| Hébergement | Vercel (région Paris `cdg1`) |

## Parcours de paiement (sécurité)

1. Le serveur recalcule tout le panier (prix, promotions réelles, stock, code promo) et crée la commande **En attente de paiement**.
2. Une transaction est ouverte chez SaaSPay (clé d'idempotence, réutilisation d'une session ouverte : pas de double paiement).
3. Le retour du client sur le site **ne valide jamais** un paiement : la page interroge l'API SaaSPay ; le webhook signé fait de même.
4. La commande passe **Payée** uniquement si statut, montant, devise et référence concordent — dans une transaction SQL.
5. La livraison s'exécute dans la même transaction : une clé ne peut être attribuée qu'une fois ; un rejeu ne relivre rien ;
   un paiement en double est signalé pour remboursement. En cas de rupture, la ligne passe « en attente de stock »
   et est livrée automatiquement dès que l'administrateur ajoute des clés.

## Mode test

Sans `SASPAY_SECRET_KEY` + `SASPAY_WEBHOOK_SECRET`, la boutique fonctionne en **mode test** (bandeau visible partout) :
une passerelle simulée émet des webhooks **signés** traités exactement comme les vrais, et seules des **clés de test**
(fictives, générées au premier build) sont délivrées. Les clés de test ne sont jamais vendues en mode réel.

## Activer SaaSPay

1. Dans app.saspay.me, créez un webhook vers `https://VOTRE-DOMAINE/api/webhooks/saspay` (événement `transaction.success`)
   et copiez le `signing_secret` (affiché une seule fois).
2. Variables Vercel : `SASPAY_ENVIRONMENT` (`sandbox` puis `live`), `SASPAY_SECRET_KEY` (`sk_test_…` / `sk_live_…`),
   `SASPAY_WEBHOOK_SECRET`. Redéployez. *Administration → Paramètres* affiche l'état.
3. Devise : SaaSPay accepte notamment XOF (devise par défaut de la boutique).
4. Ajoutez des **clés réelles** autorisées dans chaque produit (*Administration → Produits → Stock de licences*).

## Droits de distribution

Le catalogue fourni est une **démonstration** (prix et stocks fictifs, fiches marquées « démo »). GAMEVAULT ne distribue aucun
fichier protégé : les jeux sont vendus sous forme de clés/licences officielles obtenues auprès d'éditeurs ou distributeurs
autorisés. Le téléversement de fichiers exige que l'administrateur certifie détenir les droits de distribution.
Les visuels d'illustration proviennent d'Unsplash ; remplacez-les par les visuels officiels fournis dans un cadre autorisé.

## Structure

```
db/migrations/     001_schema.sql (tables, index, contraintes) · 002_seed.sql (catalogue de démo, réglages, textes légaux)
scripts/           migrate.mjs (au build : migrations, admin initial, clés de test) · patch-postgres.mjs
src/lib/           payments (SaaSPay + test) · delivery · orders · catalog · vault (chiffrement) · auth · emails · mailer · security
src/app/(site)/    boutique publique, espace client, paiement, pages légales
src/app/admin/     tableau de bord, produits, clés, fichiers, commandes, clients, promos, avis, support, e-mails, paramètres
src/app/api/       API (panier, checkout, paiement, webhooks, téléchargements, authentification, administration)
```

## Installation locale

```bash
npm install
cp .env.example .env.local      # DATABASE_URL, AUTH_SECRET, LICENSE_ENCRYPTION_KEY
psql "$DATABASE_URL_OWNER" -f db/migrations/001_schema.sql   # avec un rôle propriétaire
npm run db:migrate               # données de démo, admin initial, clés de test
npm run dev
```

## Sécurité

Requêtes paramétrées (postgres.js), validation Zod, CSRF (double soumission + contrôle d'origine), cookies `httpOnly`
`SameSite`, sessions JWT signées, bcrypt (coût 12), limitation des tentatives (connexion, inscription, réinitialisation,
support, newsletter), rôles et routes protégées (middleware + contrôle serveur), mot de passe admin initial à changer,
journal d'activité, en-têtes de sécurité (HSTS, X-Frame-Options, nosniff), clés secrètes uniquement côté serveur,
fichiers jamais exposés par un chemin public, journal des téléchargements.
