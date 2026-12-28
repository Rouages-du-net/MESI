import { useId, useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { DUREES_MOIS, mediane, moyenne } from '@/lib/organisation';
import { Outil, Resultats } from './commun';

/** Moyenne, médiane et pire cas : l'effet du plus long incident. */
export default function MoyenneMediane() {
  const [pire, setPire] = useState(480);
  const id = useId();
  const xs = [...DUREES_MOIS.slice(0, -1), pire];
  return (
    <Outil titre="📊 L’incident qui déforme la moyenne">
      <p className="outil-note">Sept incidents ont duré {DUREES_MOIS.slice(0, -1).join(', ')} minutes. Faites varier le huitième.</p>
      <div className="outil-ligne">
        <label htmlFor={`${id}-p`}>Durée du huitième incident</label>
        <input id={`${id}-p`} type="range" min={10} max={960} step={10} value={pire} aria-valuetext={`${pire} minutes`} onChange={(e) => setPire(Number(e.target.value))} />
        <strong>{pire} min</strong>
      </div>
      <div aria-live="polite">
        <Resultats lignes={[
          ['Moyenne', `${formatNombre(moyenne(xs), 0)} min`],
          ['Médiane', `${formatNombre(mediane(xs), 0)} min`],
          ['Pire cas', `${Math.max(...xs)} min`],
        ]} />
      </div>
    </Outil>
  );
}
