import { useId, useState } from 'react';
import {
  delaiFranchissementMin,
  heureMinute,
  incrementsScenario,
  periodeFiring,
  seuilRegle,
  simulerBudget,
  simulerSeuilSimple,
  type RegleBudget,
} from '@/lib/alertes';
import { formatNombre } from '@/lib/dispo';

// Mêmes conventions que le test promtool de l'exercice final : t = 0 à 12:45, 300 validations
// par minute, premières erreurs à 14:01 (t = 76).
const ORIGINE = 12 * 60 + 45;
const DEBUT = 76;
const HORIZON = 150;
const DEBIT = 300;

const SCENARIOS = [
  { libelle: 'Incident du 16 février', part: 60, duree: 16 },
  { libelle: 'Panne franche', part: 100, duree: 16 },
  { libelle: 'Erreurs modérées', part: 25, duree: 16 },
  { libelle: 'Pic bref', part: 50, duree: 2 },
];

const LARGEUR = 640;
const HAUTEUR = 220;
const MARGE = { gauche: 48, droite: 12, haut: 12, bas: 30 };
const T0 = 66;
const T1 = 116;

/** Une alerte multi-fenêtres sur la consommation du budget d'erreur, minute par minute. */
export default function SimulateurRegleAlerte() {
  const [part, setPart] = useState(60);
  const [duree, setDuree] = useState(16);
  const [slo, setSlo] = useState(0.995);
  const [pour, setPour] = useState(2);
  const id = useId();

  const regle: RegleBudget = { objectif: slo, facteur: 14.4, longue: 60, courte: 5, pour };
  const seuil = seuilRegle(regle);
  const { total, erreurs } = incrementsScenario({ debit: DEBIT, debut: DEBUT, duree, part: part / 100, horizon: HORIZON });
  const sim = simulerBudget(erreurs, total, regle);
  const naive = simulerSeuilSimple(erreurs, total, 0.05, 5, 0);
  const p = periodeFiring(sim.etats);
  const n = periodeFiring(naive.etats);
  const pending = sim.etats.indexOf('pending');
  const delai = delaiFranchissementMin(part / 100, regle);
  const h = (t: number | null) => (t === null ? 'jamais' : heureMinute(t, ORIGINE));

  const maxY = Math.max(0.2, Math.ceil(Math.max(...sim.tauxCourt) * 10) / 10);
  const x = (t: number) => MARGE.gauche + ((t - T0) / (T1 - T0)) * (LARGEUR - MARGE.gauche - MARGE.droite);
  const y = (v: number) => HAUTEUR - MARGE.bas - (v / maxY) * (HAUTEUR - MARGE.haut - MARGE.bas);
  const chemin = (serie: number[]) =>
    serie
      .slice(T0, T1 + 1)
      .map((v, i) => `${i ? 'L' : 'M'}${x(T0 + i).toFixed(1)},${y(v).toFixed(1)}`)
      .join(' ');
  const graduations = [0, maxY / 2, maxY];

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        ⏰ Simulateur : quand l’alerte de budget d’erreur sonne-t-elle ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Scénarios">
          {SCENARIOS.map((s) => (
            <button
              key={s.libelle}
              type="button"
              className="outil-puce"
              aria-pressed={s.part === part && s.duree === duree}
              onClick={() => {
                setPart(s.part);
                setDuree(s.duree);
              }}
            >
              {s.libelle}
            </button>
          ))}
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-part`}>
            Validations en erreur à partir de 14:01 : <strong>{part} %</strong>
          </label>
          <input id={`${id}-part`} type="range" min={5} max={100} step={5} value={part} onChange={(e) => setPart(Number(e.target.value))} />
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-duree`}>
            Durée des erreurs : <strong>{duree} min</strong>
          </label>
          <input id={`${id}-duree`} type="range" min={1} max={60} value={duree} onChange={(e) => setDuree(Number(e.target.value))} />
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-slo`}>SLO</label>
          <select id={`${id}-slo`} value={slo} onChange={(e) => setSlo(Number(e.target.value))}>
            <option value={0.995}>99,5 % (validation de commande)</option>
            <option value={0.999}>99,9 % (boutique entière)</option>
          </select>
          <label htmlFor={`${id}-pour`}>
            <code>for</code>
          </label>
          <select id={`${id}-pour`} value={pour} onChange={(e) => setPour(Number(e.target.value))}>
            {[0, 2, 5, 10].map((v) => (
              <option key={v} value={v}>
                {v} min
              </option>
            ))}
          </select>
        </div>
        <svg
          className="outil-graphe"
          viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
          role="img"
          aria-label={`Taux d'erreur sur 1 h et sur 5 min, de ${heureMinute(T0, ORIGINE)} à ${heureMinute(T1, ORIGINE)}, comparés au seuil de ${formatNombre(seuil * 100, 2)} %. Alerte déclenchée : ${p.debut === null ? 'jamais' : `de ${h(p.debut)} à ${h(p.fin)}`}.`}
        >
          {p.debut !== null && (
            <rect
              x={x(Math.max(p.debut, T0))}
              y={MARGE.haut}
              width={Math.max(0, x(Math.min(p.fin! + 1, T1)) - x(Math.max(p.debut, T0)))}
              height={HAUTEUR - MARGE.haut - MARGE.bas}
              style={{ fill: 'var(--sl-color-red-low)' }}
            />
          )}
          {graduations.map((v) => (
            <g key={v}>
              <line x1={MARGE.gauche} x2={LARGEUR - MARGE.droite} y1={y(v)} y2={y(v)} className={v === 0 ? 'axe-zero' : 'grille'} />
              <text x={MARGE.gauche - 6} y={y(v) + 5} textAnchor="end">
                {formatNombre(v * 100, 0)} %
              </text>
            </g>
          ))}
          {[T0, 76, 86, 96, 106, T1].map((t) => (
            <text key={t} x={x(t)} y={HAUTEUR - 8} textAnchor={t === T1 ? 'end' : 'middle'}>
              {heureMinute(t, ORIGINE)}
            </text>
          ))}
          <line x1={MARGE.gauche} x2={LARGEUR - MARGE.droite} y1={y(seuil)} y2={y(seuil)} className="ideal" />
          <path d={chemin(sim.tauxCourt)} className="courbe" style={{ strokeWidth: 1.5, strokeDasharray: '2 3' }} />
          <path d={chemin(sim.tauxLong)} className="courbe" />
        </svg>
        <p className="outil-note">
          Trait plein : taux d’erreur sur 1 h. Pointillés fins : sur 5 min. Tirets : seuil de
          14,4 × budget = {formatNombre(seuil * 100, 2)} %. Zone colorée : alerte déclenchée (état{' '}
          <em>firing</em>).
        </p>
        <dl className="outil-resultats" aria-live="polite">
          <div>
            <dt>Seuil franchi sur les deux fenêtres (pending)</dt>
            <dd>{h(pending < 0 ? null : pending)}</dd>
          </div>
          <div className={p.debut === null ? 'depasse' : 'tenu'}>
            <dt>Astreinte appelée (firing)</dt>
            <dd>
              {h(p.debut)}
              {p.debut !== null && ` (${p.debut - DEBUT} min après les premières erreurs)`}
            </dd>
          </div>
          <div>
            <dt>Alerte résolue</dt>
            <dd>{p.fin === null ? '—' : h(p.fin + 1)}</dd>
          </div>
          <div>
            <dt>Délai théorique : seuil × 60 min ÷ part d’erreurs</dt>
            <dd>{Number.isFinite(delai) ? `${formatNombre(delai, 1)} min` : 'jamais (part sous le seuil)'}</dd>
          </div>
          <div>
            <dt>Alerte naïve « plus de 5 % sur 5 min », sans for</dt>
            <dd>{n.debut === null ? 'jamais' : `${h(n.debut)} à ${h(n.fin)}`}</dd>
          </div>
        </dl>
        <p className="outil-note">
          Modèle : 300 validations par minute, taux calculés comme le rapport de deux{' '}
          <code>rate()</code> de Prometheus 2.x (incréments des 60 ou des 5 dernières minutes). Avec
          les séries de l’exercice final, promtool 2.45 donne les mêmes heures.
        </p>
      </div>
    </section>
  );
}
