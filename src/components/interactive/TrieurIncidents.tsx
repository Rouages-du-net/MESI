import { useId, useState } from 'react';
import { CAS_TRI, NATURES, corrigerTri, type Nature } from '@/lib/cycle-incident';

const LIBELLES = Object.fromEntries(NATURES.map((n) => [n.cle, n.libelle])) as Record<Nature, string>;

/** Classer des situations concrètes : événement, alerte, incident, problème ou demande. */
export default function TrieurIncidents() {
  const [reponses, setReponses] = useState<Record<string, Nature | ''>>({});
  const [verifie, setVerifie] = useState(false);
  const id = useId();
  const correction = corrigerTri(reponses);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🗂️ Trieur : de quoi s’agit-il ?
      </p>
      <div className="outil-corps">
        <p className="outil-note">
          Pour chaque situation, choisissez la nature qui décide du traitement, puis vérifiez. La
          correction donne la première action attendue.
        </p>
        <ol className="tri-liste">
          {CAS_TRI.map((c, i) => {
            const d = correction.details[i];
            const etat = !verifie || d.reponse === '' ? '' : d.juste ? ' correct' : ' incorrect';
            return (
              <li key={c.id} className={`selection-element${etat}`}>
                <label htmlFor={`${id}-${c.id}`} className="tri-situation">
                  {c.situation}
                </label>
                <div className="outil-ligne">
                  <select
                    id={`${id}-${c.id}`}
                    value={reponses[c.id] ?? ''}
                    disabled={verifie}
                    onChange={(e) => setReponses({ ...reponses, [c.id]: e.target.value as Nature | '' })}
                  >
                    <option value="">— choisir —</option>
                    {NATURES.map((n) => (
                      <option key={n.cle} value={n.cle}>
                        {n.libelle}
                      </option>
                    ))}
                  </select>
                  {verifie && d.reponse !== '' && <span>{d.juste ? '✅' : '❌'}</span>}
                </div>
                {verifie && (
                  <p className="selection-pourquoi">
                    {!d.juste && <>Réponse attendue : <strong>{LIBELLES[c.attendu]}</strong>. </>}
                    {c.pourquoi} <em>Première action :</em> {c.action}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
        <div aria-live="polite">
          {!verifie ? (
            <button
              type="button"
              className="outil-bouton"
              disabled={correction.repondues === 0}
              onClick={() => setVerifie(true)}
            >
              Vérifier ({correction.repondues} sur {correction.total} classées)
            </button>
          ) : (
            <>
              <p className={`retour ${correction.justes === correction.total ? 'juste' : 'faux'}`}>
                {correction.justes} sur {correction.total} justes
                {correction.repondues < correction.total &&
                  ` (${correction.total - correction.repondues} sans réponse)`}
                .
              </p>
              <button
                type="button"
                className="outil-bouton"
                onClick={() => {
                  setVerifie(false);
                  setReponses({});
                }}
              >
                ↺ Recommencer
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
