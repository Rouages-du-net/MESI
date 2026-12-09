import { useId, useState } from 'react';
import { nombreNotifications, traiter, type Etiquettes, type Selecteur, type Statut } from '@/lib/alertes';

interface Candidate {
  cle: string;
  libelle: string;
  alertes: Etiquettes[];
}

const CANDIDATES: Candidate[] = [
  {
    cle: 'site',
    libelle: 'SiteInjoignableDepuisExterieur',
    alertes: [{ alertname: 'SiteInjoignableDepuisExterieur', severity: 'critical', job: 'blackbox_http', instance: 'https://www.exemple.fr/' }],
  },
  { cle: 'budget', libelle: 'BudgetErreurConsommationRapide', alertes: [{ alertname: 'BudgetErreurConsommationRapide', severity: 'critical', job: 'boutique' }] },
  { cle: 'lente', libelle: 'CommandeLente', alertes: [{ alertname: 'CommandeLente', severity: 'warning', job: 'boutique' }] },
  {
    cle: 'disque',
    libelle: 'DisquePleinSous24h (bdd1)',
    alertes: [{ alertname: 'DisquePleinSous24h', severity: 'warning', job: 'node', instance: 'bdd1.exemple.fr:9100', mountpoint: '/var/lib/postgresql' }],
  },
  { cle: 'certificat', libelle: 'CertificatExpireBientot', alertes: [{ alertname: 'CertificatExpireBientot', severity: 'ticket', job: 'blackbox_http', instance: 'https://www.exemple.fr/' }] },
  { cle: 'watchdog', libelle: 'Watchdog', alertes: [{ alertname: 'Watchdog', severity: 'none' }] },
  {
    cle: 'commutateur',
    libelle: '20 × CibleInjoignable (coupure d’un commutateur)',
    alertes: Array.from({ length: 20 }, (_, i) => ({ alertname: 'CibleInjoignable', severity: 'warning', job: 'node', instance: `srv${String(i + 1).padStart(2, '0')}.exemple.fr:9100` })),
  },
];

const SILENCES: { libelle: string; selecteurs: Selecteur[] }[] = [
  { libelle: 'Aucun silence', selecteurs: [] },
  { libelle: 'instance="bdd1.exemple.fr:9100" (2 h, CHG-0412)', selecteurs: [{ nom: 'instance', op: '=', valeur: 'bdd1.exemple.fr:9100' }] },
  { libelle: 'job=~".+" « pour être tranquille »', selecteurs: [{ nom: 'job', op: '=~', valeur: '.+' }] },
];

const STATUTS: Record<Statut, string> = { notifiee: '📨 notifiée', inhibee: '🔇 inhibée', silencee: '🤫 silencée' };

/** Ce qu'Alertmanager fait des alertes actives, avec la configuration alertmanager.yml du chapitre. */
export default function SimulateurAlertmanager() {
  const [actives, setActives] = useState<string[]>(['site', 'lente', 'disque']);
  const [silence, setSilence] = useState(0);
  const id = useId();

  const alertes = CANDIDATES.filter((c) => actives.includes(c.cle)).flatMap((c) => c.alertes);
  const traitements = traiter(alertes, [SILENCES[silence].selecteurs]);
  const parRecepteur = new Map<string, number>();
  for (const g of new Set(traitements.filter((t) => t.statut === 'notifiee').map((t) => t.groupe))) {
    const r = g.split(' ')[0];
    parRecepteur.set(r, (parRecepteur.get(r) ?? 0) + 1);
  }
  // Les 20 cibles injoignables tiennent sur une ligne du tableau
  const lignes = traitements.filter((t, i) => t.alerte.alertname !== 'CibleInjoignable' || traitements.findIndex((u) => u.alerte.alertname === 'CibleInjoignable') === i);
  const nCibles = traitements.filter((t) => t.alerte.alertname === 'CibleInjoignable').length;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        📬 Simulateur : qui reçoit quoi ?
      </p>
      <div className="outil-corps">
        <fieldset className="outil-ligne">
          <legend>Alertes déclenchées par Prometheus</legend>
          {CANDIDATES.map((c) => (
            <label key={c.cle}>
              <input
                type="checkbox"
                checked={actives.includes(c.cle)}
                onChange={(e) => setActives(e.target.checked ? [...actives, c.cle] : actives.filter((a) => a !== c.cle))}
              />{' '}
              {c.libelle}
            </label>
          ))}
        </fieldset>
        <div className="outil-ligne" role="group" aria-label="Silence">
          {SILENCES.map((s, i) => (
            <button key={s.libelle} type="button" className="outil-puce" aria-pressed={silence === i} onClick={() => setSilence(i)}>
              {s.libelle}
            </button>
          ))}
        </div>
        <table className="outil-table">
          <caption>Routage à la première route qui correspond, puis inhibition, puis silence</caption>
          <thead>
            <tr>
              <th scope="col">Alerte</th>
              <th scope="col">Étiquettes utiles</th>
              <th scope="col">Récepteur</th>
              <th scope="col">Sort</th>
            </tr>
          </thead>
          <tbody>
            {lignes.length === 0 && (
              <tr>
                <td colSpan={4}>Aucune alerte active.</td>
              </tr>
            )}
            {lignes.map((t, i) => (
              <tr key={i} className={t.statut === 'silencee' && silence === 2 ? 'maillon-faible' : ''}>
                <th scope="row">
                  {t.alerte.alertname}
                  {t.alerte.alertname === 'CibleInjoignable' && ` (× ${nCibles})`}
                </th>
                <td>
                  <code>severity="{t.alerte.severity}"</code>
                  {t.alerte.instance && t.alerte.alertname !== 'CibleInjoignable' && (
                    <>
                      {' '}
                      <code>instance="{t.alerte.instance}"</code>
                    </>
                  )}
                </td>
                <td>{t.recepteur}</td>
                <td>
                  {STATUTS[t.statut]}
                  {t.cause && ` (${t.cause})`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="outil-resultats" aria-live="polite">
          <div>
            <dt>Alertes actives</dt>
            <dd>{alertes.length}</dd>
          </div>
          <div className={silence === 2 && traitements.some((t) => t.statut === 'silencee' && t.alerte.severity === 'critical') ? 'depasse' : 'tenu'}>
            <dt>Notifications envoyées (une par groupe)</dt>
            <dd>{nombreNotifications(traitements)}</dd>
          </div>
          <div>
            <dt>Par récepteur</dt>
            <dd>
              {parRecepteur.size === 0
                ? '—'
                : [...parRecepteur].map(([r, n]) => `${r} : ${n}`).join(', ')}
            </dd>
          </div>
        </dl>
        <p className="outil-note">
          Le récepteur <code>nulle-part</code> ne contacte personne : l’alerte reste visible dans
          l’interface. Une alerte inhibée ou silencée n’est pas supprimée : elle apparaît avec{' '}
          <code>amtool alert query --inhibited</code> ou <code>--silenced</code>. Les délais
          (<code>group_wait</code>, <code>repeat_interval</code>) ne sont pas simulés.
        </p>
      </div>
    </section>
  );
}
