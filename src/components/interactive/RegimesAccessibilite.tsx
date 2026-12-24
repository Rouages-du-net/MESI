import { useId, useState } from 'react';
import { PROFILS, SERVICES_LISTES, regimes, type ProfilOrganisme, type ServiceListe } from '@/lib/accessibilite';
import { lireNombre } from '@/lib/dispo';

type Chiffre = 'caFrance' | 'effectif' | 'ca' | 'bilan';
const CHIFFRES: { cle: Chiffre; libelle: string; unite: string }[] = [
  { cle: 'caFrance', libelle: 'Chiffre d’affaires en France, moyenne sur 3 ans', unite: 'M€' },
  { cle: 'effectif', libelle: 'Effectif', unite: 'personnes' },
  { cle: 'ca', libelle: 'Chiffre d’affaires annuel total', unite: 'M€' },
  { cle: 'bilan', libelle: 'Total du bilan', unite: 'M€' },
];
const enTexte = (p: ProfilOrganisme) =>
  Object.fromEntries(CHIFFRES.map((c) => [c.cle, String(p[c.cle]).replace('.', ',')])) as Record<Chiffre, string>;

/** Quel régime d'accessibilité s'applique à un organisme, et qui le contrôle ? */
export default function RegimesAccessibilite() {
  const [exemple, setExemple] = useState<number | null>(0);
  const [estPublic, setPublic] = useState(PROFILS[0].profil.public);
  const [service, setService] = useState<ServiceListe>(PROFILS[0].profil.service);
  const [textes, setTextes] = useState(enTexte(PROFILS[0].profil));
  const id = useId();

  const nombres = Object.fromEntries(CHIFFRES.map((c) => [c.cle, lireNombre(textes[c.cle])])) as Record<Chiffre, number>;
  const valide = CHIFFRES.every((c) => nombres[c.cle] >= 0);
  const r = valide ? regimes({ public: estPublic, service, ...nombres }) : null;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🏛️ Quel régime s’applique ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Exemples d’organismes">
          {PROFILS.map((p, i) => (
            <button
              key={p.libelle}
              type="button"
              className="outil-puce"
              aria-pressed={exemple === i}
              onClick={() => {
                setExemple(i);
                setPublic(p.profil.public);
                setService(p.profil.service);
                setTextes(enTexte(p.profil));
              }}
            >
              {p.libelle}
            </button>
          ))}
        </div>
        <label>
          <input
            type="checkbox"
            checked={estPublic}
            onChange={(e) => {
              setPublic(e.target.checked);
              setExemple(null);
            }}
          />{' '}
          Organisme public, ou chargé d’un service public
        </label>
        <div className="outil-ligne">
          <label htmlFor={`${id}-s`}>Service fourni aux consommateurs</label>
          <select
            id={`${id}-s`}
            value={service}
            onChange={(e) => {
              setService(e.target.value as ServiceListe);
              setExemple(null);
            }}
          >
            {SERVICES_LISTES.map((s) => (
              <option key={s.cle} value={s.cle}>
                {s.libelle}
              </option>
            ))}
          </select>
        </div>
        {CHIFFRES.map((c) => (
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
          {r ? (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Article 47 de la loi de 2005</dt>
                  <dd>{r.article47.applicable ? 'Applicable' : 'Non applicable'}</dd>
                  <dd className="outil-motif">
                    Motif : {r.article47.motif}.
                    {r.article47.applicable &&
                      (r.article47.controleTechnique
                        ? ' Contrôle de l’Arcom : jusqu’à 50 000 € (accessibilité) et 25 000 € (déclarations).'
                        : ' Contrôle de l’Arcom sur les seules déclarations : jusqu’à 25 000 €. L’accessibilité reste due.')}
                  </dd>
                </div>
                <div>
                  <dt>Directive (UE) 2019/882</dt>
                  <dd>{r.directive.applicable ? 'Applicable' : 'Non applicable'}</dd>
                  <dd className="outil-motif">
                    Motif : {r.directive.motif}.
                    {r.directive.applicable && ` Contrôle : ${r.directive.controleurs}. Contravention de 5e classe, injonctions.`}
                  </dd>
                </div>
              </dl>
              {exemple !== null && <p>{PROFILS[exemple].commentaire}</p>}
            </>
          ) : (
            <p className="retour faux">Indiquez des nombres positifs.</p>
          )}
        </div>
      </div>
    </section>
  );
}
