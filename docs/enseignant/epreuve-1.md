# Épreuve 1 : maintenir, changer, sauvegarder

| | |
|---|---|
| **Chapitres** | 1, 2, 3, 6, 7, 8, 9, 10 et 11 |
| **Durée** | 2 h, seul |
| **Documents** | Une feuille manuscrite et la calculatrice. Pas de site, pas d'IA : on évalue ce que l'étudiant sait faire seul face à un système en panne |
| **Note** | /20 : A /6, B /10, C /4 |

## Sujet

**L'Atelier Vernet**, menuiserie de 40 salariés, possède un serveur dans un local technique. Il héberge les
fichiers (plans, devis) et la base de gestion (commandes, stocks, factures). Une personne s'en occupe un jour
par semaine.

### Partie A : reconnaître (35 min, 6 points)

**A1 (2,5 points).** Donnez le type de maintenance de chaque intervention, en une phrase de justification.

1. Un disque tombe en panne dans une grappe RAID 6. Il est remplacé le lendemain.
2. Les correctifs de sécurité sont installés le deuxième samedi de chaque mois.
3. L'autotest de l'onduleur annonce 6 minutes d'autonomie au lieu de 15. Ses batteries sont remplacées.
4. Les commerciaux demandent un champ « code chantier » dans le logiciel de devis. Il est ajouté.
5. L'administration impose un nouveau format d'échange de données. Le logiciel est modifié pour le produire.

**A2 (2 points).** Le disque de fichiers fait 2 000 Go. Il contient 1 460 Go aujourd'hui ; il en contenait 1 340 il y
a 30 jours. L'alerte est réglée à 90 %. Commander et installer un disque prend trois semaines.
Dans combien de jours l'alerte se déclenchera-t-elle ? À ce moment-là, restera-t-il assez de temps pour changer
le disque ? Quelle hypothèse faites-vous, et qu'est-ce qui pourrait la rendre fausse ?

**A3 (1,5 point).** Deux failles sont publiées le même jour. La faille X a un score CVSS de 9,8 ; elle touche un
service du serveur, accessible seulement depuis le réseau interne, et aucune attaque n'est connue. La faille Y a
un score de 7,5 ; elle touche le pare-feu exposé sur Internet, et elle est déjà exploitée. Laquelle corrigez-vous
en premier ? Pourquoi ?

### Partie B : sauvegarder et restaurer (60 min, 10 points)

Le dispositif actuel :

- une sauvegarde **complète** chaque nuit à 22 h, du lundi au dimanche, vers un NAS placé dans le même local. Le
  serveur y accède par un dossier partagé, monté en permanence ;
- chaque **vendredi à midi**, la dernière sauvegarde est copiée sur un disque USB, que la comptable emporte chez
  elle ;
- personne n'a jamais essayé de restaurer.

Un **mardi à 14 h**, un rançongiciel chiffre le serveur et tout ce qu'il peut écrire.

**B1 (2 points).** De quelle sauvegarde repartez-vous ? Quelle est la durée de travail perdue ?

**B2 (3 points).** Estimez le temps de rétablissement :

- décision et mise à l'écart du serveur : 1 h ;
- réinstallation du système : 4 h ;
- copie des 1 460 Go depuis le disque USB, à 120 Mo/s (1 Go = 1 000 Mo) ;
- vérifications avec les utilisateurs : 1 h 30.

La direction pensait repartir « dans la journée », en 8 heures. Est-ce tenable ? Quel poste réduire en premier ?

**B3 (3 points).** Proposez un dispositif qui respecte la règle 3-2-1-1-0. Dites, pour chaque chiffre, ce qui le
satisfait. Quel RPO garantit votre dispositif ?

**B4 (2 points).** Décrivez un test de restauration trimestriel : ce que l'on restaure, où, et trois vérifications
qui prouvent que le résultat est utilisable.

### Partie C : changer (25 min, 4 points)

Voici une demande de changement :

> **Objet** : mettre à jour la base de données.
> **Quand** : vendredi à 17 h, une heure.
> **Risque** : aucun, l'éditeur recommande cette mise à jour.
> **Retour arrière** : on verra si besoin.

**C1 (2 points).** Relevez quatre défauts.

**C2 (2 points).** Réécrivez les rubriques « Quand », « Risque » et « Retour arrière ».

---

## Corrigé et barème

**A1** (0,5 point par réponse justifiée)

1. **Corrective différée** : la panne a eu lieu ; la redondance permet d'attendre.
2. **Préventive systématique** : à intervalles fixés, sans regarder l'état.
3. **Préventive conditionnelle** : une mesure de l'état déclenche l'action.
4. **Additive** : une fonction nouvelle, que rien n'imposait. Acceptez « perfective » ou « évolutive » si la
   justification est juste.
