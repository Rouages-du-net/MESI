import { useId, useState } from 'react';
import {
  INCIDENTS_LIVRE,
  MAINTENANT_LIVRE,
  OBJECTIFS,
  PRIORITES,
  dateHeure,
  ecrireInstant,
  formatInstant,
  hm,
  lireFeries,
  lireInstant,
  mesurer,
  verifierDelais,
  type IncidentDelais,
  type Intervalle,
  type Priorite,
} from '@/lib/priorisation';

interface Saisie {
  priorite: Priorite;
  debutImpact: string;
  ouverture: string;
  priseEnCharge: string;
  retabli: string;
  maintenant: string;
  pause1: [string, string];
  pause2: [string, string];
  depart: 'impact' | 'ouverture';
  feries: string;
}

const v = (d?: Date | null) => (d ? ecrireInstant(d) : '');

function depuisIncident(inc: IncidentDelais, maintenant: Date, feries = ''): Saisie {
  const p = inc.pauses ?? [];
  return {
    priorite: inc.priorite,
    debutImpact: v(inc.debutImpact),
    ouverture: v(inc.ouverture),
    priseEnCharge: v(inc.priseEnCharge),
    retabli: v(inc.retabli),
    maintenant: v(maintenant),
    pause1: [v(p[0]?.[0]), v(p[0]?.[1])],
    pause2: [v(p[1]?.[0]), v(p[1]?.[1])],
    depart: 'impact',
    feries,
  };
}

const SCENARIOS: { libelle: string; saisie: Saisie }[] = [
  ...INCIDENTS_LIVRE.map((x) => ({ libelle: x.nom, saisie: depuisIncident(x.inc, MAINTENANT_LIVRE) })),
  {
    libelle: 'P3 la veille de l’Ascension',
    saisie: depuisIncident(
      { priorite: 'P3', ouverture: dateHeure(2026, 5, 13, 16) },
      dateHeure(2026, 5, 13, 16, 5),
      '2026-05-14',
    ),
  },
];

const ETAPES = [
  { cle: 'priseEnCharge', libelle: 'Prise en charge' },
  { cle: 'retablissement', libelle: 'Rétablissement' },
] as const;

