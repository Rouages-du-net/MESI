import { useId, useState } from 'react';

interface Option {
  text: string;
  correct: boolean;
}

interface QuizProps {
  question: string;
  options: Option[];
  explanation: string;
  /** Situation, extrait de journal, de configuration ou de tableau de bord, affiché avant la question. */
  contexte?: string;
}

/**
 * Question à choix unique : on répond d'abord, l'explication vient ensuite.
 * Rien n'est enregistré (le suivi de progression de Le Web de A à Z pourra être repris plus tard).
 */
export default function Quiz({ question, options, explanation, contexte }: QuizProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const idQuestion = useId();
  const revealed = selected !== null;

  return (
    <div className="quiz not-content" role="group" aria-labelledby={idQuestion}>
      {contexte && (
        <pre className="quiz-contexte" tabIndex={0}>
          <code>{contexte.trim()}</code>
        </pre>
      )}
      <p className="quiz-question" id={idQuestion}>
        {question}
      </p>
      <div className="quiz-options">
        {options.map((opt, i) => {
          let className = 'quiz-option';
          if (revealed) {
            if (opt.correct) className += ' correct';
            else if (i === selected) className += ' incorrect';
          }
          return (
            <button
              key={i}
              type="button"
              className={className}
              onClick={() => setSelected(i)}
              disabled={revealed}
            >
              <span className="quiz-lettre">{String.fromCharCode(65 + i)}.</span>
              <span>{opt.text}</span>
              {revealed && opt.correct && <span aria-label=" (bonne réponse)"> ✅</span>}
              {revealed && i === selected && !opt.correct && (
                <span aria-label=" (votre réponse, incorrecte)"> ❌</span>
              )}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {revealed && (
          <div className="quiz-explication">
            <strong>{options[selected].correct ? 'Bonne réponse.' : 'Pas tout à fait.'}</strong>{' '}
            {explanation}
            <div>
              <button type="button" className="outil-bouton" onClick={() => setSelected(null)}>
                ↺ Réessayer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
