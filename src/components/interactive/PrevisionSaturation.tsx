import { useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { saturation } from '@/lib/operations';
import { CHAMPS_INVALIDES, Champs, Outil, Resultats, lireChamps } from './commun';

/** Date de saturation d'un volume, et moment où commander. */
export default function PrevisionSaturation() {
  const [v, setV] = useState({ avant: '310', jours: '30', aujourdhui: '355', capacite: '500', delai: '21' });
  const n = lireChamps(v);
  const ok = n && n.jours > 0 && n.capacite > n.aujourdhui;
  const r = ok ? saturation(n.avant, n.aujourdhui, n.jours, n.capacite, n.delai) : null;
  return (
    <Outil titre="📈 Quand le volume sera-t-il plein ?">
      <Champs legende="Deux mesures suffisent" valeurs={v} changer={setV} champs={[
        { cle: 'avant', libelle: 'Ancienne mesure', unite: 'Go' },
        { cle: 'jours', libelle: 'Prise il y a', unite: 'jours' },
        { cle: 'aujourdhui', libelle: 'Aujourd’hui', unite: 'Go' },
        { cle: 'capacite', libelle: 'Capacité', unite: 'Go' },
        { cle: 'delai', libelle: 'Délai d’achat et d’installation', unite: 'jours' },
      ]} />
      <div aria-live="polite">
        {!ok ? <p className="retour faux">{CHAMPS_INVALIDES} La capacité doit dépasser la taille actuelle.</p>
          : !r ? <p className="retour juste">Le volume ne grossit pas : aucune date à prévoir.</p>
          : (
            <>
              <Resultats lignes={[
                ['Vitesse', `${formatNombre(r.vitesse, 2)} Go par jour`],
                ['Plein dans', `${formatNombre(r.reste, 0)} jours`],
                ['Commander au plus tard', r.commanderDans > 0 ? `dans ${formatNombre(r.commanderDans, 0)} jours` : 'c’est déjà trop tard'],
              ]} />
              <p className="outil-note">Une ligne droite est une hypothèse. Gardez une marge, et refaites le calcul chaque semaine.</p>
            </>
          )}
      </div>
    </Outil>
  );
}
