# Haute disponibilité : liste de contrôle

**Service** : [nom]  **Objectif** : [SLO]  **Revue le** : [date]

## Mesure

- [ ] La panne est définie du point de vue de l'utilisateur
- [ ] L'objectif est écrit, et plus exigeant que le contrat
- [ ] Le budget d'erreur est suivi, et l'on sait quoi faire quand il est épuisé

## Architecture

- [ ] Les points de défaillance uniques sont recensés, y compris DNS, certificats, fournisseurs et personnes
- [ ] Le service tient la charge de pointe avec un élément en moins
- [ ] Un serveur lent ou en panne est retiré automatiquement
- [ ] Une panne de la base ne fait pas retirer tous les serveurs à la fois
- [ ] Le mode de réplication est choisi d'après la perte de données acceptée

## Bascule

- [ ] Deux serveurs ne peuvent pas se croire principaux en même temps
- [ ] Les délais d'attente et les nouvelles tentatives sont limités
- [ ] La bascule **et** le retour sont écrits
- [ ] La bascule a été essayée le [date], en [durée]

## Vérification

- [ ] Une panne est simulée au moins [fréquence]
- [ ] Une restauration est essayée et chronométrée au moins [fréquence]
- [ ] Un déploiement peut être annulé en moins de [minutes]

<!-- Modèle sous licence CC0 1.0 : utilisez-le et modifiez-le librement, sans citer la source. -->
