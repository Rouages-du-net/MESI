import { useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { DEPLOIEMENTS, indicateursDora } from '@/lib/operations';
import { Outil, Resultats } from './commun';

/** Les cinq indicateurs DORA calculés sur dix déploiements modifiables. */
export default function TableauDora() {
  const [l, setL] = useState(DEPLOIEMENTS);
  const r = indicateursDora(l, 20);
  return (
    <Outil titre="🚀 Un mois de déploiements">
      <table className="outil-table">
        <caption>Dix déploiements en 20 jours ouvrés</caption>
        <thead><tr><th scope="col">N°</th><th scope="col">Délai</th><th scope="col">Non prévu</th><th scope="col">Échec</th></tr></thead>
        <tbody>
          {l.map((d, i) => (
            <tr key={d.id}>
              <th scope="row">{d.id}</th>
              <td>{d.delaiHeures} h</td>
              <td>{d.reprise ? 'oui' : 'non'}</td>
              <td>
                <label>
                  <input type="checkbox" aria-label={`Échec du déploiement ${d.id}`} checked={d.echec} onChange={() => setL(l.map((x, k) => (k === i ? { ...x, echec: !x.echec, retablissementMin: x.retablissementMin ?? 60 } : x)))} />{' '}
                  {d.echec ? `${d.retablissementMin} min` : ''}
                </label>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div aria-live="polite">
        <Resultats lignes={[
          ['Fréquence', `${formatNombre(r.parSemaine, 1)} par semaine`],
          ['Délai de mise en production, médian', `${formatNombre(r.delaiMedian, 0)} h`],
          ['Taux d’échec', `${formatNombre(r.tauxEchec, 0)} %`],
          ['Rétablissement, médian', Number.isFinite(r.retablissementMedian) ? `${formatNombre(r.retablissementMedian, 0)} min` : 'aucun échec'],
          ['Taux de reprise', `${formatNombre(r.tauxReprise, 0)} %`],
        ]} />
      </div>
      <p className="outil-note">Un échec ajouté compte 60 minutes de rétablissement.</p>
    </Outil>
  );
}
