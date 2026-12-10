import { useId, useState } from 'react';
import { CONSTATS, HORIZONS, corrigerChoix, type Horizon } from '@/lib/cas-sante';

const LIBELLES = Object.fromEntries(HORIZONS.map((h) => [h.cle, h.libelle])) as Record<Horizon, string>;

/** Exercice : placer les neuf constats du diagnostic dans le temps, puis comparer au plan proposé. */
export default function PrioritesSoinsConnect() {
  const [reponses, setReponses] = useState<Record<string, Horizon | ''>>({});
  const [verifie, setVerifie] = useState(false);
  const id = useId();
  const correction = corrigerChoix(CONSTATS, reponses);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🧭 Exercice : vos priorités avant de lire le plan
      </p>
      <div className="outil-corps">
        <p className="outil-note">
          Nous sommes en septembre 2025. L’audit HDS a lieu en avril 2026, l’ancien certificat
          expire le 16 mai 2026. Pour chaque constat, choisissez quand le traiter, puis comparez
          avec le plan proposé.
        </p>
        <ol className="tri-liste">
          {CONSTATS.map((c, i) => {
            const d = correction.details[i];
            const etat = !verifie || d.reponse === '' ? '' : d.juste ? ' correct' : ' incorrect';
            return (
              <li key={c.id} className={`selection-element${etat}`}>
                <label htmlFor={`${id}-${c.id}`} className="tri-situation">
                  <strong>Constat {c.numero}.</strong> {c.titre}
                </label>
                <div className="outil-ligne">
                  <select
                    id={`${id}-${c.id}`}
                    value={reponses[c.id] ?? ''}
                    disabled={verifie}
                    onChange={(e) => setReponses({ ...reponses, [c.id]: e.target.value as Horizon | '' })}
                  >
                    <option value="">— quand ? —</option>
                    {HORIZONS.map((h) => (
                      <option key={h.cle} value={h.cle}>
                        {h.libelle}
                      </option>
                    ))}
                  </select>
                  {verifie && d.reponse !== '' && <span>{d.juste ? '✅' : '❌'}</span>}
                </div>
                {verifie && (
                  <p className="selection-pourquoi">
                    Plan proposé : <strong>{LIBELLES[c.attendu]}</strong>
                    {d.juste && d.reponse !== c.attendu && ' (votre choix se défend aussi)'}. {c.pourquoi}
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
              Comparer au plan ({correction.repondues} sur {correction.total} placés)
            </button>
          ) : (
            <>
              <p className={`retour ${correction.justes === correction.total ? 'juste' : 'faux'}`}>
                {correction.justes} sur {correction.total} conformes au plan proposé
                {correction.repondues < correction.total &&
                  ` (${correction.total - correction.repondues} sans réponse)`}
                .
              </p>
              <table className="outil-table">
                <caption>Le plan proposé, en trois temps</caption>
                <thead>
                  <tr>
                    <th scope="col">Quand</th>
                    <th scope="col">Constats</th>
                  </tr>
                </thead>
                <tbody>
                  {HORIZONS.map((h) => (
                    <tr key={h.cle}>
                      <th scope="row">{h.libelle}</th>
                      <td>
                        {CONSTATS.filter((c) => c.attendu === h.cle)
                          .map((c) => `n° ${c.numero}`)
                          .join(', ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
