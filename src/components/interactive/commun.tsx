import { useId, type ReactNode } from 'react';
import { lireNombre } from '@/lib/dispo';

/** Cadre commun aux outils : une section titrée. */
export function Outil({ titre, children }: { titre: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        {titre}
      </p>
      <div className="outil-corps">{children}</div>
    </section>
  );
}

export interface Champ<T extends string> {
  cle: T;
  libelle: string;
  unite?: string;
}

/** Tableau de champs numériques saisis en texte (virgule ou point acceptés). */
export function Champs<T extends string>({ legende, champs, valeurs, changer }: {
  legende: string;
  champs: Champ<T>[];
  valeurs: Record<T, string>;
  changer: (v: Record<T, string>) => void;
}) {
  const id = useId();
  return (
    <table className="outil-table">
      <caption>{legende}</caption>
      <tbody>
        {champs.map((c) => (
          <tr key={c.cle}>
            <th scope="row">
              <label htmlFor={`${id}-${c.cle}`}>{c.libelle}</label>
            </th>
            <td className="avec-unite">
              <input
                id={`${id}-${c.cle}`}
                type="text"
                inputMode="decimal"
                value={valeurs[c.cle]}
                onChange={(e) => changer({ ...valeurs, [c.cle]: e.target.value })}
              />{' '}
              {c.unite}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Valeurs numériques des champs, ou null si l'une manque ou est négative. */
export function lireChamps<T extends string>(v: Record<T, string>): Record<T, number> | null {
  const r = Object.fromEntries(Object.entries(v).map(([k, s]) => [k, lireNombre(s as string)])) as Record<T, number>;
  return Object.values(r).every((n) => Number.isFinite(n as number) && (n as number) >= 0) ? r : null;
}

export function Resultats({ lignes }: { lignes: [string, ReactNode][] }) {
  return (
    <dl className="outil-resultats">
      {lignes.map(([dt, dd]) => (
        <div key={dt}>
          <dt>{dt}</dt>
          <dd>{dd}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Groupe de boutons à choix unique. */
export function Puces<T extends string | number>({ legende, choix, valeur, choisir }: {
  legende: string;
  choix: { cle: T; libelle: string }[];
  valeur: T | undefined;
  choisir: (v: T) => void;
}) {
  return (
    <div className="outil-ligne" role="group" aria-label={legende}>
      <span>{legende}</span>
      {choix.map((c) => (
        <button key={c.cle} type="button" className="outil-puce" aria-pressed={valeur === c.cle} onClick={() => choisir(c.cle)}>
          {c.libelle}
        </button>
      ))}
    </div>
  );
}

export const CHAMPS_INVALIDES = 'Complétez les champs avec des nombres positifs.';
