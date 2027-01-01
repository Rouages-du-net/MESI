---
title: "Modèles à copier"
description: "Runbook, ticket d’incident, retour d’expérience, plan de reprise… Treize documents vides, prêts à remplir."
editUrl: https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/edit/main/parties/annexe-c-modeles.md
---

<!-- Page importée du livre par scripts/importer-annexes.mjs : à corriger dans le livre (parties/annexe-c-modeles.md). -->

Treize documents vides, prêts à copier. Ce sont des fichiers texte (Markdown) : ils s'ouvrent partout et se rangent dans Git. Les textes entre crochets sont à remplacer.

Les modèles sont sous licence [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.fr) : remplissez-les, modifiez-les et transmettez-les à vos clients sans citer la source.

Trois conseils avant de les utiliser :

- **Supprimez ce qui ne vous sert pas.** Un document à moitié vide n'est plus lu.
- **Préparez-les à froid.** Un message d'incident s'écrit mal à 3 h du matin.
- **Essayez-les une fois** lors d'un exercice, avant d'en avoir besoin.

## Intervenir

| Modèle | Quand l'utiliser | Exemple rempli ou explication |
|---|---|---|
| **Fiche d'urgence**<br><a href="/modeles/fiche-urgence.md" download aria-label="Télécharger : Fiche d'urgence">Télécharger</a> · <a href="https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/blob/main/modeles/fiche-urgence.md" aria-label="Lire : Fiche d'urgence">Lire</a> | Une alerte précise, une personne réveillée la nuit. Une page au plus | [Chapitre 3](/01-fondamentaux/03-organisation-et-documentation/01-qui-fait-quoi/) (bon et mauvais runbook) |
| **Runbook d'opération**<br><a href="/modeles/runbook-operation.md" download aria-label="Télécharger : Runbook d'opération">Télécharger</a> · <a href="https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/blob/main/modeles/runbook-operation.md" aria-label="Lire : Runbook d'opération">Lire</a> | Une opération planifiée et risquée : montée de version, bascule | [Chapitre 3](/01-fondamentaux/03-organisation-et-documentation/01-qui-fait-quoi/) (modèle complet) |
| **Demande de changement**<br><a href="/modeles/demande-de-changement.md" download aria-label="Télécharger : Demande de changement">Télécharger</a> · <a href="https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/blob/main/modeles/demande-de-changement.md" aria-label="Lire : Demande de changement">Lire</a> | Avant tout changement qui n'est pas de routine | [Chapitre 7](/02-operations-de-maintenance/07-changements-et-configurations/01-changer-sans-casser/) |
| **Correctifs : avant, pendant, après**<br><a href="/modeles/checklist-correctifs.md" download aria-label="Télécharger : Correctifs : avant, pendant, après">Télécharger</a> · <a href="https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/blob/main/modeles/checklist-correctifs.md" aria-label="Lire : Correctifs : avant, pendant, après">Lire</a> | À chaque campagne de correctifs | [Chapitre 8](/02-operations-de-maintenance/08-correctifs/01-pourquoi-corriger-vite/) |

## Gérer un incident

