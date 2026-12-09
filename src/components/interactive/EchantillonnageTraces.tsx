import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { bilanEchantillonnage, probabiliteAuMoinsUne } from '@/lib/centralisation';

const n = (x: number) => formatNombre(x, x < 10 ? 1 : 0);

/** Échantillonnage en tête ou en queue : combien de traces gardées, et combien d'erreurs. */
export default function EchantillonnageTraces() {
  const [rps, setRps] = useState('200');
  const [erreurPct, setErreurPct] = useState('0,1');
  const [tauxPct, setTauxPct] = useState(10);
  const [portees, setPortees] = useState('12');
  const id = useId();
  const r = lireNombre(rps);
  const e = lireNombre(erreurPct);
  const p = lireNombre(portees);
  const valide = r > 0 && e >= 0 && e <= 100 && p >= 1;
  const b = valide
    ? bilanEchantillonnage({ requetesParSeconde: r, tauxErreur: e / 100, taux: tauxPct / 100, porteesParTrace: p })
    : null;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🎯 Simulateur : échantillonner en tête ou en queue
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <label htmlFor={`${id}-r`}>Trafic</label>
          <input id={`${id}-r`} type="text" inputMode="decimal" size={6} value={rps} onChange={(ev) => setRps(ev.target.value)} />
          <span>requêtes/s</span>
          <label htmlFor={`${id}-e`}>dont en erreur</label>
          <input id={`${id}-e`} type="text" inputMode="decimal" size={4} value={erreurPct} onChange={(ev) => setErreurPct(ev.target.value)} />
          <span>%</span>
          <label htmlFor={`${id}-p`}>portées par trace</label>
          <input id={`${id}-p`} type="text" inputMode="decimal" size={3} value={portees} onChange={(ev) => setPortees(ev.target.value)} />
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-t`}>
            Taux d’échantillonnage : <strong>{tauxPct} %</strong>
          </label>
          <input id={`${id}-t`} type="range" min={1} max={100} step={1} value={tauxPct} onChange={(ev) => setTauxPct(Number(ev.target.value))} />
        </div>
        <div aria-live="polite">
          {b ? (
            <>
              <table className="outil-table">
                <caption>Par jour</caption>
                <thead>
                  <tr>
                    <th scope="col"></th>
                    <th scope="col">Traces gardées</th>
                    <th scope="col">Portées stockées</th>
                    <th scope="col">Traces d’erreur gardées</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Tout garder</th>
                    <td>{n(b.tracesParJour)}</td>
                    <td>{n(b.tracesParJour * p)}</td>
                    <td>{n(b.erreursParJour)}</td>
                  </tr>
                  <tr>
                    <th scope="row">En tête, {tauxPct} %</th>
                    <td>{n(b.tete.traces)}</td>
                    <td>{n(b.tete.portees)}</td>
                    <td>{n(b.tete.erreurs)}</td>
                  </tr>
                  <tr>
                    <th scope="row">En queue : toutes les erreurs, {tauxPct} % des autres</th>
                    <td>{n(b.queue.traces)}</td>
                    <td>{n(b.queue.portees)}</td>
                    <td>{n(b.queue.erreurs)}</td>
                  </tr>
                </tbody>
              </table>
              <p>
                Une erreur rare qui ne se produit que 3 fois dans la journée : avec l’échantillonnage en
                tête, la probabilité d’en garder au moins une trace est de{' '}
                <strong>{formatNombre(probabiliteAuMoinsUne(3, tauxPct / 100) * 100, 1)} %</strong> ; en
                queue, de 100 %.
              </p>
            </>
          ) : (
            <p className="retour faux">Trafic positif, taux d’erreur entre 0 et 100 %, au moins une portée par trace.</p>
          )}
        </div>
        <p className="outil-note">
          En tête, la décision est prise au début de la trace et voyage dans <code>traceparent</code> :
          simple, mais aveugle. En queue, le collecteur attend la fin de la trace : il garde les erreurs,
          mais doit conserver en mémoire toutes les portées en attente de décision. Dans les deux cas,
          les taux d’erreur et les latences se calculent sur les métriques, qui comptent tout.
        </p>
      </div>
    </section>
  );
}
