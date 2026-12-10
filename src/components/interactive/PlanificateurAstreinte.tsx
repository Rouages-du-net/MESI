import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import {
  ASTREINTE_SOINS,
  OBJECTIF_APPELS_NUIT,
  bilanAstreinte,
  formatHeureDuJour,
  lireHeureDuJour,
} from '@/lib/cas-sante';

interface Valeurs {
  personnes: string;
  roles: '1' | '2';
  appels: string;
  duree: string;
  accuse: string;
  escalade: string;
  intervention: string;
  fin: string;
}

const depuis = (p: typeof ASTREINTE_SOINS): Valeurs => ({
  personnes: String(p.personnes),
  roles: String(p.rolesParSemaine) as '1' | '2',
  appels: formatNombre(p.appelsNuitParSemaine, 2),
  duree: String(p.dureeInterventionMin),
  accuse: String(p.delaiAccuseMin),
  escalade: String(p.delaiEscaladeMin),
  intervention: String(p.delaiInterventionMin),
  fin: formatHeureDuJour(p.finInterventionMin),
});

const SCENARIOS: { libelle: string; valeurs: Valeurs }[] = [
  {
    libelle: 'Avant : la « garde » informelle',
    valeurs: {
      ...depuis(ASTREINTE_SOINS),
      personnes: '2',
      roles: '2',
      appels: '30',
      accuse: '5',
      escalade: '5',
      intervention: '5',
    },
  },
  { libelle: 'Après : le plan de Soins Connect', valeurs: depuis(ASTREINTE_SOINS) },
  { libelle: 'Plan corrigé : escalade à 10 min', valeurs: { ...depuis(ASTREINTE_SOINS), escalade: '10' } },
];

const CHAMPS: { cle: keyof Valeurs; libelle: string; unite: string }[] = [
  { cle: 'personnes', libelle: 'Personnes dans la rotation', unite: '' },
  { cle: 'appels', libelle: 'Appels nocturnes par semaine d’astreinte', unite: '' },
  { cle: 'duree', libelle: 'Durée moyenne d’une intervention de nuit', unite: 'min' },
  { cle: 'accuse', libelle: 'Délai d’accusé de réception', unite: 'min' },
  { cle: 'escalade', libelle: 'Escalade au secondaire après', unite: 'min' },
  { cle: 'intervention', libelle: 'Délai d’intervention promis', unite: 'min' },
];

