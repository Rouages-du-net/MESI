import { useId, useState } from 'react';

interface Element {
  text: string;
  correct: boolean;
  /** Pourquoi cet élément est (ou n'est pas) à cocher, affiché après vérification. */
  pourquoi?: string;
}

interface SelectionMultipleProps {
  question: string;
  elements: Element[];
  /** Conclusion affichée après vérification. */
  explanation?: string;
  contexte?: string;
}

/** Question à plusieurs bonnes réponses : on coche, on vérifie, chaque élément est commenté. */
export default function SelectionMultiple({ question, elements, explanation, contexte }: SelectionMultipleProps) {
  const [coches, setCoches] = useState<boolean[]>(() => elements.map(() => false));
  const [verifie, setVerifie] = useState(false);
  const id = useId();
  const justes = elements.filter((e, i) => e.correct === coches[i]).length;

  return (
    <fieldset className="quiz selection-multiple not-content">
      <legend className="sr-only">{question}</legend>
      {contexte && (
        <pre className="quiz-contexte" tabIndex={0}>
          <code>{contexte.trim()}</code>
        </pre>
      )}
      <p className="quiz-question" aria-hidden="true">
        {question}
      </p>
      <p className="selection-consigne">Plusieurs réponses possibles.</p>
      <ul className="selection-liste">
        {elements.map((e, i) => {
          const etat = !verifie ? '' : e.correct === coches[i] ? ' correct' : ' incorrect';
          return (
            <li key={i} className={`selection-element${etat}`}>
              <label htmlFor={`${id}-${i}`}>
                <input
                  id={`${id}-${i}`}
                  type="checkbox"
                  checked={coches[i]}
                  disabled={verifie}
                  onChange={() => setCoches((c) => c.map((v, k) => (k === i ? !v : v)))}
                />
                <span>{e.text}</span>
                {verifie && <span>{e.correct === coches[i] ? ' ✅' : ' ❌'}</span>}
              </label>
              {verifie && e.pourquoi && (
                <p className="selection-pourquoi">
                  {e.correct ? 'À cocher : ' : 'À laisser : '}
                  {e.pourquoi}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <div className="selection-actions" aria-live="polite">
        {!verifie ? (
          <button type="button" className="outil-bouton" onClick={() => setVerifie(true)}>
            Vérifier
          </button>
        ) : (
          <div className="quiz-explication">
            <strong>
              {justes === elements.length ? 'Tout juste.' : `${justes} sur ${elements.length} justes.`}
            </strong>{' '}
            {explanation}
            <div>
              <button
                type="button"
                className="outil-bouton"
                onClick={() => {
                  setVerifie(false);
                  setCoches(elements.map(() => false));
                }}
              >
                ↺ Réessayer
              </button>
            </div>
          </div>
        )}
      </div>
    </fieldset>
  );
}
