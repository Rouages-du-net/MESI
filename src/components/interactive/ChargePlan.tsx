import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { PLAN_PME, chargePlan } from '@/lib/operations';
import { Outil, Puces, Resultats } from './commun';

/** Le plan de maintenance tient-il dans les jours achetés ? */
export default function ChargePlan() {
  const id = useId();
  const [fois, setFois] = useState(() => PLAN_PME.map((l) => String(l.fois)));
  const [jours, setJours] = useState(2);
  const n = fois.map(lireNombre);
  const ok = n.every((x) => Number.isFinite(x) && x >= 0);
  const r = chargePlan(PLAN_PME.map((l, i) => ({ ...l, fois: n[i] })), jours);
  return (
    <Outil titre="🗓️ Le plan tient-il dans le budget ?">
      <Puces legende="Jours achetés par mois :" choix={[1, 2, 3, 4].map((j) => ({ cle: j, libelle: String(j) }))} valeur={jours} choisir={setJours} />
      <table className="outil-table">
        <caption>Travail du prestataire</caption>
        <thead><tr><th scope="col">Action</th><th scope="col">Durée</th><th scope="col">Fois par an</th></tr></thead>
        <tbody>
          {PLAN_PME.map((l, i) => (
            <tr key={l.cle}>
              <th scope="row"><label htmlFor={`${id}-${l.cle}`}>{l.libelle}</label></th>
              <td>{formatNombre(l.heures, 1)} h</td>
              <td><input id={`${id}-${l.cle}`} type="text" inputMode="numeric" size={3} style={{ width: '4rem' }} value={fois[i]} onChange={(e) => setFois(fois.map((f, k) => (k === i ? e.target.value : f)))} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div aria-live="polite">
        {ok ? (
          <>
            <Resultats lignes={[
              ['Travail prévu', `${formatNombre(r.heures, 1)} h, soit ${formatNombre(r.jours, 1)} jours`],
              ['Jours achetés', `${jours * 12} par an`],
              ['Reste pour les pannes et demandes', `${formatNombre(r.reste, 1)} jours`],
            ]} />
            <p className={`retour ${r.reste >= 6 ? 'juste' : 'faux'}`}>
              {r.reste < 0 ? 'Le plan ne tient pas : une partie ne sera pas faite.' : r.reste < 6 ? 'Le plan tient sur le papier. À la première panne, il déborde.' : 'Il reste au moins une demi-journée par mois pour les imprévus.'}
            </p>
          </>
        ) : <p className="retour faux">Indiquez un nombre de fois pour chaque ligne (0 pour la retirer).</p>}
      </div>
    </Outil>
  );
}
