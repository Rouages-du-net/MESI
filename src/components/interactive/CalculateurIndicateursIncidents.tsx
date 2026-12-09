import { useId, useState } from 'react';
import { formatDuree, formatNombre } from '@/lib/dispo';
import {
  FIN_MARS,
  JOURNAL_MARS,
  JOURNAL_MARS_OUVERT,
  formatDateHeure,
  indicateurs,
  lireJournal,
  type OptionsIndicateurs,
} from '@/lib/cycle-incident';

const JOURNAUX = [
  { libelle: 'Mars 2026 (livre)', texte: JOURNAL_MARS },
  { libelle: 'Mars, avec un incident encore ouvert', texte: JOURNAL_MARS_OUVERT },
];

const min = (m: number) => (Number.isFinite(m) ? `${formatNombre(m, 1)} min` : '—');

/** MTTD, MTTA et MTTR d'un journal d'incidents, avec les choix de définition qui les font varier. */
export default function CalculateurIndicateursIncidents() {
  const [texte, setTexte] = useState(JOURNAL_MARS);
  const [depart, setDepart] = useState<OptionsIndicateurs['depart']>('impact');
  const [ouverts, setOuverts] = useState<OptionsIndicateurs['ouverts']>('exclure');
  const id = useId();

  const { incidents, erreurs } = lireJournal(texte);
  const r = indicateurs(incidents, { depart, ouverts, finPeriode: FIN_MARS });
  const echelle = Math.max(1, ...r.durees.map((d) => d.minutes));

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        ⏱️ Calculateur : MTTD, MTTA, MTTR
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Journaux d’exemple">
          {JOURNAUX.map((j) => (
            <button key={j.libelle} type="button" className="outil-puce" aria-pressed={texte === j.texte} onClick={() => setTexte(j.texte)}>
              {j.libelle}
            </button>
          ))}
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-j`}>
            Journal : identifiant ; début de l’impact ; détection ; prise en charge ; rétablissement (« - » si
            l’incident est ouvert ; une heure seule reprend la date précédente)
          </label>
          <textarea id={`${id}-j`} rows={8} spellCheck={false} value={texte} onChange={(e) => setTexte(e.target.value)} />
        </div>
        <fieldset className="outil-ligne">
          <legend>Le MTTR part de…</legend>
          <label>
            <input type="radio" name={`${id}-d`} checked={depart === 'impact'} onChange={() => setDepart('impact')} /> début de
            l’impact (définition du cours)
          </label>
          <label>
            <input type="radio" name={`${id}-d`} checked={depart === 'detection'} onChange={() => setDepart('detection')} />{' '}
            détection (ouverture du ticket)
          </label>
        </fieldset>
        <fieldset className="outil-ligne">
          <legend>Incidents encore ouverts</legend>
          <label>
            <input type="radio" name={`${id}-o`} checked={ouverts === 'exclure'} onChange={() => setOuverts('exclure')} /> exclus du
            MTTR
          </label>
          <label>
            <input type="radio" name={`${id}-o`} checked={ouverts === 'jusqua-fin'} onChange={() => setOuverts('jusqua-fin')} />{' '}
            comptés jusqu’à la fin de la période ({formatDateHeure(FIN_MARS)})
          </label>
        </fieldset>

        <div aria-live="polite">
          {erreurs.length > 0 && (
            <ul className="retour faux">
              {erreurs.map((e) => (
                <li key={e.ligne}>
                  Ligne {e.ligne} ignorée : {e.message}.
                </li>
              ))}
            </ul>
          )}
          {incidents.length === 0 ? (
            <p className="retour faux">Aucun incident lisible.</p>
          ) : (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>MTTD (impact → détection)</dt>
                  <dd>{min(r.mttd)}</dd>
                </div>
                <div>
                  <dt>MTTA (détection → prise en charge)</dt>
                  <dd>{min(r.mtta)}</dd>
                </div>
                <div className={depart === 'detection' ? 'depasse' : ''}>
                  <dt>MTTR ({depart === 'impact' ? 'depuis l’impact' : 'depuis la détection'})</dt>
                  <dd>{min(r.mttr)}</dd>
                </div>
                <div>
                  <dt>Médiane / pire</dt>
                  <dd>
                    {min(r.medianeMttr)} / {min(r.pireMttr)}
                  </dd>
                </div>
              </dl>
              <table className="outil-table">
                <caption>
                  Durée de chaque incident retenu ({r.n} sur {incidents.length}
                  {r.ouverts > 0 && `, dont ${r.ouverts} ouvert${r.ouverts > 1 ? 's' : ''}`})
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Incident</th>
                    <th scope="col">Durée</th>
                    <th scope="col">Échelle</th>
                  </tr>
                </thead>
                <tbody>
                  {r.durees.map((d) => (
                    <tr key={d.id} className={d.ouvert ? 'maillon-faible' : ''}>
                      <th scope="row">
                        {d.id}
                        {d.ouvert && ' (ouvert)'}
                      </th>
                      <td className="avec-unite">{formatDuree(d.minutes)}</td>
                      <td style={{ width: '45%' }}>
                        <span className="barre" style={{ width: `${(d.minutes / echelle) * 100}%` }} aria-hidden="true" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <ul className="outil-note">
                {r.pireDetection && (
                  <li>
                    Détection la plus lente : {r.pireDetection.id} ({formatDuree(r.pireDetection.minutes)}). Sans lui,
                    le MTTD serait de{' '}
                    {min(incidents.length > 1 ? (r.mttd * incidents.length - r.pireDetection.minutes) / (incidents.length - 1) : NaN)}.
                  </li>
                )}
                {r.pirePriseEnCharge && (
                  <li>
                    Prise en charge la plus lente : {r.pirePriseEnCharge.id} ({formatDuree(r.pirePriseEnCharge.minutes)}).
                  </li>
                )}
                {r.ouverts > 0 && ouverts === 'exclure' && (
                  <li>
                    {r.ouverts} incident{r.ouverts > 1 ? 's' : ''} ouvert{r.ouverts > 1 ? 's' : ''} n’entre{r.ouverts > 1 ? 'nt' : ''} pas
                    dans le MTTR : le chiffre est optimiste, précisément à cause de l’incident le plus long.
                  </li>
                )}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
