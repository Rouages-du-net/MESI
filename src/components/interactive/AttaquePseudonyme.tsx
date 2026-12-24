import { useId, useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { attaquer, dictionnaire, empreinteACle, empreinteSansCle, normaliser } from '@/lib/rgpd';

const CLE = 'une-cle-de-demonstration-de-32-car';

type Methode = 'sans-cle' | 'a-cle' | 'cle-volee';

const METHODES: { cle: Methode; libelle: string }[] = [
  { cle: 'sans-cle', libelle: 'SHA-256 sans clé' },
  { cle: 'a-cle', libelle: 'HMAC, clé au coffre' },
  { cle: 'cle-volee', libelle: 'HMAC, clé volée avec les journaux' },
];

interface Resultat {
  methode: Methode;
  empreinte: string;
  trouve: string | null;
  essais: number;
}

/** Attaque par dictionnaire contre l'empreinte d'une adresse électronique, calculée dans le navigateur. */
export default function AttaquePseudonyme() {
  const [adresse, setAdresse] = useState('jean.martin@exemple.fr');
  const [methode, setMethode] = useState<Methode>('sans-cle');
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [enCours, setEnCours] = useState(false);
  const id = useId();
  const domaine = normaliser(adresse).split('@')[1] ?? '';
  const valide = /^[^@\s]+@[^@\s]+$/.test(normaliser(adresse));

  const lancer = async () => {
    setEnCours(true);
    const avecCle = (v: string) => empreinteACle(v, CLE);
    const empreinte = await (methode === 'sans-cle' ? empreinteSansCle : avecCle)(adresse);
    const r = await attaquer(empreinte, dictionnaire(domaine), methode === 'cle-volee' ? avecCle : empreinteSansCle);
    setResultat({ methode, empreinte, ...r });
    setEnCours(false);
  };

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔓 Attaquez une empreinte
      </p>
      <div className="outil-corps">
        <p className="outil-note">
          L’attaquant a volé un journal qui ne contient que l’empreinte. Il essaie 1 200 adresses plausibles (20 prénoms, 20
          noms, 3 formats). Tout se passe dans votre navigateur.
        </p>
        <div className="outil-ligne">
          <label htmlFor={`${id}-a`}>Adresse à protéger</label>
          <input
            id={`${id}-a`}
            type="text"
            autoComplete="off"
            spellCheck={false}
            size={28}
            value={adresse}
            onChange={(e) => {
              setAdresse(e.target.value);
              setResultat(null);
            }}
          />
        </div>
        <div className="outil-ligne" role="group" aria-label="Méthode">
          {METHODES.map((m) => (
            <button
              key={m.cle}
              type="button"
              className="outil-puce"
              aria-pressed={methode === m.cle}
              onClick={() => {
                setMethode(m.cle);
                setResultat(null);
              }}
            >
              {m.libelle}
            </button>
          ))}
        </div>
        <button type="button" className="outil-bouton" disabled={!valide || enCours} onClick={lancer}>
          Lancer l’attaque
        </button>
        <div aria-live="polite">
          {!valide && <p className="retour faux">Saisissez une adresse de la forme nom@domaine.</p>}
          {resultat && (
            <>
              <p>
                Empreinte dans le journal : <code>{resultat.empreinte}</code>
              </p>
              {resultat.trouve ? (
                <p className="retour faux">
                  Adresse retrouvée en {formatNombre(resultat.essais, 0)} essais : <strong>{resultat.trouve}</strong>.
                </p>
              ) : (
                <p className="retour juste">
                  Rien trouvé après {formatNombre(resultat.essais, 0)} essais.{' '}
                  {resultat.methode === 'sans-cle'
                    ? 'Cette adresse n’est pas dans ce petit dictionnaire ; un attaquant en aurait un bien plus grand.'
                    : 'Sans la clé, l’attaquant ne peut pas recalculer les empreintes, même avec un dictionnaire immense.'}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
