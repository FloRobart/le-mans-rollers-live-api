# 24h du mans rollers result

# Table des matières

<details>
<summary>Expand contents</summary>

- [24h du mans rollers result](#24h-du-mans-rollers-result)
- [Table des matières](#table-des-matières)
- [Présentation](#présentation)
- [Technologies utilisées](#technologies-utilisées)
- [Installation](#installation)
- [Autheur](#autheur)
- [Report de bug et suggestions](#report-de-bug-et-suggestions)

</details>

# Présentation

API qui lit les données de chronométrage de RaceResult, les vérifie, les reformate et les expose dans un format propre. Elle se place devant le chronométrage sans rien y modifier : quel que soit le nombre de clients, RaceResult ne reçoit que deux requêtes par période de rafraîchissement.

## Sources de données

La source est choisie avec la variable `DATA_PROVIDER` :

| Valeur | Rôle |
| --- | --- |
| `mock` | Fichiers du dossier `datas` : résultats figés d'une épreuve terminée. |
| `replay` | Mêmes fichiers rejoués en temps réel : simule une course en cours pour tester le direct. |
| `raceresult` | Données en direct lues sur les serveurs RaceResult. |

## Routes

| Route | Rôle |
| --- | --- |
| `GET /event` | Épreuve, courses, heure du serveur et fraîcheur des données. |
| `GET /teams` | Classement, avec filtres, recherche et pagination. |
| `GET /teams/count` | Nombre d'équipes correspondant aux critères. |
| `GET /teams/laps` | Classement avec tous les tours (réponse lourde). |
| `GET /teams/{dossard}` | Une équipe avec tous ses tours. |
| `GET /favorites` | Favoris de l'utilisateur connecté. |
| `PUT /favorites/{dossard}` | Ajoute un favori. |
| `DELETE /favorites/{dossard}` | Retire un favori. |

La documentation Swagger est disponible sur `/api-docs` en environnement de développement.

# Technologies utilisées

24h rollers result est une application web développée avec les technologies suivantes :

- Langages :
  - [JavaScript (TypeScript)](https://developer.mozilla.org/fr/docs/Web/JavaScript)
  - [*HTML*](https://developer.mozilla.org/fr/docs/Web/HTML)
  - [*CSS*](https://developer.mozilla.org/fr/docs/Web/CSS)
- Frameworks et librairies :
  - [ExpressJS](https://www.npmjs.com/package/express)
  - [dotenv](https://www.npmjs.com/package/dotenv)
  - [strftime](https://www.npmjs.com/package/strftime)
  - [path](https://www.npmjs.com/package/path)
  - [node postgres](https://www.npmjs.com/package/pg)
- Base de données :
  - [PostgreSQL](https://www.postgresql.org/)
- Deployement :
  - [Docker](https://www.docker.com/)

# Installation

1. Copier `.env.example` vers `.env` et adapter les valeurs. Chaque variable y est décrite.
2. Installer les dépendances : `npm install`
3. Lancer le serveur de développement : `npm run dev`
4. Lancer les tests : `npm test`

La base de données PostgreSQL est facultative : elle sert uniquement à stocker les favoris des utilisateurs connectés, et sa table est créée au démarrage. Sans elle, toutes les autres routes fonctionnent.

# Autheur

24h rollers result est un projet open-source développé uniquement par [Floris Robart](https://florobart.github.io/)

# Report de bug et suggestions

Si vous découvrez une erreur, quelquelle soit, cela peut êgre une faute de frappe ou d'orthographe, une erreur de calcul, une erreur de conception, un bug qui empêche le bon fonctionnement de l'application, ou tout autre problème, Merci de me le signaler par mail à l'adresse [florobart.github@gmail.com](mailto:florobart.github@gmail.com). Toutes les erreurs, quelque soit leur nature ou leur importance, seront traitées le plus rapidement possible.

Si vous avez une une **suggestion**, une **idée**, une **amélioration**, ou une **demande de fonctionnalité**, merci de me la communiquer par mail à l'adresse [florobart.github@gmail.com](mailto:florobart.github@gmail.com). Toutes les suggestions, quelque soit leur nature ou leur importance, seront étudiées et prises en compte dans la mesure du possible.
