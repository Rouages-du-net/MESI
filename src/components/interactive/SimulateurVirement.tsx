import { useId, useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import {
  SCENARIOS,
  estFinie,
  etape,
  executerTout,
  sommeSoldes,
  trouverScenario,
  verdict,
  type Op,
  type Session,
  type Simulation,
} from '@/lib/cas-banque';

const euros = (n: number) => `${formatNombre(n, 2)} €`;

function decrire(op: Op | undefined): string {
  if (!op) return '—';
  switch (op.k) {
    case 'begin':
      return 'BEGIN';
    case 'commit':
      return 'COMMIT';
    case 'crash':
      return 'coupure de la connexion';
    case 'verrou':
      return `SELECT … FOR UPDATE (compte ${op.compte})`;
    case 'maj':
      return `UPDATE compte ${op.compte} (${op.delta > 0 ? '+' : '−'}${euros(Math.abs(op.delta))})`;
    case 'cle':
      return `chercher la clé ${op.cle}`;
    case 'provision':
      return `contrôler la provision du compte ${op.compte}`;
    case 'inserer':
      return `INSERT virement (clé ${op.cle})`;
    case 'note':
      return op.texte;
  }
}

const ETATS: Record<Session['etat'], string> = {
  prete: 'prête',
  attente: '⏳ en attente',
  terminee: '✓ terminée',
  erreur: '✗ erreur',
};

/** Exécution pas à pas de deux sessions qui font des virements : rejeux, pannes, interblocages. */
export default function SimulateurVirement({ scenarioInitial = 'rejeu-concurrent' }: { scenarioInitial?: string }) {
  const [scenarioId, setScenarioId] = useState(scenarioInitial);
  const scenario = trouverScenario(scenarioId);
  const [versionId, setVersionId] = useState(scenario.versions[0].id);
  const version = scenario.versions.find((v) => v.id === versionId) ?? scenario.versions[0];
  const [initial, setInitial] = useState<Simulation>(() => version.creer());
  const [sim, setSim] = useState<Simulation>(initial);
  const id = useId();

  const recommencer = (sId: string, vId: string) => {
    const sc = trouverScenario(sId);
    const v = sc.versions.find((x) => x.id === vId) ?? sc.versions[0];
    const s0 = v.creer();
    setScenarioId(sc.id);
    setVersionId(v.id);
    setInitial(s0);
    setSim(s0);
  };

  const fini = estFinie(sim);
  const v = fini ? verdict(initial, sim) : null;
  const comptes = Object.keys(sim.soldes).map(Number);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        💶 Simulateur : deux requêtes, une base, des verrous
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Scénario">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              className="outil-puce"
              aria-pressed={s.id === scenarioId}
              onClick={() => recommencer(s.id, s.versions[0].id)}
            >
              {s.libelle}
            </button>
          ))}
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-v`}>Version du code</label>
          <select id={`${id}-v`} value={version.id} onChange={(e) => recommencer(scenarioId, e.target.value)}>
            {scenario.versions.map((x) => (
              <option key={x.id} value={x.id}>
                {x.libelle}
              </option>
            ))}
          </select>
        </div>
        <p>{scenario.consigne}</p>
        <div className="outil-ligne">
          <button type="button" className="outil-bouton" disabled={fini} onClick={() => setSim(etape(sim))}>
            Étape suivante
          </button>
          <button type="button" className="outil-bouton secondaire" disabled={fini} onClick={() => setSim(executerTout(sim))}>
            Aller jusqu’au bout
          </button>
          <button type="button" className="outil-bouton secondaire" onClick={() => recommencer(scenarioId, version.id)}>
            Recommencer
          </button>
        </div>

        <table className="outil-table">
          <caption>Les sessions</caption>
          <thead>
            <tr>
              <th scope="col">Session</th>
              <th scope="col">Prochaine opération</th>
              <th scope="col">État</th>
              <th scope="col">Réponse au client</th>
            </tr>
          </thead>
          <tbody>
            {sim.sessions.map((s, i) => (
              <tr key={s.nom} className={s.etat === 'erreur' ? 'maillon-faible' : ''}>
                <th scope="row">{s.nom}</th>
                <td>{s.etat === 'prete' || s.etat === 'attente' ? decrire(s.ops[s.i]) : '—'}</td>
                <td>
                  {ETATS[s.etat]}
                  {s.etat === 'attente' && s.attendSur !== undefined && ` (${sim.sessions[s.attendSur].nom})`}
                  {s.enTransaction && s.etat !== 'terminee' && ' · transaction ouverte'}
                </td>
                <td>{s.resultat ?? (i === 0 && sim.journal.length === 0 ? 'pas encore partie' : '…')}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <table className="outil-table">
          <caption>La base</caption>
          <thead>
            <tr>
              <th scope="col">Compte</th>
              <th scope="col">Solde validé</th>
              <th scope="col">Verrou</th>
              <th scope="col">Modifications non validées</th>
            </tr>
          </thead>
          <tbody>
            {comptes.map((c) => {
              const enCours = sim.sessions
                .filter((s) => s.deltas[c])
                .map((s) => `${s.nom} : ${s.deltas[c] > 0 ? '+' : '−'}${euros(Math.abs(s.deltas[c]))}`);
              const t = sim.verrous[c];
              return (
                <tr key={c}>
                  <th scope="row">{c}</th>
                  <td>{euros(sim.soldes[c])}</td>
                  <td>{t === undefined ? '—' : `🔒 ${sim.sessions[t].nom}`}</td>
                  <td>{enCours.length ? enCours.join(' ; ') : '—'}</td>
                </tr>
              );
            })}
            <tr>
              <th scope="row">Total</th>
              <td>{euros(sommeSoldes(sim))}</td>
              <td colSpan={2}>
                Virements validés : {sim.virements.length ? sim.virements.map((x) => `n° ${x.id} (${x.cle})`).join(', ') : 'aucun'}
              </td>
            </tr>
          </tbody>
        </table>

        <div>
          <p className="outil-sous-titre">Déroulement</p>
          {sim.journal.length === 0 ? (
            <p>Cliquez sur « Étape suivante ».</p>
          ) : (
            <ol>
              {sim.journal.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ol>
          )}
          <p className="sr-only" aria-live="polite">
            {sim.journal.at(-1) ?? ''}
          </p>
        </div>

        <div aria-live="polite">
          {v && (
            <dl className="outil-resultats">
              <div className={v.sommeApres !== v.sommeAvant ? 'depasse' : 'tenu'}>
                <dt>Somme des soldes</dt>
                <dd>
                  {euros(v.sommeAvant)} → {euros(v.sommeApres)}
                </dd>
              </div>
              <div className={v.debitCompte1 > 30 ? 'depasse' : 'tenu'}>
                <dt>Débité du compte 1</dt>
                <dd>{euros(v.debitCompte1)}</dd>
              </div>
              <div>
                <dt>Virements enregistrés</dt>
                <dd>{v.virementsEnregistres}</dd>
              </div>
              <div>
                <dt>Lignes d’audit</dt>
                <dd>{v.lignesAudit}</dd>
              </div>
            </dl>
          )}
        </div>
        <p className="outil-note">
          Modèle simplifié de PostgreSQL au niveau d’isolation par défaut (<em>read committed</em>) : une
          session ne voit que les données validées et ses propres modifications ; un UPDATE ou un SELECT … FOR
          UPDATE attend le verrou de la ligne ; une transaction interrompue est annulée. Le compte 1 a 100 €
          sans découvert, le compte 2 a 50 € et 200 € de découvert autorisé. Les comportements montrés ont
          été reproduits sur PostgreSQL 16.
        </p>
      </div>
    </section>
  );
}
