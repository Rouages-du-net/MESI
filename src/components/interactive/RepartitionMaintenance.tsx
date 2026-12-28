import { useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { MOIS_EQUIPE, POSTES, repartition, type Poste } from '@/lib/introduction';
import { CHAMPS_INVALIDES, Champs, Outil, lireChamps } from './commun';

const DEPART = Object.fromEntries(POSTES.map((p) => [p.cle, String(MOIS_EQUIPE[p.cle])])) as Record<Poste, string>;

/** Répartition du temps de maintenance d'un mois. */
export default function RepartitionMaintenance() {
  const [v, setV] = useState(DEPART);
  const h = lireChamps(v);
  const r = h && repartition(h);
  return (
    <Outil titre="🥧 Où passe votre temps ?">
      <Champs legende="Heures du mois" champs={POSTES.map((p) => ({ ...p, unite: 'h' }))} valeurs={v} changer={setV} />
      <div aria-live="polite">
        {r && r.total > 0 ? (
          <table className="outil-table">
            <caption>Répartition de {formatNombre(r.total, 0)} heures</caption>
            <thead>
              <tr>
                <th scope="col">Type</th>
                <th scope="col">Part</th>
              </tr>
            </thead>
            <tbody>
              {r.parts.map((p) => (
                <tr key={p.cle}>
                  <th scope="row">{p.libelle}</th>
                  <td>{formatNombre(p.pct, 1)} %</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="retour faux">{CHAMPS_INVALIDES}</p>
        )}
      </div>
    </Outil>
  );
}