/** Durées décomptées, échéances et respect des délais d'un incident, en heures ouvrées ou calendaires. */
export default function CalculateurDelais() {
  const [s, setS] = useState<Saisie>(SCENARIOS[1].saisie);
  const id = useId();
  const maj = (p: Partial<Saisie>) => setS({ ...s, ...p });

  const ouverture = lireInstant(s.ouverture);
  const maintenant = lireInstant(s.maintenant);
  const opt = (x: string) => (x.trim() === '' ? null : lireInstant(x));
  const pauses: Intervalle[] = [s.pause1, s.pause2]
    .map(([a, b]) => [lireInstant(a), lireInstant(b)] as const)
    .filter((p): p is readonly [Date, Date] => p[0] !== null && p[1] !== null)
    .map(([a, b]) => [a, b]);
  const champsIllisibles = [s.debutImpact, s.priseEnCharge, s.retabli].some((x) => x.trim() !== '' && opt(x) === null);
  const valide = ouverture !== null && maintenant !== null && !champsIllisibles;
  const obj = OBJECTIFS[s.priorite];
  const feries = lireFeries(s.feries);

  const resultat = valide
    ? verifierDelais(
        {
          priorite: s.priorite,
          debutImpact: opt(s.debutImpact),
          ouverture: ouverture!,
          priseEnCharge: opt(s.priseEnCharge),
          retabli: opt(s.retabli),
          pauses,
        },
        maintenant!,
        { depart: s.depart, feries },
      )
    : null;
  const calendairePec = valide ? mesurer(ouverture!, opt(s.priseEnCharge) ?? maintenant!, 'calendaire') : 0;

  const champDate = (cle: 'debutImpact' | 'ouverture' | 'priseEnCharge' | 'retabli' | 'maintenant', libelle: string) => (
    <tr>
      <th scope="row">
        <label htmlFor={`${id}-${cle}`}>{libelle}</label>
      </th>
      <td>
        <input
          id={`${id}-${cle}`}
          type="datetime-local"
          value={s[cle]}
          onChange={(e) => maj({ [cle]: e.target.value } as Partial<Saisie>)}
        />
      </td>
    </tr>
  );

  const champPause = (n: 1 | 2) => {
    const cle = n === 1 ? 'pause1' : 'pause2';
    const p = s[cle];
    return (
      <tr>
        <th scope="row">Pause {n} (attente du demandeur)</th>
        <td>
          <div className="outil-ligne">
          <label htmlFor={`${id}-${cle}-a`}>de</label>
          <input id={`${id}-${cle}-a`} type="datetime-local" value={p[0]} onChange={(e) => maj({ [cle]: [e.target.value, p[1]] } as Partial<Saisie>)} />
          <label htmlFor={`${id}-${cle}-b`}>à</label>
          <input id={`${id}-${cle}-b`} type="datetime-local" value={p[1]} onChange={(e) => maj({ [cle]: [p[0], e.target.value] } as Partial<Saisie>)} />
          </div>
        </td>
      </tr>
    );
  };

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        ⏲️ Calculateur : délais par priorité, heures ouvrées et pauses
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Scénarios">
          {SCENARIOS.map((sc) => (
            <button key={sc.libelle} type="button" className="outil-puce" aria-pressed={sc.saisie === s} onClick={() => setS(sc.saisie)}>
              {sc.libelle}
            </button>
          ))}
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-prio`}>Priorité</label>
          <select id={`${id}-prio`} value={s.priorite} onChange={(e) => maj({ priorite: e.target.value as Priorite })}>
            {PRIORITES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <span>
            prise en charge {hm(obj.priseEnCharge)}, rétablissement {hm(obj.retablissement)},{' '}
            {obj.decompte === 'calendaire' ? '24 h/24, 7 j/7' : 'heures ouvrées (lun.-ven., 9 h-18 h)'}
          </span>
        </div>
        <table className="outil-table">
          <caption>Horodatages (laisser vide ce qui n’a pas encore eu lieu)</caption>
          <tbody>
            {champDate('debutImpact', 'Début de l’impact (si connu)')}
            {champDate('ouverture', 'Ouverture du ticket')}
            {champDate('priseEnCharge', 'Prise en charge par une personne')}
            {champDate('retabli', 'Service rétabli')}
            {champDate('maintenant', 'Maintenant')}
            {champPause(1)}
            {champPause(2)}
            <tr>
              <th scope="row">
                <label htmlFor={`${id}-depart`}>Rétablissement compté depuis</label>
              </th>
              <td>
                <select id={`${id}-depart`} value={s.depart} onChange={(e) => maj({ depart: e.target.value as Saisie['depart'] })}>
                  <option value="impact">le début de l’impact (pilotage)</option>
                  <option value="ouverture">l’ouverture du ticket (contrat)</option>
                </select>
              </td>
            </tr>
            <tr>
              <th scope="row">
                <label htmlFor={`${id}-feries`}>Jours fériés (AAAA-MM-JJ)</label>
              </th>
              <td>
                <input id={`${id}-feries`} type="text" value={s.feries} placeholder="2026-05-14, 2026-05-25" onChange={(e) => maj({ feries: e.target.value })} />
              </td>
            </tr>
          </tbody>
        </table>

        <div aria-live="polite">
          {resultat ? (
            <>
              <table className="outil-table">
                <caption>Résultat</caption>
                <thead>
                  <tr>
                    <th scope="col">Étape</th>
                    <th scope="col">Durée décomptée</th>
                    <th scope="col">Objectif</th>
                    <th scope="col">Limite</th>
                    <th scope="col">État</th>
                  </tr>
                </thead>
                <tbody>
                  {ETAPES.map(({ cle, libelle }) => {
                    const e = resultat[cle];
                    return (
                      <tr key={cle} className={e.respecte ? undefined : 'maillon-faible'}>
                        <th scope="row">{libelle}</th>
                        <td className="avec-unite">{hm(e.minutes)}</td>
                        <td className="avec-unite">{hm(e.objectif)}</td>
                        <td className="avec-unite">{e.limite ? formatInstant(e.limite) : '—'}</td>
                        <td>
                          {e.respecte ? '✅ dans le délai' : '❌ dépassé'}
                          {e.enCours && ' (en cours)'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="outil-note">
                Prise en charge : {hm(resultat.priseEnCharge.minutes)} décomptées pour {hm(calendairePec)} calendaires.
                Rétablissement compté depuis {formatInstant(resultat.depart)}
                {pauses.length > 0 && ', pauses retirées et limite repoussée d’autant'}.
              </p>
            </>
          ) : (
            <p className="retour faux">L’ouverture et « maintenant » sont obligatoires ; les autres dates doivent être complètes ou vides.</p>
          )}
        </div>
        <p className="outil-note">
          Les pauses ne s’appliquent qu’au rétablissement, et seulement si le contrat le prévoit ;
          elles sont ramenées à la durée de l’incident et fusionnées si elles se chevauchent. En
          heures ouvrées, seule la partie d’une pause comprise dans les plages ouvrées compte.
        </p>
      </div>
    </section>
  );
}
