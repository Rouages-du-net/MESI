import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';

interface ReponseNumeriqueProps {
  question: string;
  attendu: number;
  /** Écart accepté, dans l'unité de la réponse. */
  tolerance: number;
  unite?: string;
  /** Indice proposé après une première erreur. */
  indice?: string;
  /** Raisonnement complet, affiché une fois la bonne réponse trouvée ou sur demande. */
  solution: string;
}

/** Question à réponse chiffrée, vérifiée avec une tolérance (virgule ou point acceptés). */
export default function ReponseNumerique({
  question,
  attendu,
  tolerance,
  unite,
  indice,
  solution,
}: ReponseNumeriqueProps) {
  const [saisie, setSaisie] = useState('');
  const [essais, setEssais] = useState(0);
  const [etat, setEtat] = useState<'attente' | 'juste' | 'faux' | 'illisible'>('attente');
  const [voirSolution, setVoirSolution] = useState(false);
  const id = useId();

  const verifier = (e: { preventDefault(): void }) => {
    e.preventDefault();
    const n = lireNombre(saisie);
    if (Number.isNaN(n)) return setEtat('illisible');
    setEssais((k) => k + 1);
    setEtat(Math.abs(n - attendu) <= tolerance ? 'juste' : 'faux');
  };

  const afficherSolution = etat === 'juste' || voirSolution;

  return (
    <form className="reponse-numerique not-content" onSubmit={verifier}>
      <label htmlFor={id} className="reponse-numerique-question">
        {question}
      </label>
      <div className="reponse-numerique-saisie">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={saisie}
          onChange={(e) => {
            setSaisie(e.target.value);
            if (etat !== 'juste') setEtat('attente');
          }}
          aria-describedby={`${id}-retour`}
        />
        {unite && <span>{unite}</span>}
        <button type="submit" className="outil-bouton">
          Vérifier
        </button>
        {!afficherSolution && essais > 0 && (
          <button type="button" className="outil-bouton secondaire" onClick={() => setVoirSolution(true)}>
            Voir la solution
          </button>
        )}
      </div>
      <div id={`${id}-retour`} aria-live="polite">
        {etat === 'juste' && <p className="retour juste">✅ Juste.</p>}
        {etat === 'faux' && (
          <p className="retour faux">
            ❌ Pas encore. {essais > 1 && indice ? `Indice : ${indice}` : 'Vérifiez votre calcul et réessayez.'}
          </p>
        )}
        {etat === 'illisible' && <p className="retour faux">Saisissez un nombre, par exemple 99,9.</p>}
        {afficherSolution && (
          <div className="reponse-numerique-solution">
            <strong>
              Réponse : {formatNombre(attendu, 4)}
              {unite ? ` ${unite}` : ''}.
            </strong>{' '}
            {solution}
          </div>
        )}
      </div>
    </form>
  );
}
