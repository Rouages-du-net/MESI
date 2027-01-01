# RUNBOOK : [opération]

<!-- Pour une opération planifiée et risquée. Supprimez les sections inutiles : une fiche à moitié vide n'est pas lue. -->

| | |
|---|---|
| **Identifiant** | RB-[numéro] |
| **Responsable de la fiche** | [rôle] |
| **Essayée le** | [AAAA-MM-JJ], sur [environnement], en [durée] |
| **Demande de changement** | [numéro] |

## 1. Contexte

- **Objectif** : [pourquoi cette opération]
- **Systèmes concernés** : [serveurs, services]
- **Effet pour les utilisateurs** : [aucun / ralentissement / interruption de … minutes]
- **Heure limite de retour arrière** : [heure à laquelle on renonce, même si l'on croit être près du but]

## 2. Avant de commencer

- [ ] Accès et droits essayés : [liste]
- [ ] Utilisateurs et support prévenus
- [ ] Sauvegarde faite **et** restauration essayée : [où, quand]
- [ ] Alertes mises en silence jusqu'à [heure]
- [ ] Versions actuelles notées : [valeurs]

État de départ attendu :

```bash
[commande]
# [résultat attendu]
```

**Si l'état est différent, on ne commence pas.**

## 3. Opération

### Étape 1 : [action]

```bash
[commande]
```

- **Attendu** : [résultat]
- **Durée** : [minutes]
- **Sinon** : [arrêter / retour arrière]

### Étape 2 : [action]

[…]

## 4. Vérifier

- [ ] Service actif, port ouvert, journaux sans erreur : [commandes]
- [ ] Parcours d'utilisateur : [lequel, essayé par qui]
- [ ] Mesures habituelles pendant [durée] : [tableau de bord]

## 5. Retour arrière

**On y va si** : [critères précis : erreur, durée dépassée, mesure hors limite]

1. [Action et commande]
2. [Vérification]

Durée mesurée : [minutes]. Données perdues si l'on revient en arrière : [aucune / lesquelles].

## 6. Terminer

- [ ] Alertes réactivées
- [ ] Utilisateurs et support prévenus
- [ ] Ticket, inventaire (CMDB) et documentation à jour

## 7. Historique

| Date | Exécutée par | Résultat | Durée | À corriger dans la fiche |
|---|---|---|---|---|
| | | | | |

<!-- Modèle sous licence CC0 1.0 : utilisez-le et modifiez-le librement, sans citer la source. -->
