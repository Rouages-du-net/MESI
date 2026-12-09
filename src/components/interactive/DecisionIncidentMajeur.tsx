import { useId, useState } from 'react';
import { formatDuree } from '@/lib/dispo';
import { decider, type Priorite, type Situation } from '@/lib/cycle-incident';

const INITIALE: Situation = {
  symptome: 'doute',
  serviceCritique: false,
  partUtilisateurs: 0.1,
  siteEntier: false,
  donnees: false,
  securite: false,
  priorite: 'P3',
  dureeMin: 10,
  piste: true,
  publicVisible: false,
  douteCritere: false,
};

const SCENARIOS: { libelle: string; s: Situation }[] = [
  { libelle: 'Départ : une alerte, rien de sûr', s: INITIALE },
  {
    libelle: 'Fil rouge à 10:40',
    s: { ...INITIALE, symptome: 'oui', serviceCritique: true, partUtilisateurs: 1, priorite: 'P1', dureeMin: 10, piste: false },
  },
  {
    libelle: 'Fil rouge à 11:00, sans piste',
    s: { ...INITIALE, symptome: 'oui', serviceCritique: true, partUtilisateurs: 1, priorite: 'P1', dureeMin: 30, piste: false },
  },
  {
    libelle: 'Export PDF en panne depuis 2 h',
    s: { ...INITIALE, symptome: 'oui', partUtilisateurs: 0.4, priorite: 'P2', dureeMin: 120, piste: true },
  },
  {
    libelle: 'Clic sur un lien d’hameçonnage',
    s: { ...INITIALE, symptome: 'doute', partUtilisateurs: 0.01, priorite: 'P3', securite: true, douteCritere: true, dureeMin: 5 },
  },
];

const CASES: { cle: keyof Situation; libelle: string }[] = [
  { cle: 'serviceCritique', libelle: 'Service critique indisponible ou inutilisable' },
  { cle: 'siteEntier', libelle: 'Un site entier est touché' },
  { cle: 'donnees', libelle: 'Perte, corruption ou exposition de données' },
  { cle: 'securite', libelle: 'Compromission avérée ou fortement suspectée' },
  { cle: 'publicVisible', libelle: 'Visible publiquement (presse, réseaux sociaux)' },
  { cle: 'douteCritere', libelle: 'Doute sur l’un de ces critères' },
  { cle: 'piste', libelle: 'L’équipe a une piste sérieuse' },
];

/** Applique les critères d'incident majeur et les délais d'escalade d'exemple du chapitre. */
export default function DecisionIncidentMajeur() {
  const [s, setS] = useState<Situation>(INITIALE);
  const id = useId();
  const d = decider(s);
  const maj = <K extends keyof Situation>(k: K, v: Situation[K]) => setS({ ...s, [k]: v });

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🚨 Décision : incident, incident majeur, escalade ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Situations">
          {SCENARIOS.map((sc) => (
            <button key={sc.libelle} type="button" className="outil-puce" aria-pressed={sc.s === s} onClick={() => setS(sc.s)}>
              {sc.libelle}
            </button>
          ))}
        </div>

        <fieldset className="outil-ligne">
          <legend>Le symptôme est-il réel et persistant ?</legend>
          {(['oui', 'doute', 'non'] as const).map((v) => (
            <label key={v}>
              <input type="radio" name={`${id}-symptome`} checked={s.symptome === v} onChange={() => maj('symptome', v)} />{' '}
              {v === 'oui' ? 'Oui' : v === 'doute' ? 'Je ne sais pas' : 'Non, fausse alerte'}
            </label>
          ))}
        </fieldset>

        <div className="outil-ligne">
          <label htmlFor={`${id}-prio`}>Priorité actuelle</label>
          <select id={`${id}-prio`} value={s.priorite} onChange={(e) => maj('priorite', e.target.value as Priorite)}>
            {(['P1', 'P2', 'P3', 'P4'] as const).map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <label htmlFor={`${id}-part`}>Utilisateurs du service touchés</label>
          <select id={`${id}-part`} value={String(s.partUtilisateurs)} onChange={(e) => maj('partUtilisateurs', Number(e.target.value))}>
            <option value="0.01">quelques-uns</option>
            <option value="0.1">environ 10 %</option>
            <option value="0.4">environ 40 %</option>
            <option value="0.5">la moitié</option>
            <option value="0.6">environ 60 %</option>
            <option value="1">tous</option>
          </select>
        </div>

        <div className="outil-curseur">
          <label htmlFor={`${id}-duree`}>Temps écoulé depuis le début : {formatDuree(s.dureeMin)}</label>
          <input
            id={`${id}-duree`}
            type="range"
            min={0}
            max={240}
            step={5}
            value={s.dureeMin}
            onChange={(e) => maj('dureeMin', Number(e.target.value))}
          />
        </div>

        <fieldset className="outil-ligne">
          <legend>Constats</legend>
          {CASES.map((c) => (
            <label key={c.cle}>
              <input type="checkbox" checked={s[c.cle] as boolean} onChange={(e) => maj(c.cle, e.target.checked as never)} />{' '}
              {c.libelle}
            </label>
          ))}
        </fieldset>

        <div aria-live="polite">
          <dl className="outil-resultats">
            <div className={d.niveau === 'majeur' ? 'depasse' : 'tenu'}>
              <dt>Décision</dt>
              <dd>
                {d.niveau === 'fausse-alerte'
                  ? 'Fausse alerte : la noter et corriger la règle'
                  : d.niveau === 'incident'
                    ? `Ouvrir un incident${s.symptome === 'doute' ? ' (dans le doute, on déclare)' : ''}, traitement courant`
                    : 'Déclarer un incident majeur'}
              </dd>
            </div>
          </dl>
          {d.niveau === 'majeur' && (
            <>
              <p className="outil-sous-titre">Critères remplis</p>
              <ul>
                {d.criteres.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
              <p className="outil-sous-titre">À faire tout de suite</p>
              <ul>
                <li>Nommer le responsable de l’incident (qui ne diagnostique pas lui-même).</li>
                <li>Ouvrir le canal dédié, lien vers le ticket épinglé.</li>
                <li>Premier message aux utilisateurs et à la direction sous 15 minutes.</li>
              </ul>
            </>
          )}
          {d.niveau !== 'fausse-alerte' && d.escalades.length > 0 && (
            <>
              <p className="outil-sous-titre">Escalades</p>
              <ul>
                {d.escalades.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </>
          )}
        </div>
        <p className="outil-note">
          Seuils d’exemple du chapitre : plus de la moitié des utilisateurs, P2 non rétabli après
          2 h, P1 sans piste après 30 min, P1 non rétabli après 2 h. Chaque organisation écrit les
          siens à l’avance ; la priorité elle-même vient de la matrice du chapitre 18.
        </p>
      </div>
    </section>
  );
}
