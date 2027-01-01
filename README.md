# Maintenance et exploitation des systèmes d'information — cours interactif

Adaptation en cours interactif du livre *Maintenance et exploitation des systèmes
d'information* ([dépôt du livre](https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information)),
sur le modèle de [Le Web de A à Z](https://github.com/Rouages-du-net/Le-Web-de-A-a-Z).

Le cours est **généraliste** : il s'adresse à toute personne qui fait tourner un système
d'information (exploitation, développement, responsables de service, étudiants), pas à
une formation en particulier. L'adaptation sert aussi à **étoffer le livre** là où il est
le plus léger.

## État

Les huit parties et les **32 chapitres** du livre sont adaptés. Chaque adaptation corrige et enrichit aussi le livre.

| Partie I | Contenu | Outils interactifs |
|---|---|---|
| 1. Introduction (6 pages) | Définition, pourquoi un système s'arrête, coût d'un arrêt, coût complet, exploitation et maintenance, exercice du cabinet | Serveur oublié, renouvellement des certificats, coût d'un arrêt, comparateur de coût complet, charge récurrente |
| 2. Types de maintenance (6 pages) | NF EN 13306 et ISO/IEC/IEEE 14764, matériel, logiciel, classement, répartition du temps, exercice | Arbre de décision, répartition d'une équipe, classements |
| 3. Organisation et documentation (7 pages) | Rôles et RACI, modèles, prestataire et cas TSB, présence ou astreinte, runbook, documentation vivante, exercice de l'imprimerie | Matrice RACI à corriger, absence d'une personne, partage avec un fournisseur, effectif de présence |
| 4. Indicateurs et engagements (6 pages) | SLA, OLA, SLO, clauses, pénalités, mois sous contrat, choix des indicateurs, compte rendu, exercice du rapport trop beau | Pénalité et perte, mois de mars, moyenne et médiane, classements |

| Partie II | Contenu | Outils interactifs |
|---|---|---|
| 5. Maintenance préventive (6 pages) | Stratégies, fréquence des contrôles, prévision, plan et charge, script quotidien, exercice de l'association | Intervalle de contrôle, date de saturation, charge du plan |
| 6. Maintenance corrective (7 pages) | Deux temps, diagnostic, dépannage, problèmes, matériel, cas Cloudflare, exercice | Recherche par moitiés, disque plein, classement des gestes |
| 7. Changements et configurations (7 pages) | Types, demande et risque, calendrier et gel, automatisation et DORA, CMDB, cas Knight Capital, exercice de la baie | Grille de risque, calendrier à corriger, indicateurs DORA, analyse d'impact, décisions de Knight Capital |
| 8. Gestion des correctifs (6 pages) | La course au correctif, priorités (CVSS, EPSS, KEV), tests, vagues et cas CrowdStrike, mesure et exceptions, exercice | Fenêtre d'exposition, délai selon BOD 26-04, vagues, couverture réelle |

| Partie IV | Contenu | Outils interactifs |
|---|---|---|
| 13. Superviser (6 pages) | Superviser et observer, USE, RED, signaux dorés, lire une mesure (moyenne, centiles, histogrammes), Prometheus, PromQL, Grafana, sondes, exercice | Explorateur de centiles, calculateur de cardinalité, explorateur d'histogramme, simulateur de compteurs |
| 14. Journalisation (6 pages) | Syslog, journald, rsyslog, journaux structurés, données à ne jamais journaliser, heure juste, rotation, cadre juridique, protection, exercice | Décodeur syslog, inspecteur de ligne de journal, simulateur de rotation |
| 15. Centraliser (6 pages) | Architecture, dimensionnement et coûts, pile Elastic, Loki, traces et OpenTelemetry, SIEM, exercice | Dimensionnement d'une chaîne de journaux, cardinalité Loki, décodeur `traceparent`, échantillonnage des traces |
| 16. Analyser, alerter, détecter (7 pages) | Ligne de commande, méthode d'investigation, règles d'alerte, Alertmanager et fatigue d'alerte, superviser la supervision, détection d'anomalies, exercice final | Simulateur de règle d'alerte, simulateur Alertmanager, détecteur d'écart à la médiane |

| Partie V | Contenu | Outils interactifs |
|---|---|---|
| 17. Cycle de vie d'un incident (7 pages) | Vocabulaire, cycle et ticket, déclaration et incident majeur, rôles, atténuation, escalade, astreinte, notifications (RGPD, NIS 2, DORA), MTTD, MTTA, MTTR | Trieur de situations, décision « incident majeur ? », frise des notifications, calculateur des indicateurs |
| 18. Classification et priorisation (6 pages) | Catégories, impact et urgence, matrice, critères observables, gravité, reclassement, pièges, outillage, délais par priorité, exercice | Matrice de priorisation, simulateur de reclassement, calculateur de délais, exercice sur une file de tickets |
| 19. Communication (5 pages) | Principes, publics et canaux, cadence, messages, page de statut, cellule de crise, exercice | Planificateur de cadence, générateur de message, relecteur de message, simulateur de page de statut |
| 20. Retours d'expérience (7 pages) | Culture sans reproche, chronologie, analyse, réunion et document, actions, partage, exercice complet, synthèse | Reconstructeur de chronologie, exercice « blâme ou facteur ? », évaluateur d'action, suivi des actions |

| Partie VII | Contenu | Outils interactifs |
|---|---|---|
| 25. RGPD et exploitation (8 pages) | Données et principes, rôles et registre, sécurité, analyse d'impact, transferts, minimisation et pseudonymisation, durées de conservation, droits des personnes, violations, exercice | Classement des données, registre et délégué, critères d'analyse d'impact, attaque d'une empreinte, conservation fiscale, échéance d'une demande, classement des violations |
| 26. Accessibilité numérique (7 pages) | Ce que produit l'exploitant, deux régimes juridiques, référentiels et déclaration, contrastes et mouvement, pages d'état, messages et runbooks, tests, exercice | Page d'état vue, entendue et parcourue au clavier, régimes applicables, état de conformité, vérificateur de contraste, défauts trouvés ou manqués par l'outil |
| 27. Normes, certifications et réglementations (9 pages) | Loi, contrat ou choix, ISO/IEC 27001, audit, SOC 2 et PCI DSS, HDS et SecNumCloud, NIS 2, DORA et Cyber Resilience Act, preuves, exercice | Origine d'une exigence, preuves et mesures, cycle d'un certificat, SOC 2 type I ou II, activités HDS, qualification NIS 2, référentiels applicables |
| 28. Traçabilité et audit (9 pages) | Piste d'audit, administrateurs, valeur d'une preuve, altération, audits, contrôles, collecte, rapport mensuel, exercice | Que tracer, horloges décalées, chaîne d'empreintes à falsifier, types d'audit, contrôle naïf ou strict, mois collecté |

| Partie VIII | Contenu | Outils interactifs |
|---|---|---|
| 29. PME de commerce en ligne (7 pages) | Diagnostic, urgences et données, supervision, conformité, pic de charge, résultats, questions | Priorisation des chantiers, dimensionnement du pic, simulateur `limit_req` de nginx, bilan avant/après |
| 30. Éditeur SaaS dans la santé (7 pages) | Données hors EEE, mode dégradé, sauvegardes, astreinte, traçabilité, HDS, résultats, questions | Priorisation des constats, planificateur d'astreinte, périmètre HDS, vérificateur des résultats |
| 31. Banque en ligne (7 pages) | Diagnostic, architecture cible, virement correct (SQL rejoué sur PostgreSQL 16), concurrence et pannes, DORA article par article, accessibilité, questions | Comparateur d'architectures, simulateur de virement, classificateur d'incident DORA |
| 32. Exercices de synthèse (7 pages) | Questionnaire de 30 questions, mise en situation complète, synthèse finale, ressources | Bilan du questionnaire, calculateur de justification, dimensionnement vidéo |

| Chapitre 22 | Contenu | Outils interactifs |
|---|---|---|
| 1. Niveaux de redondance | N, N+1, 2N, 2N+1, alimentation, réseau, pannes communes | Quiz, réponses chiffrées |
| 2. RAID et reconstruction | Niveaux de RAID, durée et risque de la reconstruction, `mdadm`, alertes | Calculateur RAID |
| 3. Bascule et *split-brain* | Détection, bascule automatique ou manuelle, quorum, témoin, isolement (fencing) | Chronologie d'une bascule, simulateur de quorum |
| 4. Déployer sans interruption | Bleu-vert, canari, déploiement progressif, migrations de schéma en deux temps | Quiz, sélections multiples |

| Partie III | Contenu | Outils interactifs |
|---|---|---|
| 9. Stratégies de sauvegarde (5 pages) | Menaces, périmètre, types de sauvegarde, restauration à un instant donné, 3-2-1-1-0, rançongiciels, rétention, RGPD, exercice du cabinet | Comparateur des types, vérificateur 3-2-1-1-0, simulateur de rétention (même algorithme que `restic forget`, vérifié contre restic 0.16), quiz, réponses chiffrées |
| 10. Objectifs de reprise (3 pages) | RPO, RTO, MTPD, analyse d'impact, RPO par menace, RPO et RTO réels, niveaux de service, exercice de la boutique | Calculateur de reprise, quiz, réponses chiffrées |
| 11. Tests de restauration (3 pages) | Causes d'échec, cas réels, quatre niveaux, alertes d'échec et d'absence, restauration automatique, restauration complète, registre | Simulateur d'alertes, quiz, sélections multiples |
| 12. Plans de continuité (4 pages) | PCA et PRA, démarche, contenu d'un plan, stratégies de reprise, rançongiciel, notifications, extrait de PRA, exercices, cas de la mutuelle | Quiz, sélections multiples, exercice sur table |

| Chapitre 21 | Contenu | Outils interactifs |
|---|---|---|
| 1. Points de défaillance unique | Coût de chaque neuf, recensement, points oubliés (DNS, certificats, personnes) | Sélection multiple, quiz |
| 2. Actif-passif, actif-actif | Bascule VRRP, répartition, vérifications de santé, capacité N+1 | Calculateur de capacité, quiz, réponses chiffrées |
| 3. Réplication et sites | Synchrone ou asynchrone, limite physique, piège de la réplique synchrone unique, multi-sites, CAP | Calculateur de latence de réplication, quiz |
| 4. Exercice SaaS | Exigence de RPO par scénario, dimensionnement, architecture, budget, plan de tests | Quiz, réponses chiffrées |

| Chapitre 23 | Contenu | Outils interactifs |
|---|---|---|
| 1. Principes | Méthode expérimentale, cinq principes, progression, outils | Quiz, sélection multiple |
| 2. Injecter et se protéger | Catalogue de pannes, injection sans danger, délais d'attente, tentatives, disjoncteur, mode dégradé | Simulateur d'amplification des tentatives, réponses chiffrées |
| 3. Journée d'exercice | Rôles, préparation, déroulé, exploitation des résultats | Générateur de fiche d'expérience, quiz |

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
npm run build    # site statique dans dist/ (rend les diagrammes Mermaid)
npm run check:links                # liens internes du site compilé, après le build
npm run check:a11y                 # audit axe de toutes les pages, après le build
npm run check:mermaid -- fichier.md  # vérifie les diagrammes d'un fichier du livre
```

Node 22.18 ou plus récent (`npm test` exécute le TypeScript directement). Le build utilise
Chromium via Playwright pour rendre les diagrammes : `npx playwright install chromium` la
première fois (ou variable `PW_CHROMIUM` vers un Chromium existant).

## Déploiement (cPanel o2switch)

Le site est statique : `dist/` (`.htaccess` inclus) est servi à la racine de
<https://mesi.rouages.net>. Le workflow `.github/workflows/deploy.yml` (« Déployer sur cPanel »)
le publie **par FTPS à chaque push sur `main`**, ou à la main depuis l'onglet Actions : tests →
types → compilation → liens internes → envoi. Si une étape échoue, rien n'est envoyé et le site en
ligne reste dans son état précédent. Seuls les fichiers modifiés sont renvoyés (état conservé sur le
serveur dans `.ftp-deploy-sync-state.json`, à ne pas supprimer).

| Secret GitHub (Settings → Secrets and variables → Actions) | Rôle |
|---|---|
| `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD` | compte FTP cPanel, limité au dossier du sous-domaine |
| `FTP_SERVER_DIR` (facultatif) | dossier distant, terminé par `/` (défaut : racine du compte FTP) |

## Diagrammes

Les diagrammes s'écrivent en Mermaid dans le composant `<Diagramme>` et sont rendus **au
build** en deux SVG statiques (thèmes clair et sombre) : aucun JavaScript Mermaid n'est envoyé
aux lecteurs. Un diagramme invalide fait échouer le build. Les rendus sont mis en cache dans
`node_modules/.cache/mesi-diagrammes/`. Chaque diagramme a un titre accessible (`titre`) et,
si le texte voisin ne le décrit pas, une description (`description`).

## Organisation

```
src/
├── content/docs/                    pages (MDX), une partie par dossier
│   ├── 03-sauvegarde-continuite/    chapitres 9 à 12
│   ├── 04-supervision-journalisation/ chapitres 13 à 16
│   ├── 05-gestion-incidents/        chapitres 17 à 20
│   ├── 06-disponibilite-resilience/ chapitres 21 à 24
│   ├── 07-conformite-accessibilite/ chapitres 25 à 28
│   └── 08-cas-pratiques/            chapitres 29 à 32
├── components/
│   ├── interactive/                 calculateurs, simulateurs, quiz (React)
│   ├── pedagogy/                    encadrés : concept clé, erreur fréquente, note enseignant
│   └── layout/                      bloc d'exercice
├── lib/dispo.ts                     formules de disponibilité (fonctions pures)
├── lib/sauvegarde.ts                sauvegarde, rétention, RPO et RTO (fonctions pures)
├── lib/supervision.ts, journalisation.ts, centralisation.ts, alertes.ts   partie IV
├── lib/cycle-incident.ts, priorisation.ts, communication.ts, retex.ts   partie V
├── lib/rgpd.ts, accessibilite.ts, referentiels.ts, tracabilite.ts   chapitres 25 à 28
├── lib/cas-pme.ts, cas-sante.ts, cas-banque.ts, synthese.ts   partie VIII
├── lib/redondance.ts                RAID, bascule, quorum (chapitre 22)
├── lib/diagrammes.mjs               rendu Mermaid au build
└── assets/styles/custom.css
tests/*.test.ts                      vérifient les formules et chaque chiffre cité dans les pages
```

## Principes

- **Une formule, un seul endroit.** Les calculs vivent dans `src/lib/`, les composants les
  appellent, les tests les vérifient. Un chiffre écrit dans une page est ajouté aux tests.
- **Prédire avant de voir.** Quiz et réponses chiffrées demandent une réponse avant
  d'expliquer ; les outils proposent une question à explorer.
- **Notes enseignant** masquées par défaut (bouton « Notes enseignant » ou `?enseignant=1`) :
  durées, déroulé, erreurs fréquentes, barèmes.
  Progressions, épreuves corrigées et grille de projet : [`docs/enseignant/`](docs/enseignant/README.md).
- **Accessibilité** : toutes les pages vérifiées avec axe (WCAG 2.2 AA), thèmes clair et sombre, en CI.
- Repris de Le Web de A à Z : Astro + Starlight, encadrés pédagogiques, mode enseignant.
  Pas repris pour l'instant : playgrounds de code, suivi de progression, activités LLM.

## Contribuer

Une erreur, une explication confuse, une idée d'exercice : voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Licences

- **Contenus** (textes des pages, exercices, quiz, notes enseignant, diagrammes) :
  [CC BY-SA 4.0](LICENSE-CONTENU.md) — réutilisables en cours, avec attribution et partage dans les mêmes conditions.
- **Modèles à copier** (`public/modeles/`) : [CC0 1.0](public/modeles/LICENSE.txt) — réutilisables sans aucune condition.
- **Code** (composants, scripts, tests, configuration) **et exemples de code** des pages : [MIT](LICENSE).
- Exceptions (citations, dépendances npm) : voir [LICENSE-CONTENU.md](LICENSE-CONTENU.md).
