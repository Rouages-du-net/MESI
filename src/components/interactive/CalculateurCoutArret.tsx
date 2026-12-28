import { useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { ARRET_BOUTIQUE, coutArret, type HypothesesArret } from '@/lib/introduction';
import { CHAMPS_INVALIDES, Champs, Outil, Resultats, lireChamps, type Champ } from './commun';

type Cle = keyof HypothesesArret;
const CHAMPS: Champ<Cle>[] = [
  { cle: 'caJour', libelle: 'Chiffre d’affaires moyen par jour', unite: '€' },
  { cle: 'intensite', libelle: 'Activité à cette heure (1 = moyenne)', unite: '×' },
  { cle: 'heures', libelle: 'Durée de l’arrêt', unite: 'h' },
  { cle: 'reportPct', libelle: 'Clients qui reviennent plus tard', unite: '%' },
  { cle: 'margePct', libelle: 'Marge', unite: '%' },
  { cle: 'personnes', libelle: 'Personnes gênées dans leur travail', unite: '' },
  { cle: 'blocagePct', libelle: 'Part de leur travail bloquée', unite: '%' },
  { cle: 'coutHoraire', libelle: 'Coût d’une heure de travail', unite: '€' },
  { cle: 'rattrapage', libelle: 'Rattrapage', unite: '€' },
  { cle: 'penalites', libelle: 'Pénalités', unite: '€' },
];
const texte = (h: HypothesesArret) => Object.fromEntries(Object.entries(h).map(([k, n]) => [k, String(n).replace('.', ',')])) as Record<Cle, string>;
const euros = (n: number) => `${formatNombre(n, 0)} €`;

/** Coût d'un arrêt : marge perdue, salaires, rattrapage, pénalités. */
export default function CalculateurCoutArret() {
  const [v, setV] = useState(texte(ARRET_BOUTIQUE));
  const h = lireChamps(v);
  const valide = h && h.reportPct <= 100 && h.margePct <= 100 && h.blocagePct <= 100;
  const c = valide ? coutArret(h) : null;
  return (
    <Outil titre="💶 Combien coûte cet arrêt ?">
      <div className="outil-ligne">
        <button type="button" className="outil-bouton secondaire" onClick={() => setV(texte(ARRET_BOUTIQUE))}>
          L’après-midi (exemple)
        </button>
        <button type="button" className="outil-bouton secondaire" onClick={() => setV(texte({ ...ARRET_BOUTIQUE, intensite: 0.1, personnes: 0, rattrapage: 0 }))}>
          Le même arrêt à 4 h du matin
        </button>
      </div>
      <Champs legende="Hypothèses" champs={CHAMPS} valeurs={v} changer={setV} />
      <div aria-live="polite">
        {c ? (
          <Resultats
            lignes={[
              ['Ventes prévues pendant l’arrêt', euros(c.ventesPrevues)],
              ['Ventes perdues', euros(c.ventesPerdues)],
              ['Marge perdue', euros(c.marge)],
              ['Salaires sans production', euros(c.salaires)],
              ['Coût total estimé', euros(c.total)],
            ]}
          />
        ) : (
          <p className="retour faux">{CHAMPS_INVALIDES} Les pourcentages vont de 0 à 100.</p>
        )}
      </div>
    </Outil>
  );
}
