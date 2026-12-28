import { useState } from 'react';
import { AUTORITE, CRANS, risque, type Cran } from '@/lib/operations';
import { Outil, Puces } from './commun';

const CHOIX = CRANS.map((libelle, i) => ({ cle: i as Cran, libelle }));

/** Niveau de risque d'un changement, et qui l'autorise. */
export default function GrilleRisque() {
  const [g, setG] = useState<Cran>(2);
  const [p, setP] = useState<Cran>(0);
  const [retour, setRetour] = useState(true);
  const r = risque(g, p);
  return (
    <Outil titre="⚖️ Quel risque, et qui autorise ?">
      <Puces legende="Gravité en cas d’échec :" choix={CHOIX} valeur={g} choisir={setG} />
      <Puces legende="Probabilité d’échec :" choix={CHOIX} valeur={p} choisir={setP} />
      <Puces legende="Retour arrière testé :" choix={[{ cle: 1, libelle: 'Oui' }, { cle: 0, libelle: 'Non' }]} valeur={retour ? 1 : 0} choisir={(x) => setRetour(x === 1)} />
      <div aria-live="polite">
        <p><strong>Risque {r.toLowerCase()}.</strong> Autorisation : {AUTORITE[r]}.</p>
        {!retour && <p className="retour faux">Pas prêt. Préparez et testez le retour arrière. S’il est impossible, dites-le dans la demande et prévoyez une sauvegarde vérifiée juste avant.</p>}
      </div>
    </Outil>
  );
}
