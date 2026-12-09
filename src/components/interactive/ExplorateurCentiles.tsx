import { useId, useMemo, useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { centile, dureesSimulees, moyenne } from '@/lib/supervision';

const PRESETS = [
  { libelle: 'Aucune requête bloquée', part: 0 },
  { libelle: '2 % bloquées', part: 2 },
  { libelle: '5 % bloquées (exemple du livre)', part: 5 },
  { libelle: '15 % bloquées', part: 15 },
];

const ms = (x: number) => `${formatNombre(x, 0)} ms`;

/** Moyenne contre centiles : 1 000 requêtes dont une part reste bloquée sur un verrou. */
export default function ExplorateurCentiles() {
  const [part, setPart] = useState(5);
  const [lente, setLente] = useState(3000);
  const id = useId();
  const d = useMemo(
    () => dureesSimulees({ total: 1000, partLentes: part / 100, normaleMs: 120, ecartNormaleMs: 20, lenteMs: lente, ecartLenteMs: (lente * 2) / 15 }),
    [part, lente],
  );
  const stats = [
    { nom: 'Moyenne', v: moyenne(d) },
    { nom: 'p50 (médiane)', v: centile(d, 50) },
    { nom: 'p90', v: centile(d, 90) },
    { nom: 'p95', v: centile(d, 95) },
    { nom: 'p99', v: centile(d, 99) },
    { nom: 'Maximum', v: Math.max(...d) },
  ];
  const echelle = Math.max(...stats.map((s) => s.v));
  const lentes = Math.round(10 * part);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        📊 Explorateur : moyenne et centiles de 1 000 requêtes
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Situations">
          {PRESETS.map((p) => (
            <button key={p.part} type="button" className="outil-puce" aria-pressed={p.part === part} onClick={() => setPart(p.part)}>
              {p.libelle}
            </button>
          ))}
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-part`}>
            Requêtes bloquées : <strong>{part} %</strong> ({lentes} sur 1 000) ; les autres durent 120 ms environ
          </label>
          <input id={`${id}-part`} type="range" min={0} max={30} step={1} value={part} onChange={(e) => setPart(Number(e.target.value))} />
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-lente`}>
            Durée d’une requête bloquée : <strong>{ms(lente)}</strong> environ
          </label>
          <input id={`${id}-lente`} type="range" min={500} max={10000} step={500} value={lente} onChange={(e) => setLente(Number(e.target.value))} />
        </div>
        <table className="outil-table" aria-live="polite">
          <caption className="sr-only">Statistiques des durées</caption>
          <thead>
            <tr>
              <th scope="col">Statistique</th>
              <th scope="col">Valeur</th>
              <th scope="col">
                <span className="sr-only">Barre</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.nom}>
                <th scope="row">{s.nom}</th>
                <td className="avec-unite">{ms(s.v)}</td>
                <td style={{ width: '50%' }}>
                  <span className="barre" style={{ width: `${(s.v / echelle) * 100}%` }} aria-hidden="true" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="outil-note">
          Durées réparties selon deux lois normales (120 ± 20 ms, et la durée choisie ± 13 %), sans
          tirage au hasard : les résultats sont reproductibles. Centiles calculés par la méthode du
          rang le plus proche.
        </p>
      </div>
    </section>
  );
}
