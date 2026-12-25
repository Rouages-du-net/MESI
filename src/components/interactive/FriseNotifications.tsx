import { useId, useState } from 'react';
import { formatDuree, lireNombre } from '@/lib/dispo';
import {
  ajouterHeures,
  echeancesNotification,
  estWeekEnd,
  formatDateHeure,
  lireDateHeure,
  minutesEntre,
  type Regime,
} from '@/lib/cycle-incident';

const REGIMES: { cle: Regime; libelle: string }[] = [
  { cle: 'rgpd', libelle: 'Données personnelles touchées (RGPD)' },
  { cle: 'nis2', libelle: 'Entité soumise à NIS 2, incident important' },
  { cle: 'dora', libelle: 'Entité financière soumise à DORA, incident majeur' },
  { cle: 'assurance', libelle: 'Cyberattaque couverte par une assurance' },
];

const NOMS: Record<Regime, string> = { rgpd: 'RGPD', nis2: 'NIS 2', dora: 'DORA', assurance: 'Assurance' };

/** Échéances de notification à partir de l'heure de prise de connaissance. */
export default function FriseNotifications() {
  const [connaissance, setConnaissance] = useState('2026-03-06T17:30');
  const [regimes, setRegimes] = useState<Regime[]>(['rgpd', 'nis2', 'assurance']);
  const [classement, setClassement] = useState('2');
  const [maintenant, setMaintenant] = useState('');
  const id = useId();

  const c = lireDateHeure(connaissance);
  const h = lireNombre(classement);
  const valide = !Number.isNaN(c) && Number.isFinite(h) && h >= 0;
  const echeances = valide
    ? echeancesNotification({ connaissance: c, regimes, classificationDora: ajouterHeures(c, h) })
    : [];
  const now = lireDateHeure(maintenant);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        📅 Frise : les délais de notification
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <label htmlFor={`${id}-c`}>Prise de connaissance de l’incident</label>
          <input id={`${id}-c`} type="datetime-local" value={connaissance} onChange={(e) => setConnaissance(e.target.value)} />
        </div>
        <fieldset className="outil-ligne">
          <legend>Ce qui s’applique</legend>
          {REGIMES.map((r) => (
            <label key={r.cle}>
              <input
                type="checkbox"
                checked={regimes.includes(r.cle)}
                onChange={(e) => setRegimes(e.target.checked ? [...regimes, r.cle] : regimes.filter((x) => x !== r.cle))}
              />{' '}
              {r.libelle}
            </label>
          ))}
        </fieldset>
        {regimes.includes('dora') && (
          <div className="outil-ligne">
            <label htmlFor={`${id}-cl`}>DORA : incident classé majeur</label>
            <input id={`${id}-cl`} type="text" inputMode="decimal" size={4} value={classement} onChange={(e) => setClassement(e.target.value)} />
            <span>h après la prise de connaissance</span>
          </div>
        )}
        <div className="outil-ligne">
          <label htmlFor={`${id}-m`}>Facultatif : il est maintenant</label>
          <input id={`${id}-m`} type="datetime-local" value={maintenant} onChange={(e) => setMaintenant(e.target.value)} />
        </div>

        <div aria-live="polite">
          {!valide ? (
            <p className="retour faux">Indiquez une date et une heure de prise de connaissance, et un délai de classement positif.</p>
          ) : echeances.length === 0 ? (
            <p className="retour">Cochez au moins une situation.</p>
          ) : (
            <table className="outil-table">
              <caption>Échéances, de la plus proche à la plus lointaine</caption>
              <thead>
                <tr>
                  <th scope="col">Texte</th>
                  <th scope="col">Quoi, à qui</th>
                  <th scope="col">Au plus tard</th>
                  <th scope="col">Délai compté depuis</th>
                </tr>
              </thead>
              <tbody>
                {echeances.map((e) => {
                  const reste = e.limite !== null && !Number.isNaN(now) ? minutesEntre(now, e.limite) : null;
                  return (
                    <tr key={e.regime + e.quoi} className={reste !== null && reste < 0 ? 'maillon-faible' : ''}>
                      <th scope="row">{NOMS[e.regime]}</th>
                      <td>
                        {e.quoi} ({e.aQui})
                      </td>
                      <td>
                        {e.limite === null ? (
                          <strong>Dans les meilleurs délais</strong>
                        ) : (
                          <>
                            {formatDateHeure(e.limite)}
                            {estWeekEnd(e.limite) && <span className="badge-faible"> week-end</span>}
                            {reste !== null && (
                              <>
                                <br />
                                {reste < 0 ? `dépassé de ${formatDuree(-reste)}` : `reste ${formatDuree(reste)}`}
                              </>
                            )}
                          </>
                        )}
                      </td>
                      <td>{e.depart}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <p className="outil-note">
          Délais des textes européens (RGPD art. 33 et 34, NIS 2 art. 23, DORA et règlement
          délégué (UE) 2025/301) et du Code des assurances (art. L. 12-10-1). Les délais courent
          week-end et jours fériés compris ; les aménagements de DORA pour certaines entités le
          week-end ne sont pas simulés, ni le changement d’heure. Pour NIS 2, la loi française du
          23 décembre 2026 reprend ces délais ; un décret doit préciser la procédure. Les
          obligations contractuelles (sous-traitant, clients) s’ajoutent souvent avec des délais
          plus courts.
        </p>
      </div>
    </section>
  );
}