| Modèle | Quand l'utiliser | Exemple rempli ou explication |
|---|---|---|
| **Ticket d'incident**<br><a href="/modeles/ticket-incident.md" download aria-label="Télécharger : Ticket d'incident">Télécharger</a> · <a href="https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/blob/main/modeles/ticket-incident.md" aria-label="Lire : Ticket d'incident">Lire</a> | Dès l'ouverture | [Chapitre 17](/05-gestion-incidents/17-cycle-de-vie-incident/01-vocabulaire/) |
| **Messages aux utilisateurs**<br><a href="/modeles/messages-incident.md" download aria-label="Télécharger : Messages aux utilisateurs">Télécharger</a> · <a href="https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/blob/main/modeles/messages-incident.md" aria-label="Lire : Messages aux utilisateurs">Lire</a> | Début, mise à jour, rétablissement, maintenance annoncée | [Chapitre 19](/05-gestion-incidents/19-communication/01-principes-et-publics/) |
| **Main courante de crise**<br><a href="/modeles/journal-de-crise.md" download aria-label="Télécharger : Main courante de crise">Télécharger</a> · <a href="https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/blob/main/modeles/journal-de-crise.md" aria-label="Lire : Main courante de crise">Lire</a> | Quand une cellule de crise se réunit | [Chapitres 12](/03-sauvegarde-continuite/12-plans-de-continuite-et-de-reprise/01-vocabulaire-et-demarche/) et [19](/05-gestion-incidents/19-communication/01-principes-et-publics/) |
| **Retour d'expérience**<br><a href="/modeles/retour-experience.md" download aria-label="Télécharger : Retour d'expérience">Télécharger</a> · <a href="https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/blob/main/modeles/retour-experience.md" aria-label="Lire : Retour d'expérience">Lire</a> | Dans les jours qui suivent un incident important | [Chapitre 20](/05-gestion-incidents/20-retours-experience/01-culture-sans-reproche/) |

## Se préparer au pire

| Modèle | Quand l'utiliser | Exemple rempli ou explication |
|---|---|---|
| **Test de restauration**<br><a href="/modeles/test-de-restauration.md" download aria-label="Télécharger : Test de restauration">Télécharger</a> · <a href="https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/blob/main/modeles/test-de-restauration.md" aria-label="Lire : Test de restauration">Lire</a> | À chaque essai, même réussi : c'est votre preuve | [Chapitre 11](/03-sauvegarde-continuite/11-tests-de-restauration/01-pourquoi-les-restaurations-echouent/) |
| **Plan de reprise informatique**<br><a href="/modeles/plan-de-reprise.md" download aria-label="Télécharger : Plan de reprise informatique">Télécharger</a> · <a href="https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/blob/main/modeles/plan-de-reprise.md" aria-label="Lire : Plan de reprise informatique">Lire</a> | Un plan par système important | [Chapitre 12](/03-sauvegarde-continuite/12-plans-de-continuite-et-de-reprise/01-vocabulaire-et-demarche/) |
| **Test de résilience**<br><a href="/modeles/fiche-experience.md" download aria-label="Télécharger : Test de résilience">Télécharger</a> · <a href="https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/blob/main/modeles/fiche-experience.md" aria-label="Lire : Test de résilience">Lire</a> | Avant de provoquer une panne volontairement | [Chapitre 23](/06-disponibilite-resilience/23-tests-de-resilience/01-principes/) |
| **Haute disponibilité**<br><a href="/modeles/checklist-haute-disponibilite.md" download aria-label="Télécharger : Haute disponibilité">Télécharger</a> · <a href="https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/blob/main/modeles/checklist-haute-disponibilite.md" aria-label="Lire : Haute disponibilité">Lire</a> | À la conception, puis une fois par an | [Chapitres 21](/06-disponibilite-resilience/21-architectures-haute-disponibilite/01-points-de-defaillance/) à [24](/06-disponibilite-resilience/24-mesurer-la-disponibilite/01-que-mesurer/) |

## Rendre compte

| Modèle | Quand l'utiliser | Exemple rempli ou explication |
|---|---|---|
| **Rapport mensuel d'exploitation**<br><a href="/modeles/rapport-mensuel.md" download aria-label="Télécharger : Rapport mensuel d'exploitation">Télécharger</a> · <a href="https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/blob/main/modeles/rapport-mensuel.md" aria-label="Lire : Rapport mensuel d'exploitation">Lire</a> | Chaque mois, pour la direction ou le client | [Chapitre 4](/01-fondamentaux/04-indicateurs-et-sla/01-le-contrat-de-service/) ; version conformité au [chapitre 28](/07-conformite-accessibilite/28-tracabilite-et-audit/01-la-piste-d-audit/) |

> ⚖️ **Le registre des traitements** (RGPD, [chapitre 25](/07-conformite-accessibilite/25-rgpd-et-exploitation/01-donnees-et-principes/)) n'est pas dans cette liste : la CNIL publie sur son site un modèle simplifié, tenu à jour. Utilisez le sien.
