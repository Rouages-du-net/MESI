import { useId, useState } from 'react';
import {
  PRIORITES,
  abaissementsPrematures,
  dateHeure,
  hm,
  mesurerReclassement,
  type Changement,
  type MethodeReclassement,
  type Priorite,
} from '@/lib/priorisation';

interface Etape {
  heure: string;
  priorite: Priorite | '';
}

interface Saisie {
  initiale: Priorite;
  ouverture: string;
  changements: [Etape, Etape];
  retabli: string;
}

const SCENARIOS: { libelle: string; saisie: Saisie }[] = [
  {
    libelle: 'P3 qui devient P1',
    saisie: {
      initiale: 'P3',
      ouverture: '09:00',
      changements: [
        { heure: '10:00', priorite: 'P1' },
        { heure: '', priorite: '' },
      ],
      retabli: '13:40',
    },
  },
  {
    libelle: 'P1 abaissé à la 3e heure',
    saisie: {
      initiale: 'P1',
      ouverture: '10:00',
      changements: [
        { heure: '13:00', priorite: 'P3' },
        { heure: '', priorite: '' },
      ],
      retabli: '16:30',
    },
  },
  {
    libelle: 'P1 rétabli, abaissé après 45 min de stabilité',
    saisie: {
      initiale: 'P1',
      ouverture: '10:30',
      changements: [
        { heure: '13:00', priorite: 'P3' },
        { heure: '', priorite: '' },
      ],
      retabli: '12:15',
    },
  },
];

const METHODES: { cle: MethodeReclassement; libelle: string; avis: string }[] = [
  { cle: 'plus-haute', libelle: 'Plus haute priorité atteinte, depuis l’ouverture', avis: 'règle du chapitre' },
  { cle: 'relance', libelle: 'Plus haute priorité, compteur relancé au reclassement', avis: 'acceptable si c’est écrit, flatte les chiffres' },
  { cle: 'finale', libelle: 'Priorité en vigueur à la fin', avis: 'à proscrire : abaisser efface le dépassement' },
];

/** Le lundi 16 février 2026, à l'heure donnée (« 13:40 »). */
function instant(h: string): Date | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(h.trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return dateHeure(2026, 2, 16, Number(m[1]), Number(m[2]));
}

