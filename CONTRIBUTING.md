# Contribuer à MESI

Merci de votre intérêt ! Que vous soyez étudiant, enseignante, administrateur ou développeuse : une
coquille, une commande qui échoue, une explication confuse, tout signalement aide.

## Signaler une erreur

Ouvrez une [issue « Signaler une erreur »](../../issues/new/choose) avec l'adresse de la page, ce qui est
écrit, et ce qui devrait l'être. Pour un fait technique ou juridique, ajoutez une source : documentation
officielle, texte de loi, numéro de norme.

Les issues sont visibles par tous : n'y mettez ni mot de passe, ni journal d'un vrai système, ni donnée
personnelle.

## Proposer une modification

1. Copiez le dépôt sur votre compte (*fork*) et créez une branche.
2. Installez et lancez le site : `npm install`, `npx playwright install chromium`, puis `npm run dev`.
3. Faites votre modification, puis lancez les vérifications :

   ```bash
   npm test              # formules et valeurs chiffrées des pages
   npm run check         # types et diagnostics
   npm run build         # compilation, rendu des diagrammes
   npm run check:links   # liens internes, après la compilation
   npm run check:a11y    # accessibilité, après la compilation
   ```

4. Ouvrez une *pull request* : les mêmes vérifications sont relancées.

Pour une correction d'une ligne, le lien « Modifier cette page », en bas de chaque page du site, suffit.

## Règles éditoriales

Le [README](README.md) décrit l'organisation du code. L'essentiel :

- **Style** : français simple, phrases courtes, vouvoiement. Un sigle est expliqué à sa première apparition.
- **Exactitude** : pas de chiffre, de citation ni de version sans source vérifiable. Dans le doute, une
  formulation prudente vaut mieux qu'un fait inventé.
- **Calculs** : une formule vit dans `src/lib/`, avec un test. Un chiffre écrit dans une page est testé.
- **Commandes** : essayez-les avant de les proposer, et signalez celles qui détruisent des données.
- **Quiz** : une réponse comptée fausse doit l'être sans discussion, et l'explication dit pourquoi.
- **Diagrammes** : en Mermaid, dans le composant `<Diagramme>`, avec un titre.
- **Normes** (ISO, AFNOR, PCI DSS…) : leur texte est protégé par le droit d'auteur. Citez les numéros, les
  intitulés et les termes exacts, au plus une définition courte. Ne déposez aucun PDF de norme.
- **Autonomie** : on doit pouvoir apprendre seul. Aucune page ne renvoie à un document introuvable.
- **Épreuves** : jamais sur le site. Voir le [dossier de l'enseignant](docs/enseignant/README.md).

## Licences

En contribuant, vous acceptez que vos contributions soient publiées sous les licences du projet :
[CC BY-SA 4.0](LICENSE-CONTENU.md) pour les contenus, [MIT](LICENSE) pour le code et les exemples de code,
[CC0](public/modeles/LICENSE.txt) pour les modèles à copier.

## Corriger le glossaire, les commandes ou les modèles

Les pages de la rubrique « Aide-mémoire » viennent des annexes du
[livre](https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/tree/main/parties).
Corrigez-les là-bas, puis lancez ici `node scripts/importer-annexes.mjs <dépôt du livre>`. Ne modifiez à la main ni
`src/data/glossaire.json`, ni `commandes.md`, ni `modeles.md`, ni `public/modeles/`.
