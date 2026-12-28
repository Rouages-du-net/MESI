# Épreuve 2 : superviser, réagir, tenir ses engagements

| | |
|---|---|
| **Chapitres** | 4, 13, 14, 16, 17, 18, 19, 20, 21, 24, 25 (pages du [format 40 h](progression.md)) et 24, page 2, à lire |
| **Durée** | 2 h, seul |
| **Documents** | Une feuille manuscrite et la calculatrice. Pas de site, pas d'IA |
| **Note** | /20 : A /6, B /8, C /6 |

## Sujet

**Locavélo** loue des vélos en libre-service dans une ville moyenne. L'application web permet de réserver, de
payer et de déverrouiller un vélo. L'équipe technique compte trois personnes.

### Partie A : lire et classer (35 min, 6 points)

**A1 (3 points).** Trois extraits du même incident. Le serveur web écrit en heure de Paris (UTC+1 ce jour-là), la base
de données en UTC, et le ticket en heure de Paris.

```text
web     2026-11-17T08:42:10+01:00 POST /reservations 500
base    2026-11-17T07:40:55Z     FATAL: too many connections
base    2026-11-17T07:58:30Z     LOG: database system is ready
ticket  17/11 08:51              Première plainte reçue par le support
ticket  17/11 09:05              Fin de l'incident confirmée
```

Remettez les cinq événements dans l'ordre, en heure de Paris. Combien de temps s'est-il écoulé entre le premier
signe et la première plainte ? Que dit ce délai de la supervision ?

**A2 (3 points).** Donnez la priorité de chaque ticket avec la matrice ci-dessous, en justifiant l'impact et l'urgence.

| Impact \ Urgence | Faible | Moyenne | Élevée |
|---|---|---|---|
| **Élevé** | P3 | P2 | P1 |
| **Moyen** | P4 | P3 | P2 |
| **Faible** | P4 | P4 | P3 |

1. Lundi, 8 h : plus aucun vélo ne se déverrouille dans toute la ville.
2. Le rapport mensuel des trajets affiche un total faux. La mairie l'attend dans dix jours.
3. Le poste de la comptable ne démarre plus. Elle doit envoyer la paie avant midi ; un autre poste est libre.

### Partie B : tenir l'engagement (50 min, 8 points)

Locavélo s'est fixé un objectif (SLO) de **99,5 %** de disponibilité par mois, compté en temps. En novembre
(30 jours), trois incidents ont arrêté le service : 48 min, 1 h 20 et 35 min.

**B1 (3 points).** Calculez la disponibilité du mois, le budget d'erreur en minutes et la part consommée. L'objectif
est-il tenu ?

**B2 (1,5 point).** Calculez le temps moyen de rétablissement (MTTR) et le temps moyen entre pannes (MTBF). Qu'est-ce
que ces deux moyennes cachent, avec trois incidents ?

**B3 (2,5 points).** L'application passe par un répartiteur (99,95 %), puis par l'un des deux serveurs identiques (99 %
chacun, un seul suffit), puis par une base unique (99,9 %). Calculez la disponibilité théorique de l'ensemble. Quel
élément renforcer en premier ? Quelle hypothèse rend ce calcul optimiste ?

**B4 (1 point).** Proposez **une** alerte qui aurait détecté l'incident de la partie A avant la première plainte.
Dites ce qu'elle mesure et son seuil.

### Partie C : informer (35 min, 6 points)

**C1 (2 points).** Pendant la panne, un collègue veut envoyer ceci aux clients :

> Suite à une saturation du pool de connexions PostgreSQL causée par une erreur de Karim, certains services
> peuvent être dégradés. Tout sera réparé dans 10 minutes.

Relevez trois défauts et réécrivez le message.

**C2 (2 points).** Le mardi à 9 h 40, l'équipe constate qu'un export contenant le nom, l'adresse électronique et les
trajets de 1 200 clients est resté public pendant deux semaines. Locavélo est responsable du traitement. Quelle est
l'échéance de notification à la CNIL ? Que faut-il faire d'autre ?

**C3 (2 points).** Dans la réunion de retour d'expérience, quelqu'un propose comme action : « Karim fera plus
attention. » Pourquoi la refuser ? Proposez deux actions vérifiables.

---

## Corrigé et barème

