import { useId, useState } from 'react';
import { PAGES_CHAPITRES, PARTIES, QUESTIONS, bareme, chapitresARevoir, scoreParPartie } from '@/lib/synthese';

/**
 * Bilan du questionnaire de révision : on coche les questions manquées, l'outil donne le score,
 * l'appréciation du barème et les chapitres à relire (avec un lien quand le chapitre est adapté).
 */
export default function BilanQuestionnaire() {
  const [manquees, setManquees] = useState<number[]>([]);
  const id = useId();
  const bonnes = QUESTIONS.length - manquees.length;
  const { conseil } = bareme(bonnes);
  const chapitres = chapitresARevoir(manquees);
  const parPartie = scoreParPartie(manquees);

  const basculer = (n: number) =>
    setManquees((m) => (m.includes(n) ? m.filter((x) => x !== n) : [...m, n].sort((a, b) => a - b)));

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        📋 Bilan : votre score et les chapitres à relire
      </p>
      <div className="outil-corps">
        <p className="outil-note">
          Cochez les questions que vous avez manquées (première réponse fausse, ou bonne réponse
          trouvée au hasard).
        </p>
        {PARTIES.map((p) => (
          <fieldset key={p.id} className="bilan-partie">
            <legend>
              Partie {p.id} : {p.titre}
            </legend>
            <div className="outil-ligne">
              {QUESTIONS.filter((q) => q.partie === p.id).map((q) => (
                <label key={q.numero} className="bilan-question">
                  <input
                    type="checkbox"
                    checked={manquees.includes(q.numero)}
                    onChange={() => basculer(q.numero)}
                  />
                  Q{q.numero}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <div className="outil-ligne">
          <button type="button" className="outil-bouton secondaire" onClick={() => setManquees([])}>
            ↺ Tout décocher
          </button>
        </div>

        <div aria-live="polite">
          <dl className="outil-resultats">
            <div className={bonnes >= 26 ? 'tenu' : bonnes < 20 ? 'depasse' : undefined}>
              <dt>Score</dt>
              <dd>{bonnes} / 30</dd>
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <dt>Barème indicatif</dt>
              <dd>{conseil}</dd>
            </div>
          </dl>
        </div>

        <table className="outil-table">
          <caption>Bonnes réponses par partie</caption>
          <thead>
            <tr>
              <th scope="col">Partie</th>
              <th scope="col">Bonnes réponses</th>
            </tr>
          </thead>
          <tbody>
            {parPartie.map((s) => (
              <tr key={s.partie} className={s.bonnes < s.total / 2 ? 'maillon-faible' : undefined}>
                <th scope="row">{s.partie}</th>
                <td>
                  {s.bonnes} / {s.total}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {chapitres.length > 0 && (
          <div>
            <p className="outil-sous-titre">Chapitres à relire</p>
            <ul>
              {chapitres.map((c) => {
                const page = PAGES_CHAPITRES[c];
                return (
                  <li key={c}>
                    {page ? (
                      <a href={page.lien}>
                        Chapitre {c} : {page.titre}
                      </a>
                    ) : (
                      <>Chapitre {c} du livre (pas encore adapté dans le cours)</>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
