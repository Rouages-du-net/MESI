import { useState } from 'react';
import { CHAINE, PANNES_CHAINE, RECHERCHE_INITIALE, tester } from '@/lib/operations';
import { Outil } from './commun';

/** Trouver le maillon en panne en le moins de tests possible. */
export default function RechercheMoitie() {
  const [tour, setTour] = useState(0);
  const [r, setR] = useState(RECHERCHE_INITIALE);
  const panne = PANNES_CHAINE[tour % PANNES_CHAINE.length];
  const trouve = r.min === r.max;
  return (
    <Outil titre="🔎 Trouvez le maillon en panne">
      <p className="outil-note">Un seul maillon est en panne. « Tester ici » vérifie que tout fonctionne jusqu’à ce maillon compris.</p>
      <table className="outil-table">
        <caption>Du poste client au stockage</caption>
        <thead><tr><th scope="col">Maillon</th><th scope="col">État</th><th scope="col">Test</th></tr></thead>
        <tbody>
          {CHAINE.map((m, i) => (
            <tr key={m}>
              <th scope="row">{i + 1}. {m}</th>
              <td>{i < r.min || i > r.max ? '✓ hors de cause' : trouve ? '❌ en panne' : '❓ suspect'}</td>
              <td>
                {!trouve && i >= r.min && i < r.max && (
                  <button type="button" className="outil-puce" aria-label={`Tester jusqu’à ${m}`} onClick={() => setR(tester(r, i, panne))}>Tester ici</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div aria-live="polite">
        {trouve ? (
          <p className={`retour ${r.tests <= 3 ? 'juste' : 'faux'}`}>
            Trouvé en {r.tests} test{r.tests > 1 ? 's' : ''} : {CHAINE[r.min]}. {r.tests < 3 ? 'Un peu de chance : la méthode en garantit 3.' : r.tests === 3 ? 'C’est ce que garantit la recherche par moitiés.' : 'En testant toujours au milieu, 3 suffisent.'}
          </p>
        ) : <p>{r.max - r.min + 1} suspects, {r.tests} test{r.tests > 1 ? 's' : ''}.</p>}
      </div>
      <button type="button" className="outil-bouton secondaire" onClick={() => { setTour(tour + 1); setR(RECHERCHE_INITIALE); }}>↺ Autre panne</button>
    </Outil>
  );
}
