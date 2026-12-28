import { useId, useState } from 'react';
import { GEL, PREVUS, conflits } from '@/lib/operations';
import { Outil } from './commun';

const JOURS = Array.from({ length: 31 }, (_, i) => i + 1);

/** Déplacer des changements pour supprimer les conflits. */
export default function CalendrierChangements() {
  const id = useId();
  const [l, setL] = useState(PREVUS);
  const c = conflits(l);
  return (
    <Outil titre="📅 Un mois à remettre d’aplomb">
      <p className="outil-note">Changez les jours jusqu’à ce qu’il n’y ait plus de conflit. Gel des changements du {GEL[0]} au {GEL[1]}. La base des commandes tourne sur l’hôte hv-02.</p>
      <table className="outil-table">
        <caption>Changements prévus</caption>
        <thead><tr><th scope="col">Changement</th><th scope="col">Élément</th><th scope="col">Jour</th></tr></thead>
        <tbody>
          {l.map((p, i) => (
            <tr key={p.id}>
              <th scope="row"><label htmlFor={`${id}-${p.id}`}>{p.libelle}</label></th>
              <td>{p.element}</td>
              <td>
                <select id={`${id}-${p.id}`} value={p.jour} onChange={(e) => setL(l.map((x, k) => (k === i ? { ...x, jour: Number(e.target.value) } : x)))}>
                  {JOURS.map((j) => <option key={j} value={j}>{j}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div aria-live="polite">
        {c.length === 0 ? <p className="retour juste">Aucun conflit. Si quelque chose casse, on saura quel changement regarder.</p>
          : c.map((x) => <p key={x} className="retour faux">{x}</p>)}
      </div>
    </Outil>
  );
}
