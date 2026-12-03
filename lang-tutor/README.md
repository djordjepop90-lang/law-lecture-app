# Lang Tutor — chat Mistral (DE / FR)

App web minimale pour pratiquer l'allemand et le français avec l'API Mistral.
Le serveur Node (TypeScript) appelle l'API via le SDK officiel
[`@mistralai/mistralai`](https://www.npmjs.com/package/@mistralai/mistralai)
avec le modèle `mistral-small-latest`. **La clé `MISTRAL_API_KEY` reste
uniquement côté serveur** : le navigateur n'y a jamais accès, il ne fait
qu'appeler `POST /api/chat`.

Conçu pour un profil « compréhension C1 (lecture/écoute), grammaire A2 » :
- mode **Conversation** : le tuteur parle à un vrai niveau C1 dans la langue
  choisie et corrige brièvement les fautes de grammaire (explications en
  anglais) ;
- mode **Grammaire** : petits exercices ciblés niveau A2, un à la fois.

## Installation

```bash
cd lang-tutor
cp .env.example .env        # puis remplacer par ta vraie clé
npm install
```

La clé peut aussi être fournie par l'environnement :

```bash
export MISTRAL_API_KEY="ta-cle"
```

## Lancer en local

```bash
npm run dev                 # http://localhost:3000 (rechargement à chaud)
```

Pour un run de production :

```bash
npm run build
npm start                   # sert dist/server.js sur http://localhost:3000
```

Le port se change avec `PORT=8080 npm run dev`.

## Structure

```
lang-tutor/
├── src/server.ts     # serveur HTTP + endpoint /api/chat (SDK Mistral, clé serveur)
├── public/           # interface de chat statique (HTML/CSS/JS vanilla)
├── .env.example      # modèle pour la clé API (ne pas committer .env)
└── README.md
```
