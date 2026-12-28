import { useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { MARS, disponibiliteMois } from '@/lib/organisation';
import { Outil, Puces, Resultats } from './commun';

/** Le mois de mars : le même calcul, selon ce que le contrat exclut. */
export default function MoisDeMars() {
  const [exclure, setExclure] = useState<'non' | 'oui'>('non');
  const [actifs, setActifs] = useState<string[]>(MARS.map((a) => a.id));
  const d = disponibiliteMois(MARS.filter((a) => actifs.includes(a.id)), 31, exclure === 'oui');
  const tenu = d.pct >= 99.5;
  return (
    <Outil titre="📅 Mars, selon le contrat">
      <Puces legende="Le contrat exclut les maintenances annoncées, et celle du 5 mars l’a été :" choix={[{ cle: 'non', libelle: 'Non' }, { cle: 'oui', libelle: 'Oui' }]} valeur={exclure} choisir={setExclure} />
      <fieldset className="outil-ligne">
        <legend>Arrêts survenus</legend>
        {MARS.map((a) => (
          <label key={a.id}>
            <input type="checkbox" checked={actifs.includes(a.id)} onChange={() => setActifs(actifs.includes(a.id) ? actifs.filter((x) => x !== a.id) : [...actifs, a.id])} />{' '}
            {a.texte} ({a.minutes} min)
          </label>
        ))}
      </fieldset>
      <div aria-live="polite">
        <Resultats lignes={[
          ['Arrêt compté', `${d.arret} min sur 223 autorisées`],
          ['Disponibilité', `${formatNombre(d.pct, 2)} %`],
        ]} />
        <p className={`retour ${tenu ? 'juste' : 'faux'}`}>{tenu ? 'Engagement de 99,5 % tenu.' : 'Engagement de 99,5 % non tenu.'}</p>
      </div>
    </Outil>
  );
}
