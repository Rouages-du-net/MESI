import { useId, useState } from 'react';
import {
  formatDuree,
  formatNombre,
  heuresAvantEpuisement,
  lireNombre,
  seuilAlerte,
  tauxDeConsommation,
} from '@/lib/dispo';

const ALERTES = [
  { part: 0.02, heures: 1, courte: '5 min', action: 'Appeler l’astreinte' },
  { part: 0.05, heures: 6, courte: '30 min', action: 'Appeler l’astreinte' },
  { part: 0.1, heures: 72, courte: '6 h', action: 'Ouvrir un ticket' },
];

/** Taux d'erreur observé → taux de consommation, temps avant épuisement, seuils d'alerte. */
export default function CalculateurBurnRate() {
  const [slo, setSlo] = useState('99,9');
  const [erreurs, setErreurs] = useState('1');
  const [jours, setJours] = useState(30);
  const id = useId();

  const objectif = lireNombre(slo) / 100;
  const taux = lireNombre(erreurs) / 100;
  const valide = objectif > 0 && objectif < 1 && taux >= 0 && taux <= 1;
  const burn = valide ? tauxDeConsommation(taux, objectif) : NaN;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔥 Calculateur : à quelle vitesse le budget brûle-t-il ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <label htmlFor={`${id}-slo`}>SLO</label>
          <input id={`${id}-slo`} type="text" inputMode="decimal" size={7} value={slo} onChange={(e) => setSlo(e.target.value)} />
          <span>%</span>
          <label htmlFor={`${id}-fenetre`}>sur</label>
          <select id={`${id}-fenetre`} value={jours} onChange={(e) => setJours(Number(e.target.value))}>
            {[7, 28, 30].map((n) => (
              <option key={n} value={n}>
                {n} jours
              </option>
            ))}
          </select>
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-err`}>Taux d’erreur observé en ce moment</label>
          <input id={`${id}-err`} type="text" inputMode="decimal" size={7} value={erreurs} onChange={(e) => setErreurs(e.target.value)} />
          <span>% des requêtes</span>
        </div>
        <div aria-live="polite">
          {valide ? (
            <dl className="outil-resultats">
              <div>
                <dt>Taux de consommation</dt>
                <dd>× {formatNombre(burn, 1)}</dd>
              </div>
              <div>
                <dt>Budget plein épuisé en</dt>
                <dd>{formatDuree(heuresAvantEpuisement(jours, burn) * 60)}</dd>
              </div>
            </dl>
          ) : (
            <p className="retour faux">SLO entre 0 et 100 % (exclus), taux d’erreur entre 0 et 100 %.</p>
          )}
        </div>
        <table className="outil-table">
          <caption>Alertes multi-fenêtres recommandées pour une fenêtre de {jours} jours</caption>
          <thead>
            <tr>
              <th scope="col">Alerte si…</th>
              <th scope="col">Taux de consommation</th>
              <th scope="col">Fenêtres (longue / courte)</th>
              <th scope="col">Action</th>
              <th scope="col">Déclenchée si ce taux dure ?</th>
            </tr>
          </thead>
          <tbody>
            {ALERTES.map((a) => {
              const seuil = seuilAlerte(a.part, jours, a.heures);
              return (
                <tr key={a.heures}>
                  <th scope="row">
                    {formatNombre(a.part * 100, 0)} % du budget en {formatDuree(a.heures * 60)}
                  </th>
                  <td>≥ {formatNombre(seuil, 1)}</td>
                  <td>
                    {formatDuree(a.heures * 60)} / {a.courte}
                  </td>
                  <td>{a.action}</td>
                  <td>{valide ? (burn >= seuil - 1e-6 ? 'oui' : 'non') : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
