# Plan de reprise informatique : [système]

<!-- Gardez une copie lisible hors du système d'information : papier, clé chiffrée, autre fournisseur. -->

- **Version** : [date]  **Exercé le** : [date]  **Responsable** : [rôle]
- **RTO** : [durée]  **RPO** : [durée], validés par [métier] le [date]
- **Peut déclencher le plan** : [rôle], sinon [suppléant]

## Dispositif

| Élément | En temps normal | Pour la reprise |
|---|---|---|
| Base de données | | |
| Fichiers | | |
| Serveurs d'application | | |
| Accès et noms (DNS) | | |
| Comptes, clés, mots de passe | | |

## Dépendances

À remettre en service avant ce système : [annuaire, réseau, fournisseur…].

## Scénario A : perte du site principal

| Temps | Étape | Contrôle |
|---|---|---|
| H+0 | Alerte | |
| | Décision de basculer, notée avec l'heure | |
| | **Vérifier que l'ancien site n'écrit plus** | |
| | Démarrer les données sur le site de secours | Perte réelle notée |
| | Démarrer les applications | |
| | Essais techniques, puis par le métier | |
| | Ouvrir aux utilisateurs, communiquer | |

Total : [durée], pour un RTO de [durée].

## Scénario B : rançongiciel

1. Isoler sans éteindre. Prévenir [sécurité, prestataire, assureur, autorités].
2. Dater l'intrusion : les copies postérieures sont suspectes.
3. Reconstruire des systèmes sains, à commencer par l'annuaire.
4. Restaurer depuis la copie [hors ligne / immuable], d'une date **antérieure à l'intrusion**.
5. Contrôler la sécurité avant de reconnecter.

## Retour à la normale

[Reconstruire, resynchroniser, puis rebasculer comme un changement planifié.]

## Contacts

| Rôle | Nom | Téléphone | Suppléant |
|---|---|---|---|
| | | | |

<!-- Modèle sous licence CC0 1.0 : utilisez-le et modifiez-le librement, sans citer la source. -->
