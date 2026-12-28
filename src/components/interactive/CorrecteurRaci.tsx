import { useState } from 'react';
import { LETTRES, RACI_A_CORRIGER, ROLES, defautsRaci, type Lettre } from '@/lib/organisation';
import { Outil } from './commun';

/** Matrice RACI à corriger : un seul A par ligne, au moins un R. */
export default function CorrecteurRaci() {
  const [lignes, setLignes] = useState(RACI_A_CORRIGER);
  const changer = (i: number, j: number, v: Lettre) =>
    setLignes(lignes.map((l, k) => (k === i ? { ...l, roles: l.roles.map((r, m) => (m === j ? v : r)) } : l)));
  const defauts = lignes.map(defautsRaci);
  const reste = defauts.filter((d) => d.length > 0).length;
  return (
    <Outil titre="🧩 Une matrice à corriger">
      <p className="outil-note">R : réalise. A : rend compte. C : consulté avant. I : informé après.</p>
      <table className="outil-table">
        <caption>Qui fait quoi ?</caption>
        <thead>
          <tr>
            <th scope="col">Activité</th>
            {ROLES.map((r) => (
              <th scope="col" key={r}>{r}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lignes.map((l, i) => (
            <tr key={l.activite}>
              <th scope="row">{l.activite}</th>
              {l.roles.map((r, j) => (
                <td key={ROLES[j]}>
                  <select aria-label={`${l.activite}, ${ROLES[j]}`} value={r} onChange={(e) => changer(i, j, e.target.value as Lettre)}>
                    {LETTRES.map((x) => (
                      <option key={x} value={x}>{x || '–'}</option>
                    ))}
                  </select>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div aria-live="polite">
        {reste === 0 ? (
          <p className="retour juste">Chaque activité a un responsable et quelqu’un pour la réaliser. Reste à vérifier que les personnes sont d’accord.</p>
        ) : (
          <ul className="retour faux" style={{ paddingLeft: "1.2rem" }}>
            {lignes.map((l, i) => defauts[i].length > 0 && (
              <li key={l.activite}><strong>{l.activite}</strong> : {defauts[i].join(' ; ')}.</li>
            ))}
          </ul>
        )}
      </div>
      <button type="button" className="outil-bouton secondaire" onClick={() => setLignes(RACI_A_CORRIGER)}>↺ Recommencer</button>
    </Outil>
  );
}