**A1.** En heure de Paris : 08:40:55 base saturée, 08:42:10 première erreur web, 08:51 première plainte, 08:58:30 base
prête, 09:05 fin confirmée (1,5 ; retirez 1 point si l'UTC n'est pas converti). Du premier signe à la plainte : environ
**10 minutes** (0,5). Le client a prévenu avant la supervision : il manque une alerte sur les erreurs vues par les
utilisateurs, ou elle n'a réveillé personne (1).

**A2** (1 point chacun, dont 0,5 pour la justification)

1. Impact élevé, urgence élevée : **P1**.
2. Impact moyen, urgence faible : **P4**. Une urgence moyenne justifiée (P3) est acceptable, si l'étudiant prévoit de
   la relever à l'approche de l'échéance.
3. Impact faible (une personne), urgence élevée : **P3**. Le poste libre est un contournement : on peut baisser
   l'urgence. Ce qui compte, c'est de l'avoir vu.

**B1.** Arrêt : 48 + 80 + 35 = **163 min**. Mois : 30 × 24 × 60 = 43 200 min. Disponibilité : 43 037 ÷ 43 200 =
**99,62 %** (1). Budget : 0,5 % de 43 200 = **216 min** (1). Consommé : 163 ÷ 216 = **75 %** ; objectif tenu, il reste 53
minutes (1).

**B2.** MTTR : 163 ÷ 3 ≈ **54 min** (0,5). MTBF : 43 037 ÷ 3 ≈ 14 346 min, soit environ **239 h** (0,5). Les moyennes
cachent l'incident de 1 h 20, et trois incidents sont trop peu pour prévoir quoi que ce soit (0,5).

**B3.** Deux serveurs en parallèle : 1 − 0,01² = 99,99 % (1). En série : 0,9995 × 0,9999 × 0,999 ≈ **99,84 %** (0,5). La
**base**, unique et la moins disponible des trois étages (0,5). Le calcul suppose des pannes **indépendantes** et une
bascule parfaite : un même déploiement défectueux arrête les deux serveurs (0,5).

**B4** (1 point). Par exemple : plus de 5 % des réservations en erreur 5xx pendant 2 minutes ; ou les connexions
à la base au-dessus de 80 % du maximum pendant 5 minutes. Refusez « processeur à 90 % » : ce n'est ni un symptôme pour
l'utilisateur, ni la cause ici.

**C1.** Défauts, 1 point au total : jargon ; un nom de personne ; un délai promis sans certitude ; un effet flou
(« certains services ») ; pas de prochain rendez-vous ; pas d'excuses. Réécriture, 1 point :

> Depuis 8 h 40, il est impossible de réserver un vélo. Les locations en cours ne sont pas interrompues.
> Notre équipe travaille au rétablissement. Prochaine information à 9 h 15, ici même.
> Nous vous prions de nous excuser pour cette gêne.

La deuxième phrase n'est acceptable que si le fait a été vérifié : relevez-le à l'oral.

**C2.** Le délai de 72 heures part de la découverte : **vendredi à 9 h 40** au plus tard, et si possible avant (1). En
parallèle : fermer l'accès et conserver les traces, inscrire la violation au registre, évaluer le risque. Des trajets
révèlent des habitudes et des lieux de vie : si le risque est élevé, **informer les personnes** (1). On peut notifier en
deux temps si tout n'est pas connu.

**C3.** Une promesse d'attention ne se vérifie pas et ne change rien au système ; la prochaine personne fera la même
erreur (1). Deux actions avec un responsable et une date, 0,5 chacune : limiter les connexions par serveur
d'application et le tester en charge ; alerter à 80 % des connexions ; exiger une relecture des changements de
configuration de la base.

## Variantes

| | Variante 1 | Variante 2 |
|---|---|---|
| **B1** : arrêts | 62, 95 et 70 min : 227 min, 99,47 %, budget dépassé (105 %) | 20, 25 et 30 min avec un SLO de 99,9 % : 75 min, 99,83 %, budget de 43,2 min consommé à 174 % |
| **B3** : base | 99,5 % : ensemble 99,44 % | Base doublée (99,9 % chacune, une suffit) : ensemble 99,94 % |
| **C2** : découverte | Mercredi 16 h 15 : samedi 16 h 15. Les heures du week-end comptent aussi | Locavélo est sous-traitant de la mairie : il prévient la **mairie** dans les meilleurs délais ; c'est elle qui notifie |
