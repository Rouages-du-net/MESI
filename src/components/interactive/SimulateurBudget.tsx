import { useId, useState } from 'react';
import {
  budgetMinutes,
  budgetRestantPct,
  formatDuree,
  formatNombre,
  lireNombre,
  minutesConsommees,
  politique,
  type Incident,
} from '@/lib/dispo';

interface Ligne {
  libelle: string;
  jour: string;
  duree: string;
  impact: string;
}

const SCENARIOS: Record<string, { libelle: string; jours: number; lignes: Ligne[] }> = {
  fevrier: {
    libelle: 'Février (exercice du chapitre)',
    jours: 28,
    lignes: [
      { libelle: 'Panne de la base de données', jour: '5', duree: '45', impact: '100' },
      { libelle: 'Déploiement raté', jour: '12', duree: '20', impact: '100' },
      { libelle: 'Attaque par déni de service', jour: '18', duree: '150', impact: '100' },
      { libelle: 'Coupure réseau', jour: '25', duree: '15', impact: '100' },
    ],
  },
  partiel: {
    libelle: 'Mois de pannes partielles',
    jours: 30,
    lignes: [
      { libelle: 'Lenteurs sur le paiement', jour: '3', duree: '60', impact: '20' },
      { libelle: 'Une zone hors service', jour: '11', duree: '30', impact: '33' },
      { libelle: 'Bug d’affichage mobile', jour: '19', duree: '120', impact: '5' },
    ],
  },
  vide: { libelle: 'Mois vierge', jours: 30, lignes: [] },
};

const OBJECTIFS = ['99', '99,5', '99,9', '99,95', '99,99'];

const LARGEUR = 560;
const HAUTEUR = 260;
const MARGE = { haut: 14, droite: 16, bas: 34, gauche: 64 };

