# 24h du mans rollers result

# Table des matières

<details>
<summary>Expand contents</summary>

- [24h du mans rollers result](#24h-du-mans-rollers-result)
- [Table des matières](#table-des-matières)
- [Présentation](#présentation)
- [Technologies utilisées](#technologies-utilisées)
- [Installation](#installation)
- [Base de données et historique](#base-de-données-et-historique)
- [Autheur](#autheur)
- [Report de bug et suggestions](#report-de-bug-et-suggestions)

</details>

# Présentation

API qui lit les données de chronométrage de RaceResult, les vérifie, les reformate et les expose dans un format propre. Elle se place devant le chronométrage sans rien y modifier : quel que soit le nombre de clients, RaceResult ne reçoit que deux requêtes par période de rafraîchissement.

Les résultats sont enregistrés dans une base de données, année par année : l'édition en cours est lue en direct sur RaceResult (ou dans la base si RaceResult ne répond pas), les éditions passées sont lues dans la base.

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
| `GET /editions` | Éditions consultables, la plus récente en premier. |
| `GET /event` | Épreuve, courses, heure du serveur et fraîcheur des données. |
| `GET /teams` | Classement, avec filtres, recherche et pagination. |
| `GET /teams/count` | Nombre d'équipes correspondant aux critères. |
| `GET /teams/laps` | Classement avec tous les tours (réponse lourde). |
| `GET /teams/{dossard}` | Une équipe avec tous ses tours. |
| `GET /favorites` | Favoris de l'utilisateur connecté. |
| `PUT /favorites/{dossard}` | Ajoute un favori. |
| `DELETE /favorites/{dossard}` | Retire un favori. |

Les routes `/event` et `/teams` acceptent le paramètre `year` (exemple : `/teams?year=2025`). Sans lui, elles renvoient l'édition en direct. Une année sans résultat enregistré renvoie une erreur 404.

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

La base de données PostgreSQL est facultative : sans elle (`DB_HOST` vide), l'édition en direct reste disponible, seuls les favoris et les éditions passées sont désactivés.

## Avec la base de données

La base se trouve dans le dépôt [le-mans-rollers-live-database](https://github.com/FloRobart/le-mans-rollers-live-database). Démarrer d'abord sa base de développement, depuis le dossier de ce dépôt-là : elle applique les migrations et crée le réseau `le-mans-rollers-live-net`.

```bash
docker compose -f docker-compose.dev.yml up -d
```

Puis, depuis le dossier de l'API, au choix :

- **Avec Docker** : l'API rejoint le réseau de la base et répond sur le port `APP_PORT`.

    ```bash
    docker compose -f docker-compose.dev.yml up
    ```

- **Sans Docker** : dans `.env`, mettre `DB_HOST=localhost` et décommenter `DB_PASSWORD`, puis lancer `npm run dev`.

## Production

En production, l'API est déployée par [le-mans-rollers-live-wrapper](https://github.com/FloRobart/le-mans-rollers-live-wrapper), avec la base de données et le reverse proxy Traefik, qui l'expose sur `https://api.le-mans-rollers-live.florobart.fr`. Le `docker-compose.yml` de ce dépôt ne publie aucun port : le wrapper l'assemble avec les autres dépôts (voir son README).

L'API s'y connecte avec le rôle `le_mans_rollers_live_api`, qui peut seulement lire et écrire les lignes des tables. Son mot de passe est lu dans le fichier indiqué par `DB_PASSWORD_FILE`, et non dans une variable.

Le wrapper déploie l'image `latest`. Pour publier une nouvelle version, depuis le dossier de ce dépôt :

```bash
docker build -t florobart/le-mans-rollers-live-api:<version> -t florobart/le-mans-rollers-live-api:latest .
```

```bash
docker push --all-tags florobart/le-mans-rollers-live-api
```

# Base de données et historique

## Tables

Les tables sont créées par les migrations du dépôt [le-mans-rollers-live-database](https://github.com/FloRobart/le-mans-rollers-live-database), qui décrit aussi leur contenu. L'API ne modifie jamais le schéma : un changement de table passe par une nouvelle migration dans ce dépôt.

L'API se connecte à la base au démarrage. Si la base est indisponible à ce moment-là, ou si la connexion est coupée ensuite, l'API essaie de se reconnecter toutes les 5 secondes, sans redémarrage. En attendant, le classement en direct continue ; seuls les favoris, les éditions passées et l'enregistrement des résultats sont interrompus.

## Enregistrement des résultats

- L'édition en direct est identifiée par l'année du jour de la course.
- Une semaine après le dernier passage enregistré, l'API n'interroge plus RaceResult : les résultats viennent uniquement de la base. Si aucun tour n'est enregistré, la course est supposée finir deux jours après le début du jour de la course. Les fournisseurs `mock` et `replay` ne sont pas concernés.
- Toutes les `RESULTS_SAVE_INTERVAL` (1 minute par défaut, `0` pour désactiver), l'API enregistre les résultats en direct dans la base. Elle passe par le même cache que les clients : RaceResult ne reçoit pas plus de requêtes, et seules les lignes modifiées sont réécrites.
- Les équipes ne sont jamais supprimées : un classement momentanément incomplet sur RaceResult n'efface rien. Les tours enregistrés après le dernier tour d'une équipe sont supprimés, car RaceResult renumérote les tours quand il retire un faux passage.
- Les données des fournisseurs `mock` et `replay` sont enregistrées comme les autres, sous l'année du jour de la course : à n'utiliser qu'avec une base de développement.

## Lecture des résultats

| Édition demandée | Source |
| --- | --- |
| En direct (sans `year`, ou l'année de l'édition en direct) | RaceResult. Si le classement est en erreur, les derniers résultats enregistrés. Si seuls les tours sont en erreur, le classement en direct complété par les tours enregistrés. |
| Passée | Base de données. Les résultats sont lus une seule fois puis gardés en mémoire. |

La bascule vers la base est automatique, comme le retour à RaceResult dès qu'il répond de nouveau. Tant que l'API tourne, une liste déjà lue une fois reste servie depuis la mémoire : la base ne sert que si l'API n'a encore jamais pu la lire depuis son démarrage.

## Passer à une nouvelle édition

Un administrateur change l'édition en direct depuis l'application (Réglages > Administration > Édition en direct), sans redémarrer l'API : jour de la course, nom, identifiant des favoris et adresses RaceResult. Le jour et les adresses sont retrouvés à partir du numéro de l'épreuve sur RaceResult. L'édition précédente reste consultable avec son année. Tant que ce n'est pas fait, l'API reste sur la dernière édition, sans interroger RaceResult.

- Les réglages sont enregistrés dans la table `live_edition` et remplacent alors `EVENT_ID`, `EVENT_NAME`, `RACE_TIME_ORIGIN`, `RACERESULT_RANKING_URL` et `RACERESULT_LAPS_URL`, qui ne servent plus que tant que cette table est vide.
- Les administrateurs sont ceux de FlorAccess. L'API le vérifie à chaque requête `/admin/*`, en appelant avec le jeton de l'utilisateur la route `/admins/users/count` de FlorAccess, réservée aux administrateurs.
- Corriger l'identifiant sans changer d'année conserve les favoris.
- Le jour vient de la page de l'épreuve, le classement de la liste « Classement Général » (ou, à défaut, de la liste qui a les mêmes colonnes).
- RaceResult ne donne plus les tours de toutes les équipes en une seule fois. L'adresse des tours est celle du détail d'une équipe, sans son `pid` : l'API ne relit que les équipes dont le classement a changé, 5 à la fois. Après un démarrage ou un changement d'édition, la première lecture de toutes les équipes prend quelques dizaines de secondes ; en attendant, les tours enregistrés sont utilisés.
- Les réglages sont gardés en mémoire : l'API ne doit tourner qu'en un seul exemplaire.

# Autheur

24h rollers result est un projet open-source développé uniquement par [Floris Robart](https://florobart.github.io/)

# Report de bug et suggestions

Si vous découvrez une erreur, quelquelle soit, cela peut êgre une faute de frappe ou d'orthographe, une erreur de calcul, une erreur de conception, un bug qui empêche le bon fonctionnement de l'application, ou tout autre problème, Merci de me le signaler par mail à l'adresse [florobart.github@gmail.com](mailto:florobart.github@gmail.com). Toutes les erreurs, quelque soit leur nature ou leur importance, seront traitées le plus rapidement possible.

Si vous avez une une **suggestion**, une **idée**, une **amélioration**, ou une **demande de fonctionnalité**, merci de me la communiquer par mail à l'adresse [florobart.github@gmail.com](mailto:florobart.github@gmail.com). Toutes les suggestions, quelque soit leur nature ou leur importance, seront étudiées et prises en compte dans la mesure du possible.
