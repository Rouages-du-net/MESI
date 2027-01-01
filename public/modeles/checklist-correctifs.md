# Correctifs : avant, pendant, après

**Correctif** : [référence, numéros CVE]  **Serveurs** : [groupe]  **Date** : [AAAA-MM-JJ]

## Avant, en préproduction

- [ ] Le correctif s'installe sans erreur
- [ ] Les services redémarrent, les journaux sont propres
- [ ] Les fonctions critiques marchent : [liste]
- [ ] Les applications liées marchent : [liste]
- [ ] Les temps de réponse n'ont pas augmenté
- [ ] Le retour arrière a été essayé et chronométré : [minutes]

## Pendant

- [ ] Sauvegarde ou instantané récent vérifié
- [ ] Première vague : [un serveur peu critique], observée pendant [durée]
- [ ] Vagues suivantes seulement si tout est normal
- [ ] Redémarrage fait si nécessaire : sinon, l'ancien code tourne encore

## Après

- [ ] Version installée vérifiée sur **chaque** serveur
- [ ] Services actifs, alertes au vert
- [ ] Un vrai parcours d'utilisateur essayé
- [ ] Support et utilisateurs prévenus de la fin
- [ ] Serveurs oubliés ou en échec : [liste, responsable, date]

<!-- Modèle sous licence CC0 1.0 : utilisez-le et modifiez-le librement, sans citer la source. -->