/** Effet d'un reclassement sur la mesure du délai de rétablissement, selon la méthode retenue. */
export default function SimulateurReclassement() {
  const [s, setS] = useState<Saisie>(SCENARIOS[0].saisie);
  const id = useId();
  const maj = (p: Partial<Saisie>) => setS({ ...s, ...p });
  const majEtape = (i: 0 | 1, p: Partial<Etape>) => {
    const c: [Etape, Etape] = [{ ...s.changements[0] }, { ...s.changements[1] }];
    c[i] = { ...c[i], ...p };
    maj({ changements: c });
  };

  const ouverture = instant(s.ouverture);
  const retabli = instant(s.retabli);
  const changements = s.changements
    .filter((c) => c.heure.trim() !== '' && c.priorite !== '')
    .map((c) => ({ instant: instant(c.heure), priorite: c.priorite as Priorite }));
  const valide =
    ouverture !== null &&
    retabli !== null &&
    retabli > ouverture &&
    changements.every((c) => c.instant !== null && c.instant > ouverture);
  const historique: Changement[] = valide
    ? [{ instant: ouverture!, priorite: s.initiale }, ...(changements as Changement[])].sort((a, b) => a.instant.getTime() - b.instant.getTime())
    : [];
  const prematures = valide ? abaissementsPrematures(historique, retabli) : [];

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔀 Simulateur : reclasser en cours d’incident
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Scénarios">
          {SCENARIOS.map((sc) => (
            <button key={sc.libelle} type="button" className="outil-puce" aria-pressed={sc.saisie === s} onClick={() => setS(sc.saisie)}>
              {sc.libelle}
            </button>
          ))}
        </div>
        <table className="outil-table">
          <caption>Chronologie (lundi 16 février 2026, heures de 00:00 à 23:59)</caption>
          <tbody>
            <tr>
              <th scope="row">Ouverture</th>
              <td>
                <div className="outil-ligne">
                  <label htmlFor={`${id}-ouv`}>à</label>
                  <input id={`${id}-ouv`} type="text" size={5} value={s.ouverture} onChange={(e) => maj({ ouverture: e.target.value })} />
                  <label htmlFor={`${id}-init`}>en</label>
                  <select id={`${id}-init`} value={s.initiale} onChange={(e) => maj({ initiale: e.target.value as Priorite })}>
                    {PRIORITES.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </td>
            </tr>
            {([0, 1] as const).map((i) => (
              <tr key={i}>
                <th scope="row">Reclassement {i + 1} (facultatif)</th>
                <td>
                  <div className="outil-ligne">
                    <label htmlFor={`${id}-h${i}`}>à</label>
                    <input
                      id={`${id}-h${i}`}
                      type="text"
                      size={5}
                      placeholder="hh:mm"
                      value={s.changements[i].heure}
                      onChange={(e) => majEtape(i, { heure: e.target.value })}
                    />
                    <label htmlFor={`${id}-p${i}`}>en</label>
                    <select id={`${id}-p${i}`} value={s.changements[i].priorite} onChange={(e) => majEtape(i, { priorite: e.target.value as Priorite | '' })}>
                      <option value="">—</option>
                      {PRIORITES.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                </td>
              </tr>
            ))}
            <tr>
              <th scope="row">
                <label htmlFor={`${id}-ret`}>Service rétabli à</label>
              </th>
              <td>
                <input id={`${id}-ret`} type="text" size={5} value={s.retabli} onChange={(e) => maj({ retabli: e.target.value })} />
              </td>
            </tr>
          </tbody>
        </table>

        <div aria-live="polite">
          {valide ? (
            <>
              <table className="outil-table">
                <caption>Délai de rétablissement selon la méthode de mesure</caption>
                <thead>
                  <tr>
                    <th scope="col">Méthode</th>
                    <th scope="col">Priorité comptée</th>
                    <th scope="col">Durée</th>
                    <th scope="col">Objectif</th>
                    <th scope="col">Verdict</th>
                  </tr>
                </thead>
                <tbody>
                  {METHODES.map((m) => {
                    const r = mesurerReclassement(historique, retabli!, m.cle);
                    return (
                      <tr key={m.cle} className={r.respecte ? undefined : 'maillon-faible'}>
                        <th scope="row">
                          {m.libelle}
                          <br />
                          <small>({m.avis})</small>
                        </th>
                        <td>{r.priorite}</td>
                        <td className="avec-unite">{hm(r.minutes)}</td>
                        <td className="avec-unite">{hm(r.objectif)}</td>
                        <td>{r.respecte ? '✅ respecté' : '❌ dépassé'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {prematures.length > 0 ? (
                <p className="retour faux">
                  ⚠️ Abaissement à {prematures.map((c) => `${c.priorite} à ${c.instant.toISOString().slice(11, 16)}`).join(', ')} : le
                  service n’était pas rétabli et stable depuis au moins 30 minutes.
                </p>
              ) : (
                <p className="retour juste">Aucun abaissement prématuré.</p>
              )}
            </>
          ) : (
            <p className="retour faux">
              Heures au format hh:mm ; les reclassements et le rétablissement doivent suivre l’ouverture.
            </p>
          )}
        </div>
        <p className="outil-note">
          Objectifs de l’exemple du chapitre ; P1 et P2 décomptés 24 h/24, P3 et P4 en heures
          ouvrées (lundi-vendredi, 9 h-18 h). Un reclassement après le rétablissement ne change
          pas la mesure du rétablissement.
        </p>
      </div>
    </section>
  );
}
