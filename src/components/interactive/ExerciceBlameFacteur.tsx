import { useId, useState } from 'react';
import { FORMULATIONS, corrigerFormulations } from '@/lib/retex';

/** Exercice : pour chaque phrase tirée d'un REX, blâme ou facteur contributif ? */
export default function ExerciceBlameFacteur() {
  const [reponses, setReponses] = useState<(boolean | null)[]>(FORMULATIONS.map(() => null));
  const [verifie, setVerifie] = useState(false);
  const id = useId();

  const repondues = reponses.filter((r) => r !== null).length;
  const justes = corrigerFormulations(reponses);
  const choisir = (i: number, blame: boolean) => {
    setReponses(reponses.map((r, k) => (k === i ? blame : r)));
    setVerifie(false);
  };

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔍 Exercice : blâme ou facteur contributif ?
      </p>
      <div className="outil-corps">
        <p>
          Chaque phrase est tirée d’un document de REX. Désigne-t-elle un coupable (blâme) ou
          décrit-elle une condition sur laquelle on peut agir (facteur contributif) ?
        </p>
        <ol className="copies">
          {FORMULATIONS.map((f, i) => {
            const r = reponses[i];
            const juste = r === f.blame;
            return (
              <li key={i} className="copie">
                <fieldset className="outil-ligne copie-options">
                  <legend>« {f.texte} »</legend>
                  <label>
                    <input type="radio" name={`${id}-${i}`} checked={r === true} onChange={() => choisir(i, true)} /> Blâme
                  </label>
                  <label>
                    <input type="radio" name={`${id}-${i}`} checked={r === false} onChange={() => choisir(i, false)} /> Facteur
                    contributif
                  </label>
                </fieldset>
                {verifie && r !== null && (
                  <div className={`retour ${juste ? 'juste' : 'faux'}`}>
                    <p>
                      {juste ? '✅ ' : '❌ '}
                      {f.blame ? 'Blâme. ' : 'Facteur contributif. '}
                      {f.pourquoi}
                    </p>
                    {f.reformulation && (
                      <p>
                        <strong>Reformulation possible :</strong> {f.reformulation}
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        <div className="outil-ligne">
          <button type="button" className="outil-bouton" disabled={repondues === 0} onClick={() => setVerifie(true)}>
            Vérifier
          </button>
          <button
            type="button"
            className="outil-bouton secondaire"
            onClick={() => {
              setReponses(FORMULATIONS.map(() => null));
              setVerifie(false);
            }}
          >
            Recommencer
          </button>
        </div>
        <p aria-live="polite">
          {verifie &&
            `${justes} réponse${justes > 1 ? 's' : ''} juste${justes > 1 ? 's' : ''} sur ${FORMULATIONS.length}` +
              (repondues < FORMULATIONS.length ? ` (${FORMULATIONS.length - repondues} sans réponse).` : '.')}
        </p>
      </div>
    </section>
  );
}
