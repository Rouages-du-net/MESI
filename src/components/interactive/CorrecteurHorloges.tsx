import { useId, useState } from 'react';
import { JOURNAUX_DECALES, chronologie, heure } from '@/lib/tracabilite';

const decalage = (s: number) => (s === 0 ? 'à l’heure' : `${s > 0 ? 'avance' : 'retard'} de ${Math.abs(s)} s`);

/** Même incident, avant et après correction du décalage des horloges. */
export default function CorrecteurHorloges() {
  const [corriger, setCorriger] = useState(false);
  const id = useId();

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        ⏱️ Qui a causé la panne ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <button type="button" className="outil-puce" aria-pressed={!corriger} onClick={() => setCorriger(false)}>
            Heures des journaux
          </button>
          <button type="button" className="outil-puce" aria-pressed={corriger} onClick={() => setCorriger(true)}>
            Heures corrigées
          </button>
        </div>
        <div aria-live="polite">
          <table className="outil-table">
            <caption>Événements dans l’ordre apparent</caption>
            <thead>
              <tr>
                <th scope="col">Heure</th>
                <th scope="col">Machine</th>
                <th scope="col">Événement</th>
              </tr>
            </thead>
            <tbody>
              {chronologie(JOURNAUX_DECALES, corriger).map((e) => (
                <tr key={e.machine}>
                  <td>{heure(e.t)}</td>
                  <td>
                    {e.machine}
                    {corriger && ` (${decalage(e.avance)})`}
                  </td>
                  <td>{e.texte}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            {corriger
              ? 'La table est supprimée, l’application tombe en erreur, puis quelqu’un redémarre le service web pour tenter de réparer.'
              : 'Le redémarrage du service web semble avoir tout déclenché. La suppression de la table arrive en dernier.'}
          </p>
        </div>
      </div>
    </section>
  );
}
