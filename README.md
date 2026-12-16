# GoodFood Web

Application web client de GoodFood (React 19, TypeScript, Vite).

## Lancement

La pile back doit tourner (Kong sur `http://localhost:8000`).

```powershell
npm install
npm run dev
```

L'application est servie sur `http://localhost:5174`. Les appels `/auth`, `/catalogue`,
`/order`, `/delivery` et `/reporting` sont relayés vers Kong par le proxy Vite
(`VITE_API_PROXY_TARGET`, voir `.env.example`).

Le lien de réinitialisation du mot de passe est construit par le service Auth
(`PasswordReset__FrontendUrl`) : il doit pointer sur
`http://localhost:5174/reinitialiser-mot-de-passe`.

## Contrôles

```powershell
npm run lint
npm run format:check
npm run typecheck
npm run test
npm run build
```

## Parcours compte (SCRUM-112)

| Page                 | Adresse                                                  |
| -------------------- | -------------------------------------------------------- |
| Connexion            | `/connexion`                                             |
| Inscription          | `/inscription`                                           |
| Mot de passe oublié  | `/mot-de-passe-oublie`                                   |
| Nouveau mot de passe | `/reinitialiser-mot-de-passe`                            |
| Profil               | `/profil`, `/profil/informations`, `/profil/preferences` |

Les préférences sont conservées dans le navigateur.

### Modification du profil : route attendue du service Auth

Le front est prêt, mais la route n'existe pas encore. En attendant, l'enregistrement affiche
« La modification du profil n'est pas encore disponible ».

`PATCH /auth/api/auth/me`, avec `Authorization: Bearer <jeton>` :

```json
{ "firstName": "Léa", "lastName": "Bernard", "email": "lea@example.test" }
```

| Réponse        | Cas                                                                       |
| -------------- | ------------------------------------------------------------------------- |
| `200` ou `204` | profil mis à jour ; le front renouvelle la session pour relire les claims |
| `400`          | champs invalides (`ValidationProblemDetails`)                             |
| `401`          | jeton absent ou expiré                                                    |
| `409`          | adresse e-mail déjà utilisée (`ProblemDetails`)                           |

Le service Auth doit vérifier le jeton lui-même : Kong ne le contrôle pas sur ces routes.

## Catalogue et panier (SCRUM-113)

| Page             | Adresse                               |
| ---------------- | ------------------------------------- |
| Restaurants      | `/restaurants`                        |
| Carte            | `/restaurants/:slug`                  |
| Détail d’un plat | `/restaurants/:slug/plats/:productId` |
| Panier           | `/panier`                             |

Les restaurants et les plats sont lus sur l’API Catalogue. Le panier est conservé par l’API
Commande : il est partagé entre les appareils d’un même client et limité à un restaurant.
La validation de la commande relève de SCRUM-114.
