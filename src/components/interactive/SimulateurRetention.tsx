import { useId, useState } from 'react';
import { lireNombre } from '@/lib/dispo';
import { appliquerRetention, pointsGfsClassique, sauvegardesQuotidiennes } from '@/lib/sauvegarde';

/** Date de référence fixe, pour que les résultats de la page restent reproductibles. */
const FIN = new Date(Date.UTC(2026, 11, 9, 1, 30));
const HISTORIQUE_JOURS = 3 * 365;
const FRISE_JOURS = 400;

const fmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const RAISONS: Record<string, string> = { jour: 'quotidienne', semaine: 'hebdomadaire', mois: 'mensuelle', annee: 'annuelle' };

/** Applique une politique « grand-père, père, fils » comme `restic forget` et montre ce qui reste. */
export default function SimulateurRetention() {
  const [q, setQ] = useState('7');
  const [h, setH] = useState('4');
  const [m, setM] = useState('12');
  const [a, setA] = useState('0');
  const [voirListe, setVoirListe] = useState(false);
  const id = useId();
  const p = { quotidiennes: lireNombre(q), hebdomadaires: lireNombre(h), mensuelles: lireNombre(m), annuelles: lireNombre(a) };
  const valide = Object.values(p).every((x) => Number.isInteger(x) && x >= 0 && x <= 400);

  const instantanes = sauvegardesQuotidiennes(FIN, HISTORIQUE_JOURS);
  const gardes = valide ? appliquerRetention(instantanes, p) : [];
  const gardesMs = new Set(gardes.map((g) => g.date.getTime()));
  const plusAncien = gardes.at(-1);
  const ageJours = plusAncien ? Math.round((FIN.getTime() - plusAncien.date.getTime()) / 86400000) : 0;
  const frise = instantanes.slice(0, FRISE_JOURS).reverse();

  const champ = (cle: string, libelle: string, val: string, set: (s: string) => void) => (
    <>
      <label htmlFor={`${id}-${cle}`}>{libelle}</label>
      <input id={`${id}-${cle}`} type="text" inputMode="numeric" size={3} value={val} onChange={(e) => set(e.target.value)} />
    </>
  );

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🗓️ Simulateur : ce que garde une politique de rétention
      </p>
      <div className="outil-corps">
        <p>
          Une sauvegarde chaque nuit à 1 h 30 depuis trois ans ; nous sommes le{' '}
          {fmt.format(FIN)}. Combien de points de restauration gardés par niveau ?
        </p>
        <div className="outil-ligne">
          {champ('q', 'Quotidiennes', q, setQ)}
          {champ('h', 'hebdomadaires', h, setH)}
          {champ('m', 'mensuelles', m, setM)}
          {champ('a', 'annuelles', a, setA)}
        </div>
        <div aria-live="polite">
          {valide ? (
            <dl className="outil-resultats">
              <div>
                <dt>Points conservés</dt>
                <dd>{gardes.length}</dd>
              </div>
              <div>
                <dt>Somme des niveaux (GFS sur supports séparés)</dt>
                <dd>{pointsGfsClassique(p)}</dd>
              </div>
              <div>
                <dt>Point le plus ancien</dt>
                <dd>{plusAncien ? `${fmt.format(plusAncien.date)} (${ageJours} j)` : '—'}</dd>
              </div>
            </dl>
          ) : (
            <p className="retour faux">Nombres entiers entre 0 et 400.</p>
          )}
        </div>
        {valide && (
          <>
            <ul className="frise" aria-hidden="true">
              {frise.map((d) => (
                <li key={d.getTime()} className={gardesMs.has(d.getTime()) ? 'garde' : ''} title={fmt.format(d)} />
              ))}
            </ul>
            <p className="legende-frise" aria-hidden="true">
              <span className="legende-texte">Les {FRISE_JOURS} derniers jours, du plus ancien (en haut à gauche) au plus récent :</span>
              <span className="garde">point conservé</span>
              <span>point supprimé</span>
            </p>
            <div className="outil-ligne">
              <button type="button" className="outil-bouton secondaire" aria-expanded={voirListe} onClick={() => setVoirListe(!voirListe)}>
                {voirListe ? 'Masquer' : 'Afficher'} la liste des points conservés
              </button>
            </div>
            {voirListe && (
              <table className="outil-table">
                <caption className="sr-only">Points de restauration conservés</caption>
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Conservé comme…</th>
                  </tr>
                </thead>
                <tbody>
                  {gardes.map((g) => (
                    <tr key={g.date.getTime()}>
                      <td>{fmt.format(g.date)}</td>
                      <td>{g.raisons.map((r) => RAISONS[r]).join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
        <p className="outil-note">
          Même règle que <code>restic forget --keep-daily --keep-weekly --keep-monthly --keep-yearly</code> :
          pour chaque niveau, on garde la sauvegarde la plus récente de chaque jour, semaine (ISO,
          du lundi au dimanche), mois ou année. Un même point peut compter pour plusieurs niveaux :
          le total est donc souvent inférieur à la somme des niveaux.
        </p>
      </div>
    </section>
  );
}
