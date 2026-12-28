import { useId, useState } from 'react';

interface Champ {
  cle: string;
  libelle: string;
  aide: string;
  exemple: string;
}

const CHAMPS: Champ[] = [
  {
    cle: 'etat',
    libelle: 'État stable mesuré',
    aide: 'Le ou les indicateurs qui disent que le service va bien, avec leur valeur habituelle.',
    exemple: 'Taux de commandes validées sans erreur ≥ 99,9 % ; latence p95 du panier < 400 ms.',
  },
  {
    cle: 'hypothese',
    libelle: 'Hypothèse',
    aide: 'Ce que vous pensez qu’il va se passer, formulé pour pouvoir être réfuté.',
    exemple: 'Si un serveur d’application s’arrête, le répartiteur le retire en moins de 10 s et l’état stable est maintenu.',
  },
  {
    cle: 'injection',
    libelle: 'Panne injectée',
    aide: 'Quoi, où, comment, pendant combien de temps.',
    exemple: 'Arrêt brutal (kill -9) du processus applicatif sur app-03, une fois, à 10 h 00.',
  },
  {
    cle: 'perimetre',
    libelle: 'Rayon d’impact',
    aide: 'Ce qui peut être touché au pire : environnement, part du trafic, clients.',
    exemple: 'Préproduction, puis production sur 1 serveur sur 4 (25 % du trafic au pire pendant 10 s).',
  },
  {
    cle: 'arret',
    libelle: 'Conditions d’arrêt',
    aide: 'Seuils qui font tout arrêter immédiatement, et qui a le droit de dire stop.',
    exemple: 'Taux d’erreur > 1 % pendant 1 min, ou alerte P1, ou demande de n’importe quel participant.',
  },
  {
    cle: 'retour',
    libelle: 'Retour à la normale',
    aide: 'Comment annuler l’injection, et en combien de temps.',
    exemple: 'systemctl start app sur app-03 ; vérification de la remise dans le groupe du répartiteur (< 1 min).',
  },
  {
    cle: 'observation',
    libelle: 'À observer et noter',
    aide: 'Mesures, alertes, réactions humaines.',
    exemple: 'Délai de retrait du serveur, erreurs vues par les clients, alertes reçues et par qui, procédure suivie.',
  },
];

/** Formulaire qui produit la fiche d'une expérience de chaos, à copier dans un ticket ou un wiki. */
export default function FicheExperience() {
  const [titre, setTitre] = useState('');
  const [valeurs, setValeurs] = useState<Record<string, string>>({});
  const [copie, setCopie] = useState(false);
  const id = useId();

  const manquants = CHAMPS.filter((c) => !valeurs[c.cle]?.trim());
  const fiche = [
    `## Expérience : ${titre.trim() || '(sans titre)'}`,
    '',
    ...CHAMPS.flatMap((c) => [`**${c.libelle}** : ${valeurs[c.cle]?.trim() || '_à compléter_'}`, '']),
    '**Résultat** : hypothèse confirmée / réfutée',
    '',
    '**Actions** :',
  ].join('\n');

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(fiche);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      setCopie(false);
    }
  };

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🧪 Fiche d’expérience : préparer une injection de panne
      </p>
      <div className="outil-corps">
        <div className="outil-curseur">
          <label htmlFor={`${id}-t`}>Titre de l’expérience</label>
          <input id={`${id}-t`} type="text" value={titre} placeholder="Perte d’un serveur d’application" onChange={(e) => setTitre(e.target.value)} />
        </div>
        {CHAMPS.map((c) => (
          <div className="outil-curseur" key={c.cle}>
            <label htmlFor={`${id}-${c.cle}`}>
              <strong>{c.libelle}</strong> — {c.aide}
            </label>
            <textarea
              id={`${id}-${c.cle}`}
              rows={2}
              placeholder={`Exemple : ${c.exemple}`}
              value={valeurs[c.cle] ?? ''}
              onChange={(e) => setValeurs((v) => ({ ...v, [c.cle]: e.target.value }))}
            />
          </div>
        ))}
        <div className="outil-ligne">
          <button type="button" className="outil-bouton" onClick={copier}>
            Copier la fiche (Markdown)
          </button>
          <button
            type="button"
            className="outil-bouton secondaire"
            onClick={() => {
              setTitre('Perte d’un serveur d’application');
              setValeurs(Object.fromEntries(CHAMPS.map((c) => [c.cle, c.exemple])));
            }}
          >
            Remplir avec l’exemple
          </button>
          <span aria-live="polite">{copie ? 'Copié.' : ''}</span>
        </div>
        <p aria-live="polite" className={manquants.length ? 'retour faux' : 'retour juste'}>
          {manquants.length
            ? `Il manque : ${manquants.map((c) => c.libelle.toLowerCase()).join(', ')}. Une expérience sans conditions d’arrêt ni retour à la normale ne se lance pas.`
            : 'Fiche complète : faites-la relire par quelqu’un qui ne l’a pas écrite.'}
        </p>
        <details>
          <summary>Voir la fiche</summary>
          <pre className="quiz-contexte" tabIndex={0}>
            <code>{fiche}</code>
          </pre>
        </details>
      </div>
    </section>
  );
}
