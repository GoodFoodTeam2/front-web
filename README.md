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
npm run test:coverage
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

## Commande, paiement et suivi (SCRUM-114, SCRUM-115)

| Page            | Adresse                        |
| --------------- | ------------------------------ |
| Commande        | `/commande`                    |
| Paiement        | `/commandes/:orderId/paiement` |
| Suivi et détail | `/commandes/:orderId`          |
| Historique      | `/commandes`                   |

Le paiement par carte utilise Stripe Elements : renseigner `VITE_STRIPE_PUBLISHABLE_KEY`.

La pile locale simule le prestataire (`PAYMENT_PROVIDER=fake`). La page de paiement attend
alors la confirmation, à envoyer avec l'identifiant qu'elle affiche en développement :

```powershell
docker exec goodfood-local-order-1 npm run payment:simulate -- --payment <fake_pi_…> --url http://localhost:3000/v1/payments/webhook
```

Ajouter `--result refused` pour simuler un refus.

Le suivi est actualisé toutes les 10 secondes. Quand la livraison est en cours, une carte
(Leaflet, fonds OpenStreetMap, `VITE_MAP_TILE_URL` pour en changer) montre le restaurant,
l'adresse de livraison et la position du livreur, relue toutes les 5 secondes.

Les coordonnées de l'adresse sont demandées à Nominatim (OpenStreetMap) par le bouton
« Localiser l'adresse de livraison » ou, à défaut, à la validation de la commande (`VITE_GEOCODING_URL` pour changer de géocodeur). Sans réponse sous 3 secondes ou sans
résultat, la commande part sans coordonnées et la carte s'affiche sans destination.
