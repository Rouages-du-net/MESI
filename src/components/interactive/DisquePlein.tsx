import { useState } from 'react';
import { AUTRES_GO, DISQUE_GO, DISQUE_PLEIN, agirDisque, libre, resolu, type ActionDisque } from '@/lib/operations';
import { Outil, Resultats } from './commun';

const ACTIONS: { cle: ActionDisque; libelle: string }[] = [
  { cle: 'rm', libelle: 'rm app.log' },
  { cle: 'lsof', libelle: 'lsof +L1' },
  { cle: 'vider', libelle: 'Vider le fichier (truncate)' },
  { cle: 'redemarrer', libelle: 'Redémarrer l’application' },
  { cle: 'info', libelle: 'Repasser le journal en « info »' },
];

/** Partition pleine : essayer les gestes et voir ce qu'ils libèrent. */
export default function DisquePlein() {
  const [e, setE] = useState(DISQUE_PLEIN);
  return (
    <Outil titre="💽 /var est plein : que faites-vous ?">
      <p className="outil-note">Partition de {DISQUE_GO} Go. Un journal de 40 Go grossit de 2 Go par heure depuis la mise à jour d’hier.</p>
      <div className="outil-ligne" role="group" aria-label="Actions">
        {ACTIONS.map((a) => (
          <button key={a.cle} type="button" className="outil-puce" onClick={() => setE(agirDisque(e, a.cle))}>{a.libelle}</button>
        ))}
      </div>
      <div aria-live="polite">
        <p>{e.sortie}</p>
        <Resultats lignes={[
          ['Occupé, selon df', `${DISQUE_GO - libre(e)} Go`],
          ['Total des fichiers, selon du', `${AUTRES_GO + (e.visible ? e.journal : 0)} Go`],
          ['Le journal grossit', e.debug ? 'oui' : 'non'],
        ]} />
        {resolu(e) ? <p className="retour juste">Service rétabli, et la cause immédiate est arrêtée. Reste à réparer : la configuration livrée, la rotation, l’alerte.</p>
          : libre(e) > 0 && <p className="retour faux">L’espace est revenu, mais le journal grossit toujours : la panne reviendra dans 20 heures.</p>}
      </div>
      <button type="button" className="outil-bouton secondaire" onClick={() => setE(DISQUE_PLEIN)}>↺ Recommencer</button>
    </Outil>
  );
}
