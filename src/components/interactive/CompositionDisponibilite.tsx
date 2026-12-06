import { useId, useState } from 'react';
import {
  composition,
  formatDuree,
  formatPct,
  HEURES_ANNEE,
  indisponibiliteAutoriseeMinutes,
  lireNombre,
  parallele,
  type Etage,
} from '@/lib/dispo';

interface Ligne {
  nom: string;
  pct: string;
  exemplaires: number;
}

const DEPART: Ligne[] = [
  { nom: 'DNS', pct: '99,99', exemplaires: 1 },
  { nom: 'Répartiteur de charge', pct: '99,99', exemplaires: 1 },
  { nom: 'Serveur d’application', pct: '99,9', exemplaires: 1 },
  { nom: 'Base de données', pct: '99,95', exemplaires: 1 },
];

/** Chaîne de composants en série, chaque étage pouvant être doublé ou triplé. */
export default function CompositionDisponibilite() {
  const [lignes, setLignes] = useState<Ligne[]>(DEPART);
  const id = useId();

  const etages: (Etage | null)[] = lignes.map((l) => {
    const p = lireNombre(l.pct);
    return Number.isNaN(p) || p <= 0 || p > 100 ? null : { nom: l.nom, dispo: p / 100, exemplaires: l.exemplaires };
  });
  const valides = etages.every((e) => e !== null);
  const total = valides ? composition(etages as Etage[]) : NaN;
  const dispoEtages = etages.map((e) => (e ? parallele(e.dispo, e.exemplaires) : NaN));
  const plusFaible = valides ? dispoEtages.indexOf(Math.min(...dispoEtages)) : -1;

  const maj = (i: number, champ: Partial<Ligne>) =>
    setLignes((ls) => ls.map((l, k) => (k === i ? { ...l, ...champ } : l)));

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔗 Composer un service : étages en série, exemplaires en parallèle
      </p>
      <div className="outil-corps">
        <table className="outil-table">
          <thead>
            <tr>
              <th scope="col">Étage</th>
              <th scope="col">Disponibilité d’un exemplaire</th>
              <th scope="col">Exemplaires</th>
              <th scope="col">Disponibilité de l’étage</th>
              <th scope="col">
                <span className="sr-only">Supprimer</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l, i) => (
              <tr key={i} className={i === plusFaible ? 'maillon-faible' : undefined}>
                <th scope="row">
                  <input
                    type="text"
                    value={l.nom}
                    aria-label={`Nom de l’étage ${i + 1}`}
                    onChange={(e) => maj(i, { nom: e.target.value })}
                  />
                </th>
                <td>
                  <span className="avec-unite">
                    <input
                      type="text"
                      inputMode="decimal"
                      size={7}
                      value={l.pct}
                      aria-label={`Disponibilité d’un exemplaire de « ${l.nom} », en %`}
                      onChange={(e) => maj(i, { pct: e.target.value })}
                    />{' '}
                    %
                  </span>
                </td>
                <td>
                  <select
                    value={l.exemplaires}
                    aria-label={`Nombre d’exemplaires de « ${l.nom} »`}
                    onChange={(e) => maj(i, { exemplaires: Number(e.target.value) })}
                  >
                    {[1, 2, 3].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  {Number.isNaN(dispoEtages[i]) ? '—' : formatPct(dispoEtages[i])}
                  {i === plusFaible && <span className="badge-faible"> maillon faible</span>}
                </td>
                <td>
                  <button
                    type="button"
                    className="outil-bouton secondaire"
                    aria-label={`Supprimer l’étage « ${l.nom} »`}
                    disabled={lignes.length <= 1}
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
            onClick={() => setLignes((ls) => [...ls, { nom: 'Nouvel étage', pct: '99,9', exemplaires: 1 }])}
          >
            + Ajouter un étage
          </button>
          <button type="button" className="outil-bouton secondaire" onClick={() => setLignes(DEPART)}>
            ↺ Revenir au départ
          </button>
        </div>
        <div aria-live="polite">
          {valides ? (
            <dl className="outil-resultats">
              <div>
                <dt>Disponibilité du service</dt>
                <dd>{formatPct(total)}</dd>
              </div>
              <div>
                <dt>Indisponibilité par an</dt>
                <dd>{formatDuree(indisponibiliteAutoriseeMinutes(total, HEURES_ANNEE))}</dd>
              </div>
              <div>
                <dt>Par mois</dt>
                <dd>{formatDuree(indisponibiliteAutoriseeMinutes(total, HEURES_ANNEE / 12))}</dd>
              </div>
            </dl>
          ) : (
            <p className="retour faux">Chaque disponibilité doit être un pourcentage entre 0 et 100.</p>
          )}
        </div>
        <p className="outil-note">
          Hypothèse : les pannes sont indépendantes. Deux serveurs dans la même baie, sur la même
          alimentation ou avec le même bug ne le sont pas : la redondance réelle est moins bonne que ce
          calcul.
        </p>
      </div>
    </section>
  );
}
