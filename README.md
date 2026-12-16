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

Limites actuelles de l'API Auth : le profil n'est pas modifiable (lecture depuis le jeton) et
les préférences sont conservées dans le navigateur.
