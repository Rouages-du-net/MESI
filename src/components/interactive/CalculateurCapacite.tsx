import { useId, useState } from 'react';
import { formatNombre, lireNombre, noeudsNecessaires, utilisationApresPerte } from '@/lib/dispo';

/** Combien de nœuds pour absorber le pic de charge même après une ou deux pertes ? */
export default function CalculateurCapacite() {
  const [noeuds, setNoeuds] = useState(3);
  const [capacite, setCapacite] = useState('400');
  const [charge, setCharge] = useState('1000');
  const [seuil, setSeuil] = useState('80');
  const id = useId();

  const cap = lireNombre(capacite);
  const ch = lireNombre(charge);
  const umax = lireNombre(seuil) / 100;
  const valide = cap > 0 && ch >= 0 && umax > 0 && umax <= 1;

  const lignes = [0, 1, 2].filter((p) => p < noeuds);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🧱 Calculateur : la charge tient-elle quand un nœud tombe ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <label htmlFor={`${id}-n`}>Nœuds actifs</label>
          <select id={`${id}-n`} value={noeuds} onChange={(e) => setNoeuds(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <label htmlFor={`${id}-cap`}>capacité par nœud</label>
          <input id={`${id}-cap`} type="text" inputMode="decimal" size={6} value={capacite} onChange={(e) => setCapacite(e.target.value)} />
          <span>req/s</span>
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-charge`}>Charge au pic</label>
          <input id={`${id}-charge`} type="text" inputMode="decimal" size={6} value={charge} onChange={(e) => setCharge(e.target.value)} />
          <span>req/s</span>
          <label htmlFor={`${id}-seuil`}>utilisation maximale visée</label>
          <input id={`${id}-seuil`} type="text" inputMode="decimal" size={4} value={seuil} onChange={(e) => setSeuil(e.target.value)} />
          <span>%</span>
        </div>
        <div aria-live="polite">
          {!valide ? (
            <p className="retour faux">Capacité et charge positives, utilisation entre 1 et 100 %.</p>
          ) : (
            <>
              <table className="outil-table">
                <thead>
                  <tr>
                    <th scope="col">Situation</th>
                    <th scope="col">Nœuds restants</th>
                    <th scope="col">Utilisation de chaque nœud</th>
                    <th scope="col">Verdict</th>
                  </tr>
                </thead>
                <tbody>
                  {lignes.map((p) => {
                    const u = utilisationApresPerte(noeuds, cap, ch, p);
                    const verdict = u > 1 ? '❌ saturé : requêtes rejetées ou très lentes' : u > umax ? '⚠️ au-dessus du seuil' : '✅ tient';
                    return (
                      <tr key={p}>
                        <th scope="row">{p === 0 ? 'Normal' : `Perte de ${p} nœud${p > 1 ? 's' : ''}`}</th>
                        <td>{noeuds - p}</td>
                        <td>{Number.isFinite(u) ? `${formatNombre(u * 100, 0)} %` : '—'}</td>
                        <td>{Number.isFinite(u) ? verdict : '❌ plus aucun nœud'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <dl className="outil-resultats">
                <div>
                  <dt>Nœuds pour tenir une perte (N+1)</dt>
                  <dd>{noeudsNecessaires(ch, cap, 1, umax)}</dd>
                </div>
                <div>
                  <dt>Nœuds pour tenir deux pertes (N+2)</dt>
                  <dd>{noeudsNecessaires(ch, cap, 2, umax)}</dd>
                </div>
              </dl>
            </>
          )}
        </div>
        <p className="outil-note">
          La perte d’un nœud reporte sa charge sur les autres. Un groupe actif-actif dont chaque nœud
          tourne à 90 % en temps normal ne survit pas à une panne : il passe de « redondant » à
          « saturé ».
        </p>
      </div>
    </section>
  );
}
