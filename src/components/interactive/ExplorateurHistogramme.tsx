import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { histogramQuantile, type Tranche } from '@/lib/supervision';

interface Ligne {
  le: string;
  cumul: string;
}

const SCENARIOS: { libelle: string; lignes: Ligne[] }[] = [
  {
    libelle: 'Exposition d’exemple (/commande, 1 000 requêtes)',
    lignes: [
      { le: '0,1', cumul: '480' },
      { le: '0,25', cumul: '910' },
      { le: '0,5', cumul: '975' },
      { le: '1', cumul: '990' },
      { le: '+Inf', cumul: '1000' },
    ],
  },
  {
    libelle: 'Exercice : /produits (requêtes/s)',
    lignes: [
      { le: '0,25', cumul: '49' },
      { le: '1', cumul: '50' },
      { le: '+Inf', cumul: '50' },
    ],
  },
  {
    libelle: 'Exercice : /commande (requêtes/s)',
    lignes: [
      { le: '0,25', cumul: '5' },
      { le: '1', cumul: '7,5' },
      { le: '+Inf', cumul: '10' },
    ],
  },
];

const CENTILES = [0.5, 0.9, 0.95, 0.99];

const lireBorne = (s: string) => (/^\+?inf$/i.test(s.trim()) ? Infinity : lireNombre(s));

/** Centiles approchés d'un histogramme cumulatif, calculés comme histogram_quantile(). */
export default function ExplorateurHistogramme() {
  const [lignes, setLignes] = useState<Ligne[]>(SCENARIOS[0].lignes);
  const id = useId();
  const tranches: Tranche[] = lignes.map((l) => ({ le: lireBorne(l.le), cumul: lireNombre(l.cumul) }));
  const triees = [...tranches].sort((a, b) => a.le - b.le);
  const erreurs: string[] = [];
  if (tranches.some((t) => Number.isNaN(t.le) || Number.isNaN(t.cumul) || t.cumul < 0)) erreurs.push('Bornes et effectifs doivent être des nombres positifs.');
  if (triees.at(-1)?.le !== Infinity) erreurs.push('Il faut une tranche +Inf, qui compte toutes les mesures.');
  if (triees.some((t, i) => i > 0 && t.cumul < triees[i - 1].cumul)) erreurs.push('Les effectifs sont cumulatifs : ils ne peuvent pas diminuer d’une tranche à la suivante.');
  const total = triees.at(-1)?.cumul ?? 0;
  if (!erreurs.length && !(total > 0)) erreurs.push('La tranche +Inf doit compter au moins une mesure.');
  const derniereFinie = triees.length >= 2 ? triees[triees.length - 2] : undefined;
  const maj = (i: number, champ: Partial<Ligne>) => setLignes(lignes.map((l, k) => (k === i ? { ...l, ...champ } : l)));

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        📶 Explorateur : du histogramme au centile
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Histogrammes">
          {SCENARIOS.map((s) => (
            <button key={s.libelle} type="button" className="outil-puce" aria-pressed={s.lignes === lignes} onClick={() => setLignes(s.lignes)}>
              {s.libelle}
            </button>
          ))}
        </div>
        <table className="outil-table">
          <caption>Tranches cumulatives : nombre de mesures inférieures ou égales à la borne</caption>
          <thead>
            <tr>
              <th scope="col">Borne le (s)</th>
              <th scope="col">Effectif cumulé</th>
              <th scope="col">Dans la tranche</th>
              <th scope="col">
                <span className="sr-only">Supprimer</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l, i) => {
              const t = tranches[i];
              const k = triees.indexOf(t);
              const dans = k > 0 ? t.cumul - triees[k - 1].cumul : t.cumul;
              return (
                <tr key={i}>
                  <td>
                    <input type="text" inputMode="decimal" aria-label={`Borne de la tranche ${i + 1}`} value={l.le} onChange={(e) => maj(i, { le: e.target.value })} />
                  </td>
                  <td>
                    <input type="text" inputMode="decimal" aria-label={`Effectif cumulé de la tranche ${i + 1}`} value={l.cumul} onChange={(e) => maj(i, { cumul: e.target.value })} />
                  </td>
                  <td>{Number.isFinite(dans) ? formatNombre(dans, 1) : '—'}</td>
                  <td>
                    <button type="button" className="outil-bouton secondaire" disabled={lignes.length <= 2} onClick={() => setLignes(lignes.filter((_, k2) => k2 !== i))}>
                      <span aria-hidden="true">✕</span>
                      <span className="sr-only">Supprimer la tranche {i + 1}</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="outil-ligne">
          <button type="button" className="outil-bouton" disabled={lignes.length >= 10} onClick={() => setLignes([...lignes, { le: '', cumul: '' }])}>
            Ajouter une tranche
          </button>
        </div>
        <div aria-live="polite">
          {erreurs.length ? (
            erreurs.map((e) => (
              <p key={e} className="retour faux">
                {e}
              </p>
            ))
          ) : (
            <table className="outil-table">
              <caption>Centiles calculés comme histogram_quantile()</caption>
              <thead>
                <tr>
                  <th scope="col">Centile</th>
                  <th scope="col">Résultat (s)</th>
                  <th scope="col">Lecture</th>
                </tr>
              </thead>
              <tbody>
                {CENTILES.map((q) => {
                  const v = histogramQuantile(q, tranches);
                  const auDela = derniereFinie !== undefined && q * total > derniereFinie.cumul;
                  return (
                    <tr key={q} className={auDela ? 'maillon-faible' : ''}>
                      <th scope="row">p{q * 100}</th>
                      <td>{formatNombre(v, 3)}</td>
                      <td>
                        {auDela ? (
                          <span className="badge-faible">
                            Trompeur : le centile est au-delà de {formatNombre(derniereFinie!.le, 2)} s, on ne sait pas de combien.
                          </span>
                        ) : (
                          'Interpolation linéaire dans la tranche'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <p className="outil-note">
          Le rang visé est q × total. Dans la tranche qui contient ce rang, la fonction suppose les
          mesures réparties uniformément et interpole. Si le rang tombe dans la tranche +Inf, elle
          renvoie la borne de la dernière tranche finie. Résultats comparés à ceux de Prometheus 2.45.
        </p>
      </div>
    </section>
  );
}
