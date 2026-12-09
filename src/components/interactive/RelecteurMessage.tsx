import { useId, useState } from 'react';
import { MAUVAIS, MODELE_DEBUT, PIEGE, REGLES, nombreDefauts, relire, typeProbable, type Constat, type TypeMessage } from '@/lib/communication';

const TYPES: { cle: TypeMessage | 'auto'; libelle: string }[] = [
  { cle: 'auto', libelle: 'Deviner' },
  { cle: 'debut', libelle: 'Début' },
  { cle: 'mise-a-jour', libelle: 'Mise à jour' },
  { cle: 'fin', libelle: 'Rétablissement' },
  { cle: 'compte-rendu', libelle: 'Compte rendu' },
];

const NOMS: Record<TypeMessage, string> = {
  debut: 'début d’incident',
  'mise-a-jour': 'mise à jour',
  fin: 'rétablissement',
  'compte-rendu': 'compte rendu',
};

const EXEMPLES = [
  { libelle: 'Message de l’exercice', texte: MAUVAIS },
  { libelle: 'Une mise à jour piégée', texte: PIEGE },
  { libelle: 'Modèle 1 (début)', texte: MODELE_DEBUT },
];

/** Liste de constats de relecture, partagée avec le générateur de message. */
export function ListeConstats({ constats }: { constats: Constat[] }) {
  if (constats.length === 0) return <p className="retour juste">Aucune formulation à éviter repérée par les règles.</p>;
  return (
    <ul className="constats">
      {constats.map((c) => (
        <li key={c.regle} className={c.gravite === 'defaut' ? 'constat-defaut' : 'constat-conseil'}>
          <strong>
            {c.gravite === 'defaut' ? '✗ Défaut' : '⚠ À vérifier'} : {c.titre}
          </strong>
          {c.extrait && (
            <>
              {' '}
              (<q>{c.extrait}</q>)
            </>
          )}
          <br />
          {c.explication}
        </li>
      ))}
    </ul>
  );
}

/** Relecture d'un message d'incident : chaque formulation à éviter est signalée et expliquée. */
export default function RelecteurMessage({ initial = 'exercice' }: { initial?: 'exercice' | 'vide' }) {
  const [texte, setTexte] = useState(initial === 'exercice' ? MAUVAIS : '');
  const [type, setType] = useState<TypeMessage | 'auto'>('auto');
  const [fuseaux, setFuseaux] = useState(false);
  const id = useId();

  const typeRetenu = type === 'auto' ? typeProbable(texte) : type;
  const constats = texte.trim() ? relire(texte, { type: typeRetenu, plusieursFuseaux: fuseaux }) : [];
  const nd = nombreDefauts(constats);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔎 Relecteur : les formulations à éviter
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Exemples de messages">
          {EXEMPLES.map((x) => (
            <button key={x.libelle} type="button" className="outil-puce" aria-pressed={texte === x.texte} onClick={() => setTexte(x.texte)}>
              {x.libelle}
            </button>
          ))}
          <button type="button" className="outil-puce" onClick={() => setTexte('')}>
            Effacer
          </button>
        </div>
        <label htmlFor={`${id}-t`}>Message à relire (objet compris)</label>
        <textarea id={`${id}-t`} rows={10} value={texte} onChange={(e) => setTexte(e.target.value)} />
        <div className="outil-ligne" role="group" aria-label="Type de message">
          <span>Type :</span>
          {TYPES.map((t) => (
            <button key={t.cle} type="button" className="outil-puce" aria-pressed={type === t.cle} onClick={() => setType(t.cle)}>
              {t.libelle}
            </button>
          ))}
        </div>
        <label>
          <input type="checkbox" checked={fuseaux} onChange={(e) => setFuseaux(e.target.checked)} /> Public réparti sur plusieurs fuseaux horaires
        </label>
        <div aria-live="polite">
          {texte.trim() === '' ? (
            <p className="outil-note">Collez ou écrivez un message.</p>
          ) : (
            <>
              <p className={nd > 0 ? 'retour faux' : 'retour juste'}>
                Relu comme un message de {NOMS[typeRetenu]}
                {type === 'auto' ? ' (deviné)' : ''} : {nd} défaut{nd > 1 ? 's' : ''}, {constats.length - nd} point{constats.length - nd > 1 ? 's' : ''} à vérifier.
              </p>
              <ListeConstats constats={constats} />
            </>
          )}
        </div>
        <details>
          <summary>Les règles appliquées</summary>
          <table className="outil-table">
            <caption>Une règle cherche une formulation ; elle ne comprend pas le texte</caption>
            <thead>
              <tr>
                <th scope="col">Règle</th>
                <th scope="col">Ce qu’elle cherche</th>
                <th scope="col">Messages concernés</th>
              </tr>
            </thead>
            <tbody>
              {REGLES.map((r) => (
                <tr key={r.id}>
                  <th scope="row">{r.titre}</th>
                  <td>{r.cherche}</td>
                  <td>{r.types.length === 4 ? 'tous' : r.types.map((t) => NOMS[t]).join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <p className="outil-note">
          Les règles repèrent des formulations, sans comprendre le sens : un message sans constat peut rester mauvais
          (un effet mal décrit, un périmètre faux), et un constat peut être injustifié. La relecture par une personne
          reste nécessaire.
        </p>
      </div>
    </section>
  );
}