/** Organiser une astreinte de nuit : charge par personne, escalade, repos après une intervention. */
export default function PlanificateurAstreinte() {
  const [v, setV] = useState<Valeurs>(SCENARIOS[1].valeurs);
  const id = useId();
  const maj = (k: keyof Valeurs) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setV({ ...v, [k]: e.target.value });

  const n = (k: keyof Valeurs) => lireNombre(v[k]);
  const fin = lireHeureDuJour(v.fin);
  const valide =
    CHAMPS.every((c) => Number.isFinite(n(c.cle)) && n(c.cle) >= 0) && n('personnes') >= 1 && Number.isFinite(fin);
  const b = valide
    ? bilanAstreinte({
        personnes: Math.round(n('personnes')),
        rolesParSemaine: v.roles === '2' ? 2 : 1,
        appelsNuitParSemaine: n('appels'),
        dureeInterventionMin: n('duree'),
        delaiAccuseMin: n('accuse'),
        delaiEscaladeMin: n('escalade'),
        delaiInterventionMin: n('intervention'),
        finInterventionMin: fin,
      })
    : null;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🌙 Planificateur : une astreinte de nuit tenable
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Scénarios">
          {SCENARIOS.map((s) => (
            <button
              key={s.libelle}
              type="button"
              className="outil-puce"
              aria-pressed={s.valeurs === v}
              onClick={() => setV(s.valeurs)}
            >
              {s.libelle}
            </button>
          ))}
        </div>

        <table className="outil-table">
          <caption>Organisation</caption>
          <tbody>
            <tr>
              <th scope="row">
                <label htmlFor={`${id}-roles`}>Rôles tenus chaque semaine</label>
              </th>
              <td>
                <select id={`${id}-roles`} value={v.roles} onChange={maj('roles')}>
                  <option value="1">Un primaire seul</option>
                  <option value="2">Un primaire et un secondaire</option>
                </select>
              </td>
            </tr>
            {CHAMPS.map((c) => (
              <tr key={c.cle}>
                <th scope="row">
                  <label htmlFor={`${id}-${c.cle}`}>{c.libelle}</label>
                </th>
                <td className="avec-unite">
                  <input id={`${id}-${c.cle}`} type="text" inputMode="decimal" value={v[c.cle]} onChange={maj(c.cle)} />{' '}
                  {c.unite}
                </td>
              </tr>
            ))}
            <tr>
              <th scope="row">
                <label htmlFor={`${id}-fin`}>Fin d’une intervention de nuit (exemple)</label>
              </th>
              <td>
                <input id={`${id}-fin`} type="text" value={v.fin} onChange={maj('fin')} size={7} />
              </td>
            </tr>
          </tbody>
        </table>

        <div aria-live="polite">
          {b ? (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Semaines d’astreinte par personne et par an</dt>
                  <dd>
                    {formatNombre(b.semainesParAn, 1)}
                    {v.roles === '2' && ` (dont ${formatNombre(b.semainesPrimaireParAn, 1)} comme primaire)`}
                  </dd>
                </div>
                <div>
                  <dt>Nuits interrompues par personne et par an</dt>
                  <dd>
                    {formatNombre(b.appelsNuitParPersonneAn, 1)}, soit {formatNombre(b.heuresInterventionParPersonneAn, 1)} h
                    d’intervention à payer comme temps de travail
                  </dd>
                </div>
                <div className={b.objectifAppelsTenu ? 'tenu' : 'depasse'}>
                  <dt>Objectif : moins de {OBJECTIF_APPELS_NUIT} appels nocturnes par semaine</dt>
                  <dd>{b.objectifAppelsTenu ? 'tenu ✅' : 'dépassé ❌ : corriger les alertes'}</dd>
                </div>
                <div className={b.delaiTenuAuPire ? 'tenu' : 'depasse'}>
                  <dt>Prise en charge au pire (primaire injoignable)</dt>
                  <dd>
                    {Number.isFinite(b.priseEnChargeAuPireMin)
                      ? `${formatNombre(b.priseEnChargeAuPireMin, 0)} min ${b.delaiTenuAuPire ? '✅' : '❌'}`
                      : 'jamais garantie ❌ (pas de secondaire)'}
                  </dd>
                </div>
                <div>
                  <dt>Reprise au plus tôt le lendemain (11 h de repos)</dt>
                  <dd>{formatHeureDuJour(b.repriseMin)}</dd>
                </div>
              </dl>
              {!b.delaiTenuAuPire && Number.isFinite(b.priseEnChargeAuPireMin) && (
                <p className="retour faux">
                  Si le primaire ne répond pas, le secondaire accuse réception au plus tard à{' '}
                  {formatNombre(b.priseEnChargeAuPireMin, 0)} min : il ne reste aucune marge pour intervenir
                  dans le délai promis de {v.intervention} min. Raccourcissez l’escalade ou allongez le délai promis.
                </p>
              )}
              {b.delaiTresCourt && (
                <p className="retour faux">
                  Un délai d’intervention de quelques minutes, de jour comme de nuit, contraint très fortement
                  la vie personnelle : c’est le cas où la jurisprudence européenne envisage la requalification
                  de l’astreinte en temps de travail (chapitre 17).
                </p>
              )}
            </>
          ) : (
            <p className="retour faux">
              Saisissez des nombres positifs (au moins une personne) et une heure de fin lisible, par exemple « 3 h 30 ».
            </p>
          )}
        </div>
        <p className="outil-note">
          Rotation d’une semaine : 52 semaines réparties entre les personnes ; avec un secondaire pris
          dans la même rotation, chacun est d’astreinte deux fois plus souvent. Les 11 heures de repos
          comptées à partir de la fin de l’intervention sont la règle retenue par l’accord de Soins
          Connect ; les règles applicables chez vous dépendent du Code du travail et de vos accords.
        </p>
      </div>
    </section>
  );
}
