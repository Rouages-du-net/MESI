# Séance d'essai : « Cette sauvegarde vous sauverait-elle ? »

Une séance de deux heures pour essayer le cours avec un vrai groupe et repérer ce qui doit être amélioré.
Elle correspond à la séance 7 de la [progression en 40 h](progression.md), et se tient seule : aucun chapitre
n'est à lire avant.

| | |
|---|---|
| **Pages du site** | Chapitre 9 : [page 1](https://mesi.rouages.net/03-sauvegarde-continuite/09-strategies-de-sauvegarde/01-contre-quoi-se-proteger/), [page 3](https://mesi.rouages.net/03-sauvegarde-continuite/09-strategies-de-sauvegarde/03-regle-3-2-1-et-rancongiciels/), [exercice](https://mesi.rouages.net/03-sauvegarde-continuite/09-strategies-de-sauvegarde/05-exercice-cabinet/) |
| **À la fin, l'étudiant sait** | dire contre quoi une copie protège, distinguer hors site, hors ligne et immuable, vérifier un dispositif avec la règle 3-2-1-1-0 |
| **Public** | De 8 à 30 personnes, en binômes. Aucune connaissance en sauvegarde |
| **Matériel** | Un poste par binôme avec un navigateur, la feuille de l'étudiant imprimée (plus bas), de quoi projeter |

## Avant la séance (20 min)

- [ ] Ouvrir les trois pages sur un poste de la salle, et essayer le vérificateur de la page 3.
- [ ] Imprimer une feuille par étudiant, et une grille d'observation pour vous.
- [ ] Si possible, demander à un collègue d'observer. Il n'aide personne : il note.
- [ ] Prévenir le groupe : « C'est le cours qu'on teste aujourd'hui, pas vous. Rien n'est noté. »

## Déroulé

| Temps | Durée | Ce que font les étudiants | Ce que vous faites |
|---|---|---|---|
| 0:00 | 10 min | **Prédire.** Trois questions sur papier, seul (feuille, partie 1) | Ne donnez aucune réponse. Ramassez un décompte à main levée |
| 0:10 | 20 min | **Découvrir.** Page 1 en binôme, jusqu'au quiz sur le RAID compris | Circulez, notez les blocages |
| 0:30 | 10 min | **Mettre en commun** : pourquoi le RAID n'est-il pas une sauvegarde ? | Faites répondre un binôme qui s'était trompé et a changé d'avis |
| 0:40 | 25 min | **Manipuler.** Page 3 et vérificateur (feuille, partie 2) | N'expliquez l'outil que si un binôme est bloqué plus de 3 minutes, et notez-le |
| 1:05 | 5 min | Pause | |
| 1:10 | 25 min | **Appliquer.** Exercice du cabinet, parties 1 et 2 : proposition écrite avant d'ouvrir le corrigé | Demandez à chaque groupe : « Et si l'attaquant a le mot de passe administrateur ? » |
| 1:35 | 10 min | **Comparer** deux propositions au tableau | Cherchez la moins chère qui respecte la règle, pas la plus complète |
| 1:45 | 10 min | **Vérifier.** Cas de l'association, seul, sans le site (feuille, partie 3) | Ramassez les feuilles, sans nom |
| 1:55 | 5 min | **Donner son avis** (feuille, partie 4) | Sortez ou retournez-vous : les avis seront plus francs |

**Si vous manquez de temps**, supprimez la comparaison au tableau (1:35). Gardez les parties 3 et 4 de la feuille :
sans elles, l'essai n'apprend rien sur le cours.

## Feuille de l'étudiant

> N'écrivez pas votre nom.
>
> ### 1. Avant de commencer (seul, 10 min)
>
> Répondez par oui, non ou « je ne sais pas », puis en une phrase : pourquoi ?
>
> 1. Un serveur a deux disques en miroir : tout est écrit sur les deux. Ses données sont-elles sauvegardées ?
> 2. Un disque USB reste branché au serveur et reçoit une copie chaque nuit. Protège-t-il d'un rançongiciel ?
> 3. Une copie part chaque nuit et le logiciel affiche « réussie ». Est-on sûr de pouvoir restaurer ?
>
> ### 2. Avec le vérificateur (en binôme, 25 min)
>
> 1. Choisissez « Le cabinet aujourd'hui ». Avant de regarder le résultat, pariez : combien de critères sur cinq
>    sont respectés ? Pari : ……  Résultat : ……
> 2. Choisissez « NAS et stockage objet, sans verrouillage ». Quel critère manque ? Que pourrait faire un
>    attaquant ?
> 3. Cochez « immuable » sur le stockage objet, sans rien changer d'autre. Le critère passe-t-il au vert ?
>    Pourquoi ?
> 4. Repartez du cabinet. Trouvez le **plus petit nombre de changements** qui met les cinq critères au vert.
>
> ### 3. Sans le site (seul, 10 min)
>
> Une association a un serveur de fichiers dans son local. Chaque nuit, il est copié sur un NAS placé dans la même
> pièce et géré avec le même compte administrateur. Chaque vendredi soir, la trésorière copie tout sur un disque
> USB, le débranche et le rapporte chez elle. Personne n'a jamais essayé de restaurer.
>
> 1. Pour chacun des cinq critères de la règle 3-2-1-1-0, dites s'il est respecté, et pourquoi.
> 2. Un rançongiciel chiffre le serveur **et** le NAS un jeudi soir. Que peut-on récupérer ? Que perd-on ?
> 3. Proposez **une seule** amélioration, celle que vous feriez demain. Justifiez.
>
> ### 4. Votre avis (5 min)
>
> | | Pas du tout | Plutôt non | Plutôt oui | Tout à fait |
> |---|---|---|---|---|
> | Je comprenais ce que je lisais | ☐ | ☐ | ☐ | ☐ |
> | Je savais quoi faire avec le vérificateur | ☐ | ☐ | ☐ | ☐ |
> | Les explications des quiz m'ont aidé | ☐ | ☐ | ☐ | ☐ |
> | Je saurais refaire l'exercice sur un autre cas | ☐ | ☐ | ☐ | ☐ |
>
> - Le rythme était : ☐ trop lent  ☐ bon  ☐ trop rapide
> - Un mot ou une phrase que je n'ai pas compris : …………
> - Le moment où j'ai décroché : …………
> - Ce qu'il faut garder : …………

## Corrigé

### Parties 1 et 2

**Partie 1.** Non aux trois questions. (1) Une suppression est écrite sur les deux disques. (2) Le rançongiciel voit le
disque branché et le chiffre aussi. (3) « Réussie » dit que la copie s'est terminée, pas qu'elle se restaure.

**Partie 2.**

1. **Un seul** critère : les deux supports différents.
2. Il manque la copie hors ligne ou immuable. Avec les comptes de la production, l'attaquant efface toutes les
   copies avant de chiffrer.
3. **Non.** Le verrou est administré avec les comptes de la production. Il faut aussi cocher « comptes séparés de la
   production ».
4. Il manque une troisième copie, un lieu différent, une protection et des restaurations vérifiées. Une réponse
   courte : débrancher le disque USB et vérifier sa restauration, puis ajouter une copie dans un autre lieu,
   vérifiée elle aussi. Acceptez toute solution que l'outil confirme ; faites comparer le nombre de changements.

### Partie 3 (sur 10)

| Critère | Respecté ? | Points |
|---|---|---|
| 3 copies | Oui : serveur, NAS, disque USB | 1 |
| 2 supports | Oui : disque du serveur, NAS, disque USB | 1 |
| 1 hors site | Oui : le disque est chez la trésorière. Le NAS, lui, est dans la même pièce | 1 |
| 1 hors ligne ou immuable | Oui : le disque est débranché. Le compte commun ne compte pas ici, car aucun compte ne l'atteint | 2 |
| 0 erreur | **Non** : aucune restauration n'a été essayée | 1 |

**Le rançongiciel (2 points).** Il reste le disque USB du vendredi précédent. On perd ce qui a changé depuis, soit
près de six jours de travail. Si l'attaque avait lieu le vendredi soir, disque branché, tout serait perdu.

**L'amélioration (2 points).** Essayer une restauration depuis le disque USB est la meilleure réponse : c'est gratuit,
et c'est le seul critère manquant. Acceptez aussi deux disques en alternance, ou un compte séparé pour le NAS, si
la justification part d'une menace précise.

## Grille d'observation

À remplir pendant la séance, par vous ou par votre collègue. Notez des faits, pas des impressions, et aucun nom.

| Moment | À observer | Constat |
|---|---|---|
| Page 1 | Temps réel pour arriver au quiz (prévu : 20 min) | |
| Page 1 | Binômes qui sautent le texte et vont droit au quiz | |
| Page 3 | Binômes qui demandent comment marche le vérificateur | |
| Page 3 | Critère qui surprend le plus | |
| Exercice | Binômes qui ouvrent le corrigé avant d'écrire | |
| Partout | Mots dont on vous demande le sens | |
| Partout | Problèmes d'affichage ou de matériel | |

## Après la séance (30 min)

1. **Comptez.** Réponses justes à la partie 1, puis note moyenne à la partie 3 et part d'étudiants qui trouvent
   chaque critère.
2. **Décidez** avec ces repères, qui sont des choix pratiques et non des seuils établis :

   | Constat | Ce qu'il faut revoir |
   |---|---|
   | Moins de 2 étudiants sur 3 ont le critère « hors ligne » | L'explication des trois notions, page 3 |
   | Un même mot est signalé trois fois | Sa définition, à sa première apparition |
   | Plus d'un binôme sur quatre demande comment marche l'outil | Les consignes du vérificateur |
   | La page 1 prend plus de 30 minutes | Sa longueur |
   | « Trop lent » ou « trop rapide » domine | Le déroulé, avant les pages |

3. **Transmettez** le bilan : ouvrez une
   [issue](https://github.com/Rouages-du-net/MESI/issues/new/choose) avec les comptes et les constats. Les issues sont
   publiques : ni nom, ni établissement, ni feuille scannée.

Avec un petit groupe, un écart de deux ou trois réponses ne prouve rien. Fiez-vous surtout aux blocages que vous avez
**vus**, et refaites l'essai avec un second groupe avant de changer une page en profondeur.
