import { useId, useState } from 'react';
import {
  CADENCES,
  ajouterJoursOuvres,
  formatDureeMin,
  formatHeure,
  jourSemaine,
  lireEnvois,
  lireHeure,
  planifierMessages,
  verifierEnvois,
  type Priorite,
} from '@/lib/communication';

const PRIORITES: Priorite[] = ['P1', 'P2', 'P3', 'P4'];
const TYPES = { premier: 'Premier message', 'mise-a-jour': 'Mise à jour', fin: 'Message de fin' };

const ENVOIS_EXEMPLES = [
  { libelle: 'Fil rouge (conforme)', texte: '10:45 -> 11:15\n11:15 -> 11:45\n11:45 fin' },
  { libelle: 'Une autre équipe, le même jour', texte: '11:05 -> 11:30\n11:42 -> 12:42\n12:42\n13:10 fin' },
];

const dateFr = (iso: string) => {
  const [a, m, j] = iso.split('-');
  return `${jourSemaine(iso)} ${j}/${m}/${a}`;
};

/** Calendrier des messages selon la priorité, puis contrôle d'une suite de messages réellement envoyés. */
export default function PlanificateurCadence() {
  const [priorite, setPriorite] = useState<Priorite>('P1');
  const [declaration, setDeclaration] = useState('10:40');
  const [premier, setPremier] = useState('10:45');
  const [retab, setRetab] = useState('11:45');
  const [longue, setLongue] = useState(false);
  const [debutLongue, setDebutLongue] = useState('12:00');
  const [intervalleLongue, setIntervalleLongue] = useState('90');
  const [date, setDate] = useState('2026-02-16');
  const [envoisTexte, setEnvoisTexte] = useState(ENVOIS_EXEMPLES[0].texte);
  const id = useId();

  const c = CADENCES[priorite];
  const d = lireHeure(declaration);
  const p = premier.trim() === '' ? undefined : lireHeure(premier);
  const r = lireHeure(retab);
  const dl = lireHeure(debutLongue);
  const il = Number(intervalleLongue.replace(',', '.'));
  const erreurs: string[] = [];
  if (Number.isNaN(d)) erreurs.push('heure de déclaration illisible');
  if (p !== undefined && Number.isNaN(p)) erreurs.push('heure du premier message illisible');
  if (Number.isNaN(r)) erreurs.push('heure de rétablissement illisible');
  else if (!Number.isNaN(d) && r <= d) erreurs.push('le rétablissement doit suivre la déclaration (même journée)');
  if (longue && (Number.isNaN(dl) || !(il >= 5))) erreurs.push('phase longue : début ou intervalle illisible (5 min au moins)');
  if (p !== undefined && !Number.isNaN(p) && !Number.isNaN(d) && p < d) erreurs.push('le premier message ne peut précéder la déclaration');

  const plan =
    erreurs.length === 0
      ? planifierMessages({ priorite, declaration: d, premierEnvoi: p, retablissement: r, phaseLongue: longue ? { debut: dl, intervalle: il } : undefined })
      : [];
  const premierEnRetard = p !== undefined && c.premierMin !== null && !Number.isNaN(p) && p - d > c.premierMin;
  const rapport = c.rapportJoursOuvres !== null && /^\d{4}-\d{2}-\d{2}$/.test(date) ? ajouterJoursOuvres(date, c.rapportJoursOuvres) : null;

  const { envois, illisibles } = lireEnvois(envoisTexte);
  const verdicts = Number.isNaN(d) ? [] : verifierEnvois(priorite, d, envois);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🗓️ Planificateur : quand parler, et le contrôle des messages envoyés
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Priorité">
          {PRIORITES.map((x) => (
            <button key={x} type="button" className="outil-puce" aria-pressed={priorite === x} onClick={() => setPriorite(x)}>
              {x}
            </button>
          ))}
        </div>
        <p className="outil-note">
          {priorite} : premier message {c.premier.toLowerCase()} ; mises à jour : {c.misesAJour.toLowerCase()} ; fin :{' '}
          {c.fin.toLowerCase()}.
        </p>
        <div className="outil-ligne">
          <label htmlFor={`${id}-d`}>Déclaration</label>
          <input id={`${id}-d`} type="text" size={6} value={declaration} onChange={(e) => setDeclaration(e.target.value)} />
          <label htmlFor={`${id}-p`}>Premier message envoyé à</label>
          <input id={`${id}-p`} type="text" size={6} value={premier} onChange={(e) => setPremier(e.target.value)} />
          <label htmlFor={`${id}-r`}>Rétablissement</label>
          <input id={`${id}-r`} type="text" size={6} value={retab} onChange={(e) => setRetab(e.target.value)} />
        </div>
        <div className="outil-ligne">
          <label>
            <input type="checkbox" checked={longue} onChange={(e) => setLongue(e.target.checked)} /> Phase longue annoncée à partir de
          </label>
          <label htmlFor={`${id}-dl`} className="sr-only">
            Début de la phase longue
          </label>
          <input id={`${id}-dl`} type="text" size={6} value={debutLongue} disabled={!longue} onChange={(e) => setDebutLongue(e.target.value)} />
          <label htmlFor={`${id}-il`}>un point toutes les</label>
          <input id={`${id}-il`} type="text" inputMode="decimal" size={4} value={intervalleLongue} disabled={!longue} onChange={(e) => setIntervalleLongue(e.target.value)} />
          <span>min</span>
        </div>

        <div aria-live="polite">
          {erreurs.length > 0 && <p className="retour faux">À corriger : {erreurs.join(' ; ')}.</p>}
          {erreurs.length === 0 && plan.length === 0 && (
            <p className="outil-note">
              {priorite} : pas de cadence fixe. On informe {priorite === 'P3' ? 'à la prise en charge, à chaque étape importante' : 'par un accusé de réception'}, puis à la résolution.
            </p>
          )}
          {premierEnRetard && (
            <p className="retour faux">
              Premier message saisi {p! - d} min après la déclaration : la limite de {c.premierMin} min ({formatHeure(d + c.premierMin!)}) est retenue dans le calendrier.
            </p>
          )}
          {plan.length > 0 && (
            <>
              <table className="outil-table">
                <caption>Calendrier des messages (chacun envoyé à l’heure annoncée par le précédent)</caption>
                <thead>
                  <tr>
                    <th scope="col">Heure d’envoi</th>
                    <th scope="col">Message</th>
                    <th scope="col">Annonce</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.map((e, i) => (
                    <tr key={i}>
                      <th scope="row">{formatHeure(e.heure)}</th>
                      <td>{TYPES[e.type]}</td>
                      <td>
                        {e.prochain === null
                          ? 'Service rétabli'
                          : `Prochain point à ${formatHeure(e.prochain)}${e.intervalle !== c.intervalleMin ? ' (espacement annoncé et expliqué)' : ''}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <dl className="outil-resultats">
                <div>
                  <dt>Messages</dt>
                  <dd>{plan.length}</dd>
                </div>
                <div>
                  <dt>De la déclaration au rétablissement</dt>
                  <dd>{formatDureeMin(r - d)}</dd>
                </div>
                {rapport && (
                  <div>
                    <dt>Rapport écrit au plus tard</dt>
                    <dd>{dateFr(rapport)}</dd>
                  </div>
                )}
              </dl>
            </>
          )}
        </div>
        {c.rapportJoursOuvres !== null && (
          <div className="outil-ligne">
            <label htmlFor={`${id}-date`}>Date de l’incident (AAAA-MM-JJ)</label>
            <input id={`${id}-date`} type="text" size={10} value={date} onChange={(e) => setDate(e.target.value)} />
            <span className="outil-note">jours fériés non comptés</span>
          </div>
        )}

        <p className="outil-sous-titre">Contrôler les messages réellement envoyés</p>
        <div className="outil-ligne" role="group" aria-label="Exemples d’envois">
          {ENVOIS_EXEMPLES.map((x) => (
            <button key={x.libelle} type="button" className="outil-puce" aria-pressed={envoisTexte === x.texte} onClick={() => setEnvoisTexte(x.texte)}>
              {x.libelle}
            </button>
          ))}
        </div>
        <label htmlFor={`${id}-e`}>
          Un message par ligne : <code>heure -&gt; prochain point annoncé</code>, ou <code>heure fin</code> ; ajoutez{' '}
          <code>expliqué</code> si un espacement est annoncé et justifié.
        </label>
        <textarea id={`${id}-e`} rows={4} spellCheck={false} value={envoisTexte} onChange={(e) => setEnvoisTexte(e.target.value)} />
        <div aria-live="polite">
          {illisibles.length > 0 && <p className="retour faux">Ligne(s) illisible(s) : {illisibles.join(', ')}.</p>}
          {verdicts.length > 0 && (
            <table className="outil-table">
              <caption>Contrôle au regard de la cadence {priorite}, déclaration à {Number.isNaN(d) ? '?' : formatHeure(d)}</caption>
              <thead>
                <tr>
                  <th scope="col">Envoi</th>
                  <th scope="col">Verdict</th>
                </tr>
              </thead>
              <tbody>
                {verdicts.map((v, i) => (
                  <tr key={i} className={v.problemes.length ? 'maillon-faible' : ''}>
                    <th scope="row">
                      {formatHeure(v.envoi.heure)}
                      {v.envoi.fin ? ' (fin)' : v.envoi.prochain !== null ? ` → ${formatHeure(v.envoi.prochain)}` : ''}
                    </th>
                    <td>{v.problemes.length === 0 ? <span className="critere-ok">✓ conforme</span> : v.problemes.map((x, j) => <p key={j} className="critere-ko">✗ {x}</p>)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
