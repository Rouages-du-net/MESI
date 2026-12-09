import { useId, useState } from 'react';
import {
  FILE_TICKETS,
  LIBELLE_IMPACT,
  LIBELLE_URGENCE,
  NIVEAUX,
  PRIORITES,
  corrigerTicket,
  rang,
  scoreFile,
  type Niveau,
  type Priorite,
  type Reponse,
} from '@/lib/priorisation';

const VIDE: Reponse = { impact: '', urgence: '', priorite: '' };

/** Une file de tickets à qualifier : impact, urgence, priorité, puis correction commentée. */
export default function ExercicePriorisation() {
  const [reponses, setReponses] = useState<Reponse[]>(FILE_TICKETS.map(() => VIDE));
  const [verifie, setVerifie] = useState(false);
  const id = useId();
  const maj = (i: number, p: Partial<Reponse>) => {
    setReponses(reponses.map((r, k) => (k === i ? { ...r, ...p } : r)));
    setVerifie(false);
  };
  const complet = reponses.every((r) => r.impact && r.urgence && r.priorite);
  const score = scoreFile(FILE_TICKETS, reponses);
  const ordre = FILE_TICKETS.map((t) => ({ t, p: t.priorites[0] }))
    .sort((a, b) => rang(a.p) - rang(b.p))
    .map((x) => `${x.t.id} (${x.p})`);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🎫 Exercice : prioriser la file de tickets
      </p>
      <div className="outil-corps">
        <p>
          Le portail client, le site marchand et la paie figurent dans la liste des services
          critiques. Pour chaque ticket, évaluez l’impact et l’urgence avec les critères du
          chapitre, puis choisissez la priorité.
        </p>
        <ol style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', paddingLeft: '1.2rem' }}>
          {FILE_TICKETS.map((t, i) => {
            const r = reponses[i];
            const c = corrigerTicket(t, r);
            return (
              <li key={t.id}>
                <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend>
                    <strong>{t.id}.</strong> {t.texte}
                  </legend>
                  <div className="outil-ligne">
                    <label htmlFor={`${id}-${i}-i`}>Impact</label>
                    <select id={`${id}-${i}-i`} value={r.impact} onChange={(e) => maj(i, { impact: e.target.value as Niveau })}>
                      <option value="">—</option>
                      {NIVEAUX.map((n) => (
                        <option key={n} value={n}>
                          {LIBELLE_IMPACT[n]}
                        </option>
                      ))}
                    </select>
                    <label htmlFor={`${id}-${i}-u`}>Urgence</label>
                    <select id={`${id}-${i}-u`} value={r.urgence} onChange={(e) => maj(i, { urgence: e.target.value as Niveau })}>
                      <option value="">—</option>
                      {NIVEAUX.map((n) => (
                        <option key={n} value={n}>
                          {LIBELLE_URGENCE[n]}
                        </option>
                      ))}
                    </select>
                    <label htmlFor={`${id}-${i}-p`}>Priorité</label>
                    <select id={`${id}-${i}-p`} value={r.priorite} onChange={(e) => maj(i, { priorite: e.target.value as Priorite })}>
                      <option value="">—</option>
                      {PRIORITES.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  {verifie && (
                    <div style={{ marginTop: '0.4rem' }}>
                      <p className={c.prioriteOk ? 'retour juste' : 'retour faux'}>
                        {c.prioriteOk ? '✅' : '❌'} Priorité {r.priorite || 'non choisie'} ; attendu :{' '}
                        {t.priorites.join(' ou ')}. Impact {c.impactOk ? 'juste' : 'à revoir'}, urgence{' '}
                        {c.urgenceOk ? 'défendable' : 'à revoir'}.
                        {c.grille && !c.coherente && ` Avec votre impact et votre urgence, la matrice donne ${c.grille}.`}
                      </p>
                      <p className="outil-note">{t.explication}</p>
                    </div>
                  )}
                </fieldset>
              </li>
            );
          })}
        </ol>
        <div className="outil-ligne">
          <button type="button" className="outil-bouton" onClick={() => setVerifie(true)}>
            Vérifier la file
          </button>
          <button
            type="button"
            className="outil-bouton secondaire"
            onClick={() => {
              setReponses(FILE_TICKETS.map(() => VIDE));
              setVerifie(false);
            }}
          >
            Recommencer
          </button>
        </div>
        <div aria-live="polite">
          {verifie && (
            <dl className="outil-resultats">
              <div className={score === FILE_TICKETS.length ? 'tenu' : undefined}>
                <dt>Priorités acceptées</dt>
                <dd>
                  {score} sur {FILE_TICKETS.length}
                  {!complet && ' (file incomplète)'}
                </dd>
              </div>
              <div>
                <dt>Ordre de traitement selon la grille</dt>
                <dd style={{ fontSize: '0.9rem' }}>{ordre.join(', ')}</dd>
              </div>
            </dl>
          )}
        </div>
        <p className="outil-note">
          Plusieurs réponses sont parfois défendables : ce qui compte est de pouvoir justifier
          l’impact et l’urgence par des faits, et que la priorité suive la matrice ou que l’écart
          soit écrit.
        </p>
      </div>
    </section>
  );
}
