import { useState } from 'react';
import { delaiCorrection, type Faille } from '@/lib/operations';
import { Outil, Puces } from './commun';

const QUESTIONS: { cle: keyof Faille; legende: string; oui: string; non: string }[] = [
  { cle: 'expose', legende: 'Exposé sur Internet ?', oui: 'Oui', non: 'Non' },
  { cle: 'kev', legende: 'Déjà exploitée (KEV) ?', oui: 'Oui', non: 'Non' },
  { cle: 'automatisable', legende: 'Attaque automatisable ?', oui: 'Oui', non: 'Non' },
  { cle: 'total', legende: 'Contrôle obtenu :', oui: 'Total', non: 'Partiel' },
];

/** Délai de correction selon la directive BOD 26-04 de la CISA. */
export default function PrioriteCorrectif() {
  const [f, setF] = useState<Faille>({ expose: true, kev: false, automatisable: false, total: false });
  const d = delaiCorrection(f);
  return (
    <Outil titre="🚨 Sous combien de jours corriger ?">
      {QUESTIONS.map((q) => (
        <Puces key={q.cle} legende={q.legende} choix={[{ cle: 1, libelle: q.oui }, { cle: 0, libelle: q.non }]} valeur={f[q.cle] ? 1 : 0} choisir={(x) => setF({ ...f, [q.cle]: x === 1 })} />
      ))}
      <div aria-live="polite">
        <p><strong>{d.jours === null ? 'À la prochaine montée de version.' : `${d.jours} jours.`}</strong></p>
        {d.traces && <p className="retour faux">Recherchez aussi des traces d’intrusion : quelqu’un est peut-être déjà entré.</p>}
      </div>
      <p className="outil-note">Règle de la directive américaine BOD 26-04 (CISA, 10 juin 2026). Un modèle à adapter, sans valeur légale en France.</p>
    </Outil>
  );
}
