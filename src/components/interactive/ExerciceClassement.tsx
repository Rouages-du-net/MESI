import { useId, useState } from 'react';
import { corrigerChoix } from '@/lib/cas-sante';
import type { ElementClassement } from '@/lib/rgpd';

interface ExerciceClassementProps {
  titre: string;
  consigne: string;
  choix: { cle: string; libelle: string }[];
  elements: ElementClassement[];
}

/** Exercice générique : une catégorie à choisir pour chaque élément, puis correction commentée. */
export default function ExerciceClassement({ titre, consigne, choix, elements }: ExerciceClassementProps) {
  const [reponses, setReponses] = useState<Record<string, string>>({});
  const [verifie, setVerifie] = useState(false);
  const id = useId();
  const correction = corrigerChoix(elements, reponses);
  const libelle = (cle: string) => choix.find((c) => c.cle === cle)?.libelle ?? cle;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🗂️ {titre}
      </p>
      <div className="outil-corps">
        <p className="outil-note">{consigne}</p>
        <ol className="tri-liste">
          {elements.map((e, i) => {
            const d = correction.details[i];
            const etat = !verifie || d.reponse === '' ? '' : d.juste ? ' correct' : ' incorrect';
            return (
              <li key={e.id} className={`selection-element${etat}`}>
                <label htmlFor={`${id}-${e.id}`} className="tri-situation">
                  {e.texte}
                </label>
                <div className="outil-ligne">
                  <select
                    id={`${id}-${e.id}`}
                    value={reponses[e.id] ?? ''}
                    disabled={verifie}
                    onChange={(ev) => setReponses({ ...reponses, [e.id]: ev.target.value })}
                  >
                    <option value="">— choisir —</option>
                    {choix.map((c) => (
                      <option key={c.cle} value={c.cle}>
                        {c.libelle}
                      </option>
                    ))}
                  </select>
                  {verifie && d.reponse !== '' && <span>{d.juste ? '✅ Juste' : '❌ À revoir'}</span>}
                </div>
                {verifie && (
                  <p className="selection-pourquoi">
                    <strong>{libelle(e.attendu)}.</strong> {e.pourquoi}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
        <div aria-live="polite">
          {!verifie ? (
            <button type="button" className="outil-bouton" disabled={correction.repondues === 0} onClick={() => setVerifie(true)}>
              Vérifier ({correction.repondues} sur {correction.total})
            </button>
          ) : (
            <>
              <p className={`retour ${correction.justes === correction.total ? 'juste' : 'faux'}`}>
                {correction.justes} sur {correction.total} justes.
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
