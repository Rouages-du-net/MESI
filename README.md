# Maintenance et exploitation des systèmes d'information — cours interactif

Adaptation en cours interactif du livre *Maintenance et exploitation des systèmes
d'information* ([dépôt du livre](https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information)),
sur le modèle de [Le Web de A à Z](https://github.com/Rouages-du-net/Le-Web-de-A-a-Z).

Le cours est **généraliste** : il s'adresse à toute personne qui fait tourner un système
d'information (exploitation, développement, responsables de service, étudiants), pas à
une formation en particulier. L'adaptation sert aussi à **étoffer le livre** là où il est
le plus léger.

## État : chapitre pilote

Seul le **chapitre 24, « Mesurer la disponibilité »**, est adapté. Il sert à valider la
forme avant les autres chapitres.

| Page | Contenu | Outils interactifs |
|---|---|---|
| 1. Ce que « disponible » veut dire | Définir la panne, mesure en temps ou en événements, échelle des neuf, piège de la période, maintenance planifiée | Calculateur d'indisponibilité, 3 quiz, 2 réponses chiffrées |
| 2. MTBF et MTTR | A = MTBF ÷ (MTBF + MTTR), décomposition du MTTR, composition série et parallèle | Explorateur MTBF/MTTR, compositeur de service, 2 quiz, 2 réponses chiffrées |
| 3. SLI, SLO, SLA | Choisir un indicateur, percentiles, point de mesure, fenêtre, contrat et marge | 4 quiz, exercice de rédaction |
| 4. Budget d'erreur | Budget, politique écrite, taux de consommation, alertes multi-fenêtres | Simulateur de budget, calculateur de taux de consommation, 1 quiz, 2 réponses chiffrées |
| 5. Exercice : février | L'exercice du livre, vérifié pas à pas, scénarios « et si », plan d'action | 8 réponses chiffrées, 2 quiz, simulateur |

Par rapport au livre (environ 4 pages pour ce chapitre), la version interactive ajoute :
la définition de la panne et le point de mesure, la mesure en événements, la formule
MTBF ÷ (MTBF + MTTR), la décomposition du MTTR, la composition série et parallèle, les
percentiles, les fenêtres glissantes, le contenu d'un SLA, le taux de consommation et les
alertes multi-fenêtres. Elle corrige deux points de la version imprimée : le budget de
février calculé sur un mois moyen (43,8 min au lieu de 40,32), et l'objectif de mars relevé
« pour rattraper février ».

## Démarrage

```bash
npm install
npm run dev      # http://localhost:4321
npm test         # formules et valeurs chiffrées citées dans les pages
npm run check    # types et diagnostics Astro
npm run build    # site statique dans dist/
```

Node 22.18 ou plus récent (`npm test` exécute le TypeScript directement).

## Organisation

```
src/
├── content/docs/                    pages (MDX), une partie par dossier
│   └── 06-disponibilite-resilience/
│       └── 24-mesurer-la-disponibilite/
├── components/
│   ├── interactive/                 calculateurs, simulateurs, quiz (React)
│   ├── pedagogy/                    encadrés : concept clé, erreur fréquente, note enseignant
│   └── layout/                      bloc d'exercice
├── lib/dispo.ts                     toutes les formules (fonctions pures)
└── assets/styles/custom.css
tests/dispo.test.ts                  vérifie les formules et chaque chiffre cité dans les pages
```

## Principes

- **Une formule, un seul endroit.** Les calculs vivent dans `src/lib/`, les composants les
  appellent, les tests les vérifient. Un chiffre écrit dans une page est ajouté aux tests.
- **Prédire avant de voir.** Quiz et réponses chiffrées demandent une réponse avant
  d'expliquer ; les outils proposent une question à explorer.
- **Notes enseignant** masquées par défaut (bouton « Notes enseignant » ou `?enseignant=1`) :
  durées, déroulé, erreurs fréquentes, barèmes.
- **Accessibilité** : pages vérifiées avec axe (WCAG 2.2 AA), thèmes clair et sombre.
- Repris de Le Web de A à Z : Astro + Starlight, encadrés pédagogiques, mode enseignant.
  Pas repris pour l'instant : playgrounds de code, suivi de progression, activités LLM.
