import { useId, useState } from 'react';
import {
  FONDS, PALETTE, SEUIL_GRAPHIQUE, SEUIL_TEXTE, contraste, formatContraste, lireCouleur, variante, versHexa,
} from '@/lib/accessibilite';

const verdict = (r: number, seuil: number) => (r >= seuil ? '✅ suffisant' : '❌ insuffisant');

/** Contraste WCAG d'une palette d'états, sur fond clair ou sombre, avec une variante conforme. */
export default function VerificateurContraste() {
  const [fond, setFond] = useState(FONDS[0].hexa);
  const [couleur, setCouleur] = useState(PALETTE[2].hexa);
  const id = useId();
  const f = lireCouleur(fond);
  const c = lireCouleur(couleur);
  const r = f && c ? contraste(c, f) : null;
  const v = f && c && r !== null && r < SEUIL_TEXTE ? variante(c, f, SEUIL_TEXTE) : null;

  const champ = (cle: string, libelle: string, valeur: string, changer: (x: string) => void) => (
    <div className="outil-ligne">
      <label htmlFor={`${id}-${cle}`}>{libelle}</label>
      <input id={`${id}-${cle}`} type="text" size={9} spellCheck={false} value={valeur} onChange={(e) => changer(e.target.value)} />
      <input
        type="color"
        aria-label={`${libelle} : choisir dans la palette`}
        value={lireCouleur(valeur) ? versHexa(lireCouleur(valeur)!) : '#000000'}
        onChange={(e) => changer(e.target.value)}
      />
    </div>
  );

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🎨 Cette couleur est-elle lisible ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Fond">
          {FONDS.map((x) => (
            <button key={x.hexa} type="button" className="outil-puce" aria-pressed={fond === x.hexa} onClick={() => setFond(x.hexa)}>
              {x.nom}
            </button>
          ))}
        </div>
        <div className="outil-ligne" role="group" aria-label="Couleurs d’un tableau de bord courant">
          {PALETTE.map((x) => (
            <button key={x.hexa} type="button" className="outil-puce" aria-pressed={couleur === x.hexa} onClick={() => setCouleur(x.hexa)}>
              {x.nom}
            </button>
          ))}
        </div>
        {champ('c', 'Couleur', couleur, setCouleur)}
        {champ('f', 'Fond', fond, setFond)}
        {r !== null && f && c && (
          // Exemple dessiné : un texte volontairement peu lisible n'est pas un contenu de la page
          <svg className="apercu-contraste" viewBox="0 0 320 60" aria-hidden="true">
            <rect width="320" height="60" fill={versHexa(f)} />
            <circle cx="30" cy="30" r="10" fill={versHexa(c)} />
            <text x="52" y="36" fontSize="16" fill={versHexa(c)}>
              Portail clients : 10 h 05
            </text>
          </svg>
        )}
        <div aria-live="polite">
          {r === null ? (
            <p className="retour faux">Écrivez les couleurs sous la forme #1e1e1e.</p>
          ) : (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Contraste</dt>
                  <dd>{formatContraste(r)}</dd>
                </div>
                <div>
                  <dt>Texte courant (4,5:1)</dt>
                  <dd>{verdict(r, SEUIL_TEXTE)}</dd>
                </div>
                <div>
                  <dt>Grand texte, pastille, courbe (3:1)</dt>
                  <dd>{verdict(r, SEUIL_GRAPHIQUE)}</dd>
                </div>
              </dl>
              {v && (
                <p>
                  Teinte voisine qui convient au texte : <code>{versHexa(v)}</code> ({formatContraste(contraste(v, f!))}){' '}
                  <button type="button" className="outil-bouton secondaire" onClick={() => setCouleur(versHexa(v))}>
                    L’essayer
                  </button>
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