/** Fenêtre de N jours, incidents saisis, consommation du budget jour après jour. */
export default function SimulateurBudget({ scenario = 'fevrier' }: { scenario?: keyof typeof SCENARIOS }) {
  const [objectifSaisi, setObjectifSaisi] = useState('99,9');
  const [jours, setJours] = useState(SCENARIOS[scenario].jours);
  const [lignes, setLignes] = useState<Ligne[]>(SCENARIOS[scenario].lignes);
  const id = useId();

  const objectif = lireNombre(objectifSaisi) / 100;
  const incidents: Incident[] = lignes
    .map((l) => ({
      libelle: l.libelle,
      jour: lireNombre(l.jour),
      dureeMinutes: lireNombre(l.duree),
      impact: lireNombre(l.impact) / 100,
    }))
    .filter(
      (i) =>
        Number.isInteger(i.jour) &&
        i.jour >= 1 &&
        i.jour <= jours &&
        i.dureeMinutes >= 0 &&
        i.impact >= 0 &&
        i.impact <= 1,
    );
  const ignores = lignes.length - incidents.length;

  const budget = budgetMinutes(objectif, jours);
  const consomme = minutesConsommees(incidents);
  const restant = budgetRestantPct(objectif, jours, incidents);
  const pol = politique(restant);

  // Budget restant (en %) à la fin de chaque jour
  const serie = Array.from({ length: jours + 1 }, (_, j) =>
    budgetRestantPct(
      objectif,
      jours,
      incidents.filter((i) => i.jour <= j),
    ),
  );
  const yMin = Math.min(0, Math.floor(Math.min(...serie) / 100) * 100);
  const x = (j: number) => MARGE.gauche + (j / jours) * (LARGEUR - MARGE.gauche - MARGE.droite);
  const y = (v: number) => MARGE.haut + ((100 - v) / (100 - yMin)) * (HAUTEUR - MARGE.haut - MARGE.bas);
  const escalier = serie
    .map((v, j) => (j === 0 ? `M${x(0)},${y(v)}` : `H${x(j)}V${y(v)}`))
    .join('');
  const graduations = Array.from({ length: (100 - yMin) / 50 + 1 }, (_, k) => 100 - k * 50).filter(
    (v) => (100 - yMin) / 50 <= 8 || v % 100 === 0,
  );

  const maj = (i: number, champ: Partial<Ligne>) =>
    setLignes((ls) => ls.map((l, k) => (k === i ? { ...l, ...champ } : l)));

  const objectifValide = objectif > 0 && objectif < 1;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        📉 Simulateur : où en est le budget d’erreur ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <label htmlFor={`${id}-scenario`}>Scénario</label>
          <select
            id={`${id}-scenario`}
            defaultValue={scenario}
            onChange={(e) => {
              const s = SCENARIOS[e.target.value];
              setJours(s.jours);
              setLignes(s.lignes);
            }}
          >
            {Object.entries(SCENARIOS).map(([k, s]) => (
              <option key={k} value={k}>
                {s.libelle}
              </option>
            ))}
          </select>
          <label htmlFor={`${id}-slo`}>SLO</label>
          <select id={`${id}-slo`} value={objectifSaisi} onChange={(e) => setObjectifSaisi(e.target.value)}>
            {OBJECTIFS.map((o) => (
              <option key={o} value={o}>
                {o} %
              </option>
            ))}
          </select>
          <label htmlFor={`${id}-fenetre`}>Fenêtre</label>
          <select id={`${id}-fenetre`} value={jours} onChange={(e) => setJours(Number(e.target.value))}>
            {[7, 28, 30, 31].map((n) => (
              <option key={n} value={n}>
                {n} jours
              </option>
            ))}
          </select>
        </div>

        <table className="outil-table">
          <caption className="sr-only">Incidents de la fenêtre</caption>
          <thead>
            <tr>
              <th scope="col">Incident</th>
              <th scope="col">Jour</th>
              <th scope="col">Durée (min)</th>
              <th scope="col">Utilisateurs touchés (%)</th>
              <th scope="col">
                <span className="sr-only">Supprimer</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l, i) => (
              <tr key={i}>
                <th scope="row">
                  <input
                    type="text"
                    value={l.libelle}
                    aria-label={`Libellé de l’incident ${i + 1}`}
                    onChange={(e) => maj(i, { libelle: e.target.value })}
                  />
                </th>
                {(['jour', 'duree', 'impact'] as const).map((champ) => (
                  <td key={champ}>
                    <input
                      type="text"
                      inputMode="decimal"
                      size={5}
                      value={l[champ]}
                      aria-label={`${{ jour: 'Jour', duree: 'Durée en minutes', impact: 'Pourcentage d’utilisateurs touchés' }[champ]} de « ${l.libelle} »`}
                      onChange={(e) => maj(i, { [champ]: e.target.value })}
                    />
                  </td>
                ))}
                <td>
                  <button
                    type="button"
                    className="outil-bouton secondaire"
                    aria-label={`Supprimer « ${l.libelle} »`}
                    onClick={() => setLignes((ls) => ls.filter((_, k) => k !== i))}
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="outil-ligne">
          <button
            type="button"
            className="outil-bouton"
            onClick={() =>
              setLignes((ls) => [...ls, { libelle: 'Nouvel incident', jour: '1', duree: '10', impact: '100' }])
            }
          >
            + Ajouter un incident
          </button>
        </div>

        <div aria-live="polite">
          {!objectifValide ? null : (
            <>
              {ignores > 0 && (
                <p className="retour faux">
                  {ignores} incident{ignores > 1 ? 's' : ''} ignoré{ignores > 1 ? 's' : ''} : jour hors de la
                  fenêtre ou valeur illisible.
                </p>
              )}
              <dl className="outil-resultats">
                <div>
                  <dt>Budget de la fenêtre</dt>
                  <dd>{formatDuree(budget)}</dd>
                </div>
                <div>
                  <dt>Consommé</dt>
                  <dd>
                    {formatDuree(consomme)} ({formatNombre((consomme / budget) * 100, 0)} %)
                  </dd>
                </div>
                <div>
                  <dt>Restant</dt>
                  <dd>{restant >= 0 ? formatDuree(budget - consomme) : `dépassé de ${formatDuree(consomme - budget)}`}</dd>
                </div>
                <div className={`politique politique-${pol.niveau}`}>
                  <dt>Politique</dt>
                  <dd>
                    {pol.niveau.toUpperCase()} — {pol.consigne}
                  </dd>
                </div>
              </dl>
            </>
          )}
        </div>

        {objectifValide && (
          <svg
            className="outil-graphe"
            viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
            role="img"
            aria-label={`Budget restant jour après jour : ${formatNombre(restant, 0)} % à la fin de la fenêtre de ${jours} jours.`}
          >
            {graduations.map((v) => (
              <g key={v}>
                <line x1={MARGE.gauche} x2={LARGEUR - MARGE.droite} y1={y(v)} y2={y(v)} className={v === 0 ? 'axe-zero' : 'grille'} />
                <text x={MARGE.gauche - 8} y={y(v) + 5} textAnchor="end">
                  {v} %
                </text>
              </g>
            ))}
            {[0, Math.round(jours / 2), jours].map((j) => (
              <text key={j} x={x(j)} y={HAUTEUR - 10} textAnchor="middle">
                J{j}
              </text>
            ))}
            <line x1={x(0)} y1={y(100)} x2={x(jours)} y2={y(0)} className="ideal" />
            <path d={escalier} className="courbe" />
          </svg>
        )}
        <p className="outil-note">
          Trait plein : budget restant à la fin de chaque jour. Pointillés : consommation régulière qui
          épuiserait le budget pile à la fin de la fenêtre. Une panne partielle compte au prorata des
          utilisateurs touchés.
        </p>
      </div>
    </section>
  );
}
