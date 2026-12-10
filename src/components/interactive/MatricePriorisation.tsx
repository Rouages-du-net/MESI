import { useId, useState } from 'react';
import { lireNombre } from '@/lib/dispo';
import {
  CAS_SCRIPT,
  LIBELLE_IMPACT,
  LIBELLE_URGENCE,
  MATRICE,
  prioriser,
  type Constat,
  type Contournement,
  type Niveau,
} from '@/lib/priorisation';

interface Saisie {
  critique: boolean;
  part: string;
  inutilisable: boolean;
  donnees: boolean;
  reglementaire: boolean;
  contournement: Contournement;
  aggravation: boolean;
  echeance: string;
}

const versSaisie = (c: Constat): Saisie => ({
  critique: c.serviceCritique,
  part: String(Math.round(c.partUtilisateurs * 100)),
  inutilisable: c.inutilisable,
  donnees: !!c.donneesOuSecurite,
  reglementaire: !!c.reglementaire,
  contournement: c.contournement,
  aggravation: !!c.aggravation,
  echeance: c.echeanceH == null ? '' : String(c.echeanceH).replace('.', ','),
});

const ORDRE: Niveau[] = ['eleve', 'moyen', 'faible'];
const COLONNES: Niveau[] = ['faible', 'moyen', 'eleve'];

/** Des faits observables à la priorité, avec les motifs de chaque décision. */
export default function MatricePriorisation() {
  const [s, setS] = useState<Saisie>(versSaisie(CAS_SCRIPT[0].constat));
  const [cas, setCas] = useState<number | null>(0);
  const id = useId();
  const maj = (p: Partial<Saisie>) => {
    setS({ ...s, ...p });
    setCas(null);
  };

  const part = lireNombre(s.part);
  const echeance = s.echeance.trim() === '' ? null : lireNombre(s.echeance);
  const valide = Number.isFinite(part) && part >= 0 && part <= 100 && (echeance === null || (Number.isFinite(echeance) && echeance >= 0));
  const d = valide
    ? prioriser({
        serviceCritique: s.critique,
        partUtilisateurs: part / 100,
        inutilisable: s.inutilisable,
        donneesOuSecurite: s.donnees,
        reglementaire: s.reglementaire,
        contournement: s.contournement,
        aggravation: s.aggravation,
        echeanceH: echeance,
      })
    : null;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🧭 Matrice interactive : des faits à la priorité
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Cas du chapitre">
          {CAS_SCRIPT.map((c, i) => (
            <button
              key={c.nom}
              type="button"
              className="outil-puce"
              aria-pressed={cas === i}
              onClick={() => {
                setS(versSaisie(c.constat));
                setCas(i);
              }}
            >
              {c.nom}
            </button>
          ))}
        </div>

        <fieldset className="outil-ligne">
          <legend>Ce qui est touché</legend>
          <label>
            <input type="checkbox" checked={s.critique} onChange={(e) => maj({ critique: e.target.checked })} /> Service de la
            liste des services critiques
          </label>
          <label htmlFor={`${id}-part`}>Part des utilisateurs du service touchés</label>
          <input id={`${id}-part`} type="text" inputMode="decimal" size={4} value={s.part} onChange={(e) => maj({ part: e.target.value })} />
          <span>%</span>
        </fieldset>
        <fieldset className="outil-ligne">
          <legend>Pour les personnes touchées, le service est</legend>
          <label>
            <input type="radio" name={`${id}-etat`} checked={s.inutilisable} onChange={() => maj({ inutilisable: true })} /> inutilisable
            (bloquées)
          </label>
          <label>
            <input type="radio" name={`${id}-etat`} checked={!s.inutilisable} onChange={() => maj({ inutilisable: false })} /> dégradé
            (lent, partiel)
          </label>
        </fieldset>
        <fieldset className="outil-ligne">
          <legend>Conséquences graves (une seule suffit)</legend>
          <label>
            <input type="checkbox" checked={s.donnees} onChange={(e) => maj({ donnees: e.target.checked })} /> Données perdues, corrompues
            ou exposées, ou compromission de sécurité
          </label>
          <label>
            <input type="checkbox" checked={s.reglementaire} onChange={(e) => maj({ reglementaire: e.target.checked })} /> Conséquence
            réglementaire ou contractuelle directe
          </label>
        </fieldset>
        <fieldset className="outil-ligne">
          <legend>Contournement</legend>
          {(
            [
              ['aucun', 'aucun'],
              ['couteux', 'coûteux (lent, manuel, partiel)'],
              ['acceptable', 'acceptable'],
            ] as [Contournement, string][]
          ).map(([v, l]) => (
            <label key={v}>
              <input type="radio" name={`${id}-cont`} checked={s.contournement === v} onChange={() => maj({ contournement: v })} /> {l}
            </label>
          ))}
        </fieldset>
        <div className="outil-ligne">
          <label>
            <input type="checkbox" checked={s.aggravation} onChange={(e) => maj({ aggravation: e.target.checked })} /> L’impact s’étend
          </label>
          <label htmlFor={`${id}-ech`}>Échéance métier dans</label>
          <input
            id={`${id}-ech`}
            type="text"
            inputMode="decimal"
            size={4}
            value={s.echeance}
            placeholder="aucune"
            onChange={(e) => maj({ echeance: e.target.value })}
          />
          <span>h</span>
        </div>

        <div aria-live="polite">
          {d ? (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Impact</dt>
                  <dd>{LIBELLE_IMPACT[d.impact.niveau]}</dd>
                </div>
                <div>
                  <dt>Urgence</dt>
                  <dd>{LIBELLE_URGENCE[d.urgence.niveau]}</dd>
                </div>
                <div className={d.priorite === 'P1' || d.priorite === 'P2' ? 'depasse' : 'tenu'}>
                  <dt>Priorité proposée</dt>
                  <dd>
                    {d.priorite}
                    {d.priorite !== d.grille && ` (grille : ${d.grille})`}
                  </dd>
                </div>
              </dl>
              <ul>
                {d.motifs.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </>
          ) : (
            <p className="retour faux">La part des utilisateurs doit être comprise entre 0 et 100 %, l’échéance positive ou vide.</p>
          )}
        </div>

        <table className="outil-table">
          <caption>La matrice du chapitre (case retenue entre crochets)</caption>
          <thead>
            <tr>
              <th scope="col">Impact \ Urgence</th>
              {COLONNES.map((u) => (
                <th scope="col" key={u}>
                  {LIBELLE_URGENCE[u]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ORDRE.map((i) => (
              <tr key={i}>
                <th scope="row">{LIBELLE_IMPACT[i]}</th>
                {COLONNES.map((u) => {
                  const ici = d !== null && d.impact.niveau === i && d.urgence.niveau === u;
                  return (
                    <td key={u} style={ici ? { fontWeight: 700, outline: '2px solid var(--outil-accent)', outlineOffset: '-2px' } : undefined}>
                      {ici ? `[ ${MATRICE[i][u]} ]` : MATRICE[i][u]}
                      {ici && <span className="sr-only"> (case retenue)</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="outil-note">
          Les critères sont ceux du chapitre : un seul critère suffit pour un niveau, du plus grave
          au moins grave. L’outil <strong>propose</strong> une priorité ; la personne qui qualifie
          peut la modifier en notant pourquoi. Le plancher « données ou sécurité : jamais sous P2 »
          est une règle locale, comme le serait « perte de redondance : au moins P3 ».
        </p>
      </div>
    </section>
  );
}
