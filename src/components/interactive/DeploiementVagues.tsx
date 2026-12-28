import { useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { VAGUES, deploiementVagues } from '@/lib/operations';
import { Outil, Puces, Resultats } from './commun';

const heures = (l: number[]) => l.map((h) => ({ cle: h, libelle: h === 0 ? 'Aucun' : h % 24 ? `${h} h` : `${h / 24} jour${h > 24 ? 's' : ''}` }));

/** Effet de l'écart entre vagues sur une mise à jour défectueuse, et sur la durée d'exposition. */
export default function DeploiementVagues() {
  const [ecart, setEcart] = useState(0);
  const [detection, setDetection] = useState(4);
  const r = deploiementVagues(VAGUES, ecart, detection);
  return (
    <Outil titre="🌊 Une mise à jour défectueuse arrive">
      <p className="outil-note">500 postes en quatre vagues : {VAGUES.join(', ')}. La mise à jour empêche les postes de démarrer. On arrête tout dès que le défaut est repéré.</p>
      <Puces legende="Écart entre vagues :" choix={heures([0, 2, 24, 72])} valeur={ecart} choisir={setEcart} />
      <Puces legende="Défaut repéré après :" choix={heures([1, 4, 30])} valeur={detection} choisir={setDetection} />
      <div aria-live="polite">
        <Resultats lignes={[
          ['Postes en panne', `${r.touchees} sur 500`],
          ['Si tout va bien, dernier poste corrigé', r.fin === 0 ? 'tout de suite' : r.fin < 24 ? `après ${r.fin} heures` : `après ${formatNombre(r.fin / 24, 0)} jours`],
        ]} />
      </div>
    </Outil>
  );
}
