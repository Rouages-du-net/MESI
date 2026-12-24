import { useId, useState } from 'react';
import { CLAVIER, RESTITUTION, SERVICES_ETAT, type VersionPage } from '@/lib/accessibilite';

type Vue = 'ecran' | 'gris' | 'lecteur' | 'clavier';

const VERSIONS: { cle: VersionPage; libelle: string }[] = [
  { cle: 'avant', libelle: 'Première version' },
  { cle: 'apres', libelle: 'Version corrigée' },
];
const VUES: { cle: Vue; libelle: string }[] = [
  { cle: 'ecran', libelle: '👁️ À l’écran' },
  { cle: 'gris', libelle: '⚫ Sans les couleurs' },
  { cle: 'lecteur', libelle: '🔊 Au lecteur d’écran' },
  { cle: 'clavier', libelle: '⌨️ Au clavier' },
];

/** Aperçu dessiné : une image pour les technologies d'assistance, sans élément interactif factice. */
function Apercu({ version, gris }: { version: VersionPage; gris: boolean }) {
  const corrigee = version === 'apres';
  const description = corrigee
    ? 'Aperçu : chaque service a un état écrit en toutes lettres, avec un symbole.'
    : 'Aperçu : chaque service est suivi d’une pastille de couleur, sans texte.';
  return (
    <div className={`apercu-etat${gris ? ' sans-couleur' : ''}`} role="img" aria-label={description}>
      <div aria-hidden="true">
        <p className="apercu-etat-titre">État des services</p>
        <p>{corrigee ? 'Dernière mise à jour : 7 décembre 2026, 10 h 42' : 'Mis à jour il y a 30 s'}</p>
        {corrigee && <p>2 services sur 3 rencontrent un problème.</p>}
        <div className="apercu-etat-grille">
          {SERVICES_ETAT.map((s) => (
            <div key={s.nom}>
              <span>{s.nom}</span>
              {corrigee ? (
                <span>
                  <strong className={`signe-${s.classe}`}>{s.signe}</strong> {s.texte}
                </span>
              ) : (
                <span className={`pastille pastille-${s.classe}`} />
              )}
            </div>
          ))}
        </div>
        <span className="apercu-etat-bouton">{corrigee ? 'Actualiser la page' : 'Actualiser'}</span>
      </div>
    </div>
  );
}

/** La même page d'état, vue, entendue et parcourue au clavier. */
export default function DeuxPagesEtat() {
  const [version, setVersion] = useState<VersionPage>('avant');
  const [vue, setVue] = useState<Vue>('ecran');
  const id = useId();

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🚦 Quel service est en panne ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Version de la page">
          {VERSIONS.map((v) => (
            <button key={v.cle} type="button" className="outil-puce" aria-pressed={version === v.cle} onClick={() => setVersion(v.cle)}>
              {v.libelle}
            </button>
          ))}
        </div>
        <div className="outil-ligne" role="group" aria-label="Façon de la consulter">
          {VUES.map((v) => (
            <button key={v.cle} type="button" className="outil-puce" aria-pressed={vue === v.cle} onClick={() => setVue(v.cle)}>
              {v.libelle}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          {(vue === 'ecran' || vue === 'gris') && <Apercu version={version} gris={vue === 'gris'} />}
          {vue === 'lecteur' && (
            <>
              <p className="outil-note">Ce que l’on entend, dans l’ordre (restitution simplifiée) :</p>
              <ol>
                {RESTITUTION[version].map((l) => (
                  <li key={l}>« {l} »</li>
                ))}
              </ol>
            </>
          )}
          {vue === 'clavier' && (
            <>
              <p className="outil-note">Éléments atteints avec la touche Tab :</p>
              <ol>
                {CLAVIER[version].map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ol>
              {version === 'avant' && <p className="retour faux">« Actualiser » n’est jamais atteint : ce n’est pas un vrai bouton.</p>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
