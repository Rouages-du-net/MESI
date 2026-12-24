import { useId, useState } from 'react';
import { exceptionsType2 } from '@/lib/referentiels';

const TRIMESTRES = ['1er trimestre', '2e trimestre', '3e trimestre', '4e trimestre'];

/** SOC 2 : ce que voit l'auditeur, à une date (type I) ou sur une période (type II). */
export default function PeriodeSoc2() {
  const [revues, setRevues] = useState([true, false, true, true]);
  const id = useId();
  const exceptions = exceptionsType2(revues);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔎 Type I ou type II : que verra l’auditeur ?
      </p>
      <div className="outil-corps">
        <p className="outil-note">
          Votre procédure prévoit une revue des comptes chaque trimestre. Le type I est évalué au 31 décembre, le type II sur l’année entière.
        </p>
        <fieldset className="outil-ligne">
          <legend>Revues faites, avec un compte rendu daté</legend>
          {TRIMESTRES.map((t, i) => (
            <label key={t}>
              <input type="checkbox" checked={revues[i]} onChange={(e) => setRevues(revues.map((r, j) => (j === i ? e.target.checked : r)))} />{' '}
              {t}
            </label>
          ))}
        </fieldset>
        <div aria-live="polite">
          <dl className="outil-resultats">
            <div>
              <dt>Type I</dt>
              <dd>{revues[3] ? 'Contrôle en place' : 'Contrôle non démontré'}</dd>
              <dd className="outil-motif">On regarde la conception et la situation à une date.</dd>
            </div>
            <div>
              <dt>Type II</dt>
              <dd>{exceptions.length === 0 ? 'Aucune exception' : `${exceptions.length} exception${exceptions.length > 1 ? 's' : ''}`}</dd>
              <dd className="outil-motif">
                {exceptions.length === 0
                  ? 'Le contrôle a fonctionné toute l’année.'
                  : `Revue manquante : ${exceptions.map((e) => TRIMESTRES[e - 1]).join(', ')}. Le client le lira dans le rapport.`}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
