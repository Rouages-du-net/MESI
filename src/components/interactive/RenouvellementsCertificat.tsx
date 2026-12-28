import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { DUREES_CERTIFICAT, renouvellementsParAn } from '@/lib/introduction';
import { Outil } from './commun';

/** Combien de renouvellements par an, selon la durée maximale des certificats ? */
export default function RenouvellementsCertificat() {
  const [marge, setMarge] = useState('15');
  const [certs, setCerts] = useState('20');
  const id = useId();
  const m = lireNombre(marge);
  const n = lireNombre(certs);
  const ok = m >= 0 && n >= 0;
  return (
    <Outil titre="📜 Combien de renouvellements par an ?">
      <div className="outil-ligne">
        <label htmlFor={`${id}-n`}>Nombre de certificats</label>
        <input id={`${id}-n`} type="text" inputMode="decimal" value={certs} onChange={(e) => setCerts(e.target.value)} />
        <label htmlFor={`${id}-m`}>Renouvelés quand il reste (jours)</label>
        <input id={`${id}-m`} type="text" inputMode="decimal" value={marge} onChange={(e) => setMarge(e.target.value)} />
      </div>
      <div aria-live="polite">
        {ok ? (
          <table className="outil-table">
            <caption>Renouvellements par an</caption>
            <thead>
              <tr>
                <th scope="col">Certificat émis</th>
                <th scope="col">Durée maximale</th>
                <th scope="col">Par certificat</th>
                <th scope="col">En tout</th>
              </tr>
            </thead>
            <tbody>
              {DUREES_CERTIFICAT.map((d) => {
                const r = renouvellementsParAn(d.jours, m);
                return (
                  <tr key={d.jours}>
                    <th scope="row">{d.depuis}</th>
                    <td>{d.jours} jours</td>
                    <td>{Number.isFinite(r) ? formatNombre(r, 1) : 'impossible'}</td>
                    <td>{Number.isFinite(r) ? formatNombre(r * n, 0) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className="retour faux">Indiquez deux nombres positifs.</p>
        )}
      </div>
    </Outil>
  );
}
