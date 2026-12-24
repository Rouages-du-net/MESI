import { useId, useState } from 'react';
import { EXEMPLES_ACTIVITE, NATURES, SITUATIONS, referentielsApplicables, type Situation } from '@/lib/referentiels';

/** Activités d'une entreprise → référentiels qui la concernent, et leur nature. */
export default function OrienteurReferentiels() {
  const [exemple, setExemple] = useState<number | null>(0);
  const [choix, setChoix] = useState<Situation[]>(EXEMPLES_ACTIVITE[0].choix);
  const id = useId();
  const liste = referentielsApplicables(choix);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🧭 Qu’est-ce qui s’applique à nous ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Exemples d’entreprises">
          {EXEMPLES_ACTIVITE.map((e, i) => (
            <button
              key={e.libelle}
              type="button"
              className="outil-puce"
              aria-pressed={exemple === i}
              onClick={() => {
                setExemple(i);
                setChoix(e.choix);
              }}
            >
              {e.libelle}
            </button>
          ))}
        </div>
        <fieldset className="outil-ligne">
          <legend>Ce que fait l’entreprise</legend>
          {SITUATIONS.map((s) => (
            <label key={s.cle}>
              <input
                type="checkbox"
                checked={choix.includes(s.cle)}
                onChange={(e) => {
                  setChoix(e.target.checked ? [...choix, s.cle] : choix.filter((c) => c !== s.cle));
                  setExemple(null);
                }}
              />{' '}
              {s.libelle}
            </label>
          ))}
        </fieldset>
        <div aria-live="polite">
          {liste.length === 0 ? (
            <p>Cochez au moins une activité.</p>
          ) : (
            <table className="outil-table">
              <caption>Référentiels à examiner, obligations légales d’abord</caption>
              <thead>
                <tr>
                  <th scope="col">Référentiel</th>
                  <th scope="col">Nature</th>
                  <th scope="col">Pourquoi</th>
                </tr>
              </thead>
              <tbody>
                {liste.map((r) => (
                  <tr key={r.nom}>
                    <th scope="row">{r.nom}</th>
                    <td>{NATURES.find((n) => n.cle === r.nature)!.libelle}</td>
                    <td>{r.pourquoi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
