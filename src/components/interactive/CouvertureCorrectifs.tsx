import { useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { couverture } from '@/lib/operations';
import { CHAMPS_INVALIDES, Champs, Outil, Resultats, lireChamps } from './commun';

/** Couverture affichée par l'outil de correctifs et couverture réelle. */
export default function CouvertureCorrectifs() {
  const [v, setV] = useState({ aJour: '196', suivies: '200', reelles: '250' });
  const n = lireChamps(v);
  const ok = n && n.suivies > 0 && n.aJour <= n.suivies && n.suivies <= n.reelles;
  const r = ok ? couverture(n.aJour, n.suivies, n.reelles) : null;
  return (
    <Outil titre="📡 98 % à jour, vraiment ?">
      <Champs legende="Machines" valeurs={v} changer={setV} champs={[
        { cle: 'aJour', libelle: 'À jour, selon l’outil' },
        { cle: 'suivies', libelle: 'Connues de l’outil' },
        { cle: 'reelles', libelle: 'Vues sur le réseau' },
      ]} />
      <div aria-live="polite">
        {r ? <Resultats lignes={[
          ['Couverture affichée', `${formatNombre(r.affichee, 1)} %`],
          ['Couverture réelle', `${formatNombre(r.reelle, 1)} %`],
          ['Machines dont on ne sait rien', String(r.oubliees)],
        ]} /> : <p className="retour faux">{CHAMPS_INVALIDES} À jour ≤ connues ≤ vues sur le réseau.</p>}
      </div>
    </Outil>
  );
}