5. **Adaptative** : l'environnement réglementaire a changé.

**A2.** Croissance : (1 460 − 1 340) ÷ 30 = **4 Go par jour** (0,5). Seuil : 90 % de 2 000 = 1 800 Go, atteint dans
(1 800 − 1 460) ÷ 4 = **85 jours** (0,5). Il reste alors 200 Go, soit **50 jours** pour un délai de 21 : c'est assez
(0,5). Hypothèse : la croissance reste **régulière**. Un gros chantier ou une copie oubliée la rend fausse (0,5).

**A3.** **La faille Y** (0,5) : elle est exploitée et le pare-feu est exposé (0,5). Le score mesure la sévérité, pas le
risque dans ce contexte (0,5). X se corrige ensuite, rapidement : un attaquant déjà entré pourrait s'en servir.

**B1.** Le NAS est chiffré aussi, puisque le serveur peut y écrire (0,5). Reste le **disque USB du vendredi** (0,5). Il
contient la sauvegarde du **jeudi à 22 h** (0,5). Du jeudi 22 h au mardi 14 h : **4 jours et 16 heures**, soit 112 heures
(0,5). *Erreur fréquente* : compter depuis le vendredi midi, heure de la copie et non de la sauvegarde.

**B2.** Copie : 1 460 000 ÷ 120 ≈ 12 167 s, soit environ **3 h 23** (1). Total : 1 h + 4 h + 3 h 23 + 1 h 30 =
**9 h 53** (0,5). Les 8 heures ne sont pas tenables (0,5). Le poste à réduire en premier est la **réinstallation** : une
image ou une configuration automatisée, une machine de secours prête (1). Acceptez une restauration par
priorité (la base d'abord, les archives ensuite), qui rétablit l'essentiel plus vite.

**B3.** Un dispositif acceptable : les données en service, une sauvegarde sur le NAS avec un compte réservé, sans
dossier monté, et une copie chiffrée chaque nuit chez un hébergeur, **immuable** pendant 30 jours.

| Chiffre | Ce qui le satisfait | Points |
|---|---|---:|
| 3 copies | Production, NAS, hébergeur | 0,5 |
| 2 supports | NAS et stockage de l'hébergeur | 0,5 |
| 1 hors site | L'hébergeur | 0,5 |
| 1 hors ligne ou immuable | Le verrou de 30 jours, ou un disque débranché | 0,5 |
| 0 erreur | Contrôle automatique et test de restauration | 0,5 |

RPO : environ **24 heures**, avec une sauvegarde par nuit (0,5). Pour descendre à une heure sur la base, il faudrait
archiver en continu ses journaux de transactions.

**B4.** Restaurer la base et un dossier **sur une autre machine**, isolée (0,5). Trois vérifications, 0,5 chacune, par
exemple : la base démarre et le nombre de commandes correspond ; la donnée la plus récente a l'âge attendu ; un
utilisateur ouvre un devis et l'imprime. Chronométrer et noter la date. « La commande s'est terminée sans erreur »
ne suffit pas.

**C1** (0,5 par défaut, quatre au plus) : ni version de départ ni version d'arrivée ; un vendredi soir, personne pour
suivre le week-end ; risque nié au lieu d'être évalué ; pas de retour arrière, donc pas de critère d'arrêt ; pas de
test préalable ; personne n'est prévenu ; pas de vérification après coup.

**C2** (2 points). Exemple :

> **Quand** : mardi de 19 h à 21 h, utilisateurs prévenus une semaine avant. Point de non-retour à 20 h 15.
> **Risque** : moyen. Le logiciel de gestion peut être incompatible ; test réalisé sur une copie la semaine
> précédente, durée constatée de 35 minutes.
> **Retour arrière** : sauvegarde vérifiée juste avant. Si le logiciel ne démarre pas à 20 h 15, restauration de
> l'ancienne version, 40 minutes d'après le test.

Un point pour des horaires et un critère d'arrêt précis, un point pour un retour arrière **testé** et chronométré.

## Variantes

| | Variante 1 | Variante 2 |
|---|---|---|
| **A2** : aujourd'hui, il y a 30 jours | 1 550 et 1 400 Go : 5 Go par jour, 50 jours, puis 40 jours de marge | 1 640 et 1 340 Go : 10 Go par jour, 16 jours, puis **20 jours** : trop court d'un jour |
| **B1** : attaque | Lundi 9 h : 3 jours et 11 heures (83 h) | Vendredi 10 h : le disque est chez la comptable, copie du **vendredi précédent** : 7 jours et 12 heures (180 h) |
| **B2** : volume et débit | 1 800 Go à 100 Mo/s : 5 h, total 11 h 30 | 900 Go à 125 Mo/s : 2 h, total 8 h 30 |
