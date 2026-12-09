import { useId, useState } from 'react';
import { PERIMETRES, TACHES_HDS, corrigerChoix, type Perimetre } from '@/lib/cas-sante';

const LIBELLES = Object.fromEntries(PERIMETRES.map((p) => [p.cle, p.libelle])) as Record<Perimetre, string>;

/** Exercice : qui couvre quoi, entre la plateforme certifiée, l'éditeur (activité 5) et les autres textes. */
export default function PerimetreHds() {
  const [reponses, setReponses] = useState<Record<string, Perimetre | ''>>({});
  const [verifie, setVerifie] = useState(false);
  const id = useId();
  const correction = corrigerChoix(TACHES_HDS, reponses);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🏥 Exercice : qui est certifié pour quoi ?
      </p>
      <div className="outil-corps">
        <p className="outil-note">
          La plateforme d’hébergement est certifiée HDS pour les activités 1 à 4 et 6 ; Soins
          Connect l’est pour l’activité 5. Pour chaque tâche, dites qui la couvre, ou si elle relève
          d’une autre obligation que la certification.
        </p>
        <ol className="tri-liste">
          {TACHES_HDS.map((t, i) => {
            const d = correction.details[i];
            const etat = !verifie || d.reponse === '' ? '' : d.juste ? ' correct' : ' incorrect';
            return (
              <li key={t.id} className={`selection-element${etat}`}>
                <label htmlFor={`${id}-${t.id}`} className="tri-situation">
                  {t.texte}
                </label>
                <div className="outil-ligne">
                  <select
                    id={`${id}-${t.id}`}
                    value={reponses[t.id] ?? ''}
                    disabled={verifie}
                    onChange={(e) => setReponses({ ...reponses, [t.id]: e.target.value as Perimetre | '' })}
                  >
                    <option value="">— choisir —</option>
                    {PERIMETRES.map((p) => (
                      <option key={p.cle} value={p.cle}>
                        {p.libelle}
                      </option>
                    ))}
                  </select>
                  {verifie && d.reponse !== '' && <span>{d.juste ? '✅' : '❌'}</span>}
                </div>
                {verifie && (
                  <p className="selection-pourquoi">
                    {!d.juste && (
                      <>
                        Réponse attendue : <strong>{LIBELLES[t.attendu]}</strong>.{' '}
                      </>
                    )}
                    {t.pourquoi}
                    {t.aConfirmer && <em> Point d’interprétation : à valider pour votre propre périmètre.</em>}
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
