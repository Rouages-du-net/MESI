import { useId, useState } from 'react';
import { formatDate, lireDate } from '@/lib/rgpd';
import { moisEcoule, moisPiege } from '@/lib/tracabilite';

const EXEMPLES = ['2026-12-01', '2027-01-01', '2027-03-31'];
const libelle = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Quel mois le script collecte-t-il, selon la formule employée ? */
export default function PeriodeCollecte() {
  const [saisie, setSaisie] = useState('2027-03-31');
  const id = useId();
  const t = lireDate(saisie);
  const valide = !Number.isNaN(t);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        📅 Quel mois sera collecté ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Exemples de dates">
          {EXEMPLES.map((e) => (
            <button key={e} type="button" className="outil-puce" aria-pressed={saisie === e} onClick={() => setSaisie(e)}>
              {formatDate(lireDate(e))}
            </button>
          ))}
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-d`}>Script lancé le</label>
          <input id={`${id}-d`} type="date" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
        </div>
        <div aria-live="polite">
          {valide ? (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Premier du mois, puis un mois en arrière</dt>
                  <dd>{libelle(moisEcoule(t))}</dd>
                </div>
                <div>
                  <dt>
                    <code>date -d 'last month'</code>
                  </dt>
                  <dd>{libelle(moisPiege(t))}</dd>
                </div>
              </dl>
              <p className={`retour ${moisEcoule(t) === moisPiege(t) ? 'juste' : 'faux'}`}>
                {moisEcoule(t) === moisPiege(t)
                  ? 'Les deux formules donnent le même mois. Le piège reste invisible.'
                  : 'Le même jour n’existe pas dans le mois précédent : la seconde formule déborde sur le mois en cours.'}
              </p>
            </>
          ) : (
            <p className="retour faux">Indiquez une date.</p>
          )}
        </div>
      </div>
    </section>
  );
}
