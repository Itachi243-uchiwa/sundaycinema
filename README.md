# Accueil 3D — Plan de salle

Plan de salle interactif en 3D (Next.js + React Three Fiber), avec import CSV
des inscrits, assignation des places, et synchronisation **Supabase en temps
réel** entre plusieurs appareils (deux tablettes voient les mêmes données
instantanément).

## Installation

### 1. Base de données Supabase

1. Ouvrez votre projet sur [supabase.com](https://supabase.com).
2. Allez dans **SQL Editor** → **New query**, collez le contenu de
   `supabase/schema.sql`, et exécutez-le. Cela crée les tables `guests`,
   `seats`, `regie_station`, active les policies RLS (accès ouvert, pensé
   pour un outil interne sans compte utilisateur) et active Realtime sur
   les trois tables.
3. Allez dans **Project Settings → API**, copiez votre **Project URL** et
   votre clé **anon public**.

### 2. Variables d'environnement

```bash
cp .env.local.example .env.local
```

Puis renseignez dans `.env.local` :

```
NEXT_PUBLIC_SUPABASE_URL=https://votre-projet.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=votre_cle_anon
```

⚠️ N'utilisez jamais la clé `service_role` ici — uniquement la clé `anon`,
conçue pour être exposée côté navigateur (la sécurité vient des policies
RLS, déjà définies dans `schema.sql`).

### 3. Lancer le projet

```bash
npm install
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000). L'indicateur en haut
à droite du header affiche l'état de connexion (en ligne / hors ligne).

## Utilisation — flux d'accueil

1. **Onglet DONNÉES** : importez le CSV billetterie (`nom_complet`,
   `type_billet`, `nombre_places`, `référence` optionnelle), ou ajoutez une
   personne sur place via « Ajouter une personne (walk-in) ».
2. **Onglet APPEL** : tapez un nom (recherche insensible aux accents et
   majuscules) → cliquez le résultat → l'app affiche le nombre de places à
   attribuer.
3. Cliquez les sièges correspondants sur le plan 3D (ils passent en
   orange) jusqu'à atteindre le bon nombre, puis **Valider** : les places
   passent en rouge (attribuées) et la personne passe « présente ».
   **Annuler** réinitialise la sélection en cours sans rien enregistrer.
4. Cliquer une place déjà attribuée (en dehors d'une session
   d'attribution) affiche qui y est assis, avec un bouton **Libérer cette
   place** pour corriger une erreur.
5. Les filtres **Tous / Présents / En attente** + le compteur dans le
   header permettent de faire l'appel en direct.
6. **Export** (onglet DONNÉES) télécharge un CSV avec qui était présent et
   le plan d'occupation.

Couleurs des sièges : **vert** = disponible, **orange** = sélectionné dans
la session en cours, **rouge** = attribué.

Tout est synchronisé via Supabase Realtime : plusieurs tablettes ouvertes
en même temps voient les changements des autres instantanément, et un
rafraîchissement de page ne perd aucune donnée.


## Modifier la disposition de la salle

Toute la géométrie (sièges, scène, climatisations, portes, annexes) est
définie dans `lib/roomLayout.ts`, en mètres. Modifiez les constantes
(`ROOM`, `STAGE`, `CLIM_UNITS`, etc.) ou la fonction `buildSeatLayout()`
pour ajuster l'agencement. Les positions des sièges sont calculées côté
client (pas stockées en base) ; seule l'**assignation** d'un invité à un
siège vit dans Supabase, via son `id` (ex: `"GL-12"`, `"R-3"`, `"S-1"`).

## Format CSV attendu (billetterie)

```csv
nom_complet,type_billet,nombre_places,reference
Jean Dupont,Standard,2,ABC123
Marie Curie,VIP,1,
```

Seule la colonne `nom_complet` (ou `nom`/`name`) est obligatoire. Les
en-têtes en français ou en anglais sont reconnus automatiquement. Si la
colonne `nombre_places` est absente, chaque personne reçoit 1 place par
défaut (avertissement affiché à l'import).

## Si vous avez déjà un ancien projet Supabase

Si vous avez déjà exécuté une version précédente de `schema.sql` (avec une
colonne `role`), exécutez `supabase/migration_v2.sql` une fois dans le SQL
Editor pour passer au nouveau schéma billetterie sans perdre vos données.

