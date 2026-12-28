import { useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { chargeRecurrente } from '@/lib/introduction';
import { Outil, Puces } from './commun';

/** Chaque projet livré ajoute du travail récurrent. */
export default function ChargeRecurrente() {
  const [parProjet, setParProjet] = useState(60);
  const lignes = chargeRecurrente({ capacite: 1200, depart: 600, parProjet, effortProjet: 200, trimestres: 8 });
  const total = lignes.reduce((s, l) => s + l.projets, 0);
  return (
    <Outil titre="📈 Quand les projets mangent le temps">
      <p className="outil-note">Une équipe dispose de 1 200 heures par trimestre. Au départ, 600 heures vont au récurrent. Un projet demande 200 heures.</p>
      <Puces
        legende="Récurrent ajouté par projet livré"
        choix={[0, 20, 60, 100].map((n) => ({ cle: n, libelle: `${n} h par trimestre` }))}
        valeur={parProjet}
        choisir={setParProjet}
      />
      <div aria-live="polite">
        <table className="outil-table">
          <caption>{total} projets livrés en deux ans</caption>
          <thead>
            <tr>
              <th scope="col">Trimestre</th>
              <th scope="col">Récurrent</th>
              <th scope="col">Reste pour les projets</th>
              <th scope="col">Projets livrés</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.trimestre}>
                <th scope="row">{l.trimestre}</th>
                <td>{formatNombre(l.recurrent, 0)} h</td>
                <td>{formatNombre(l.disponible, 0)} h</td>
                <td>{l.projets}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Outil>
  );
}
