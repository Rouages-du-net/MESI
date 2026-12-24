import { useId, useState } from 'react';
import { conservationFiscale, formatDate, lireDate } from '@/lib/rgpd';

/** Fin de conservation d'un document fiscal, avec le passage de six à dix ans (loi n° 2026-534). */
export default function ConservationFiscale() {
  const [saisie, setSaisie] = useState('2021-03-10');
  const id = useId();
  const t = lireDate(saisie);
  const r = Number.isNaN(t) ? null : conservationFiscale(t);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🧾 Document fiscal : six ou dix ans ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <label htmlFor={`${id}-d`}>Date d’établissement du document</label>
          <input id={`${id}-d`} type="date" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
        </div>
        <div aria-live="polite">
          {r ? (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Fin des six ans</dt>
                  <dd>{formatDate(r.finSixAns)}</dd>
                </div>
                <div>
                  <dt>Durée applicable</dt>
                  <dd>{r.annees} ans</dd>
                </div>
                <div>
                  <dt>À conserver jusqu’au</dt>
                  <dd>{formatDate(r.fin)}</dd>
                </div>
              </dl>
              {r.limite && (
                <p className="retour faux">
                  Cas limite : les six ans expirent le jour même du changement. Conservez dix ans par prudence.
                </p>
              )}
            </>
          ) : (
            <p className="retour faux">Indiquez une date valide.</p>
          )}
        </div>
        <p className="outil-note">
          Livre des procédures fiscales, art. L. 102 B, et loi n° 2026-534, art. 36. Une facture est aussi une pièce
          justificative comptable : le code de commerce (art. L. 123-22) impose déjà dix ans.
        </p>
      </div>
    </section>
  );
}
