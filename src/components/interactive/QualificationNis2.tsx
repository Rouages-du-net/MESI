import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { EXEMPLES_NIS2, SECTEURS_NIS2, categorieNis2, plafondNis2, taille } from '@/lib/referentiels';

const CATEGORIES = { essentielle: 'Entité essentielle', importante: 'Entité importante', 'hors-champ': 'Hors du champ, en principe' };
const TAILLES = { grande: 'grande entreprise', moyenne: 'moyenne entreprise', petite: 'petite entreprise' };
type Champ = 'effectif' | 'ca' | 'bilan';
const CHAMPS: { cle: Champ; libelle: string; unite: string }[] = [
  { cle: 'effectif', libelle: 'Effectif', unite: 'personnes' },
  { cle: 'ca', libelle: 'Chiffre d’affaires annuel', unite: 'M€' },
  { cle: 'bilan', libelle: 'Total du bilan', unite: 'M€' },
];
const enTexte = (e: (typeof EXEMPLES_NIS2)[number]): Record<Champ, string> => ({ effectif: String(e.effectif), ca: String(e.ca), bilan: String(e.bilan) });

/** Catégorie NIS 2 selon le secteur et la taille (règle générale), et plafond d'amende. */
export default function QualificationNis2() {
  const [exemple, setExemple] = useState<number | null>(0);
  const [secteur, setSecteur] = useState(EXEMPLES_NIS2[0].secteur);
  const [textes, setTextes] = useState(enTexte(EXEMPLES_NIS2[0]));
  const id = useId();
  const annexe = SECTEURS_NIS2.find((s) => s.cle === secteur)!.annexe;
  const [effectif, ca, bilan] = CHAMPS.map((c) => lireNombre(textes[c.cle]));
  const valide = effectif >= 0 && ca >= 0 && bilan >= 0;
  const t = taille(effectif, ca, bilan);
  const cat = categorieNis2(annexe, t);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🛡️ Essentielle, importante ou hors du champ ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Exemples d’entreprises">
          {EXEMPLES_NIS2.map((e, i) => (
            <button
              key={e.libelle}
              type="button"
              className="outil-puce"
              aria-pressed={exemple === i}
              onClick={() => {
                setExemple(i);
                setSecteur(e.secteur);
                setTextes(enTexte(e));
              }}
            >
              {e.libelle}
            </button>
          ))}
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-s`}>Secteur</label>
          <select
            id={`${id}-s`}
            value={secteur}
            onChange={(e) => {
              setSecteur(e.target.value);
              setExemple(null);
            }}
          >
            {SECTEURS_NIS2.map((s) => (
              <option key={s.cle} value={s.cle}>
                {s.libelle}
              </option>
            ))}
          </select>
        </div>
        {CHAMPS.map((c) => (
          <div className="outil-ligne" key={c.cle}>
            <label htmlFor={`${id}-${c.cle}`}>{c.libelle}</label>
            <span className="avec-unite">
              <input
                id={`${id}-${c.cle}`}
                type="text"
                inputMode="decimal"
                size={7}
                value={textes[c.cle]}
                onChange={(e) => {
                  setTextes({ ...textes, [c.cle]: e.target.value });
                  setExemple(null);
                }}
              />{' '}
              {c.unite}
            </span>
          </div>
        ))}
        <div aria-live="polite">
          {valide ? (
            <dl className="outil-resultats">
              <div>
                <dt>Catégorie</dt>
                <dd>{CATEGORIES[cat]}</dd>
                <dd className="outil-motif">
                  {annexe === 'autre' ? 'Secteur absent des deux annexes' : `Annexe ${annexe === 'annexe1' ? 'I' : 'II'}`}, {TAILLES[t]}.
                </dd>
              </div>
              <div>
                <dt>Amende maximale</dt>
                <dd>{cat === 'hors-champ' ? 'Sans objet' : `${formatNombre(plafondNis2(cat, ca), 1)} M€`}</dd>
                <dd className="outil-motif">
                  {cat === 'essentielle' && '10 M€ ou 2 % du chiffre d’affaires mondial, le plus élevé.'}
                  {cat === 'importante' && '7 M€ ou 1,4 % du chiffre d’affaires mondial, le plus élevé.'}
                  {cat === 'hors-champ' && 'Des clients soumis à NIS 2 peuvent quand même vous imposer des clauses.'}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="retour faux">Indiquez des nombres positifs.</p>
          )}
        </div>
        <p className="outil-note">
          Règle générale. Certaines entités sont visées quelle que soit leur taille (services DNS, services de confiance), et
          l’État, les collectivités et la santé ont des règles propres. Le secteur financier suit d’abord DORA.
        </p>
      </div>
    </section>
  );
}
