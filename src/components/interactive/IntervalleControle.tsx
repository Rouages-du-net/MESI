import { useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { intervalleControle } from '@/lib/operations';
import { CHAMPS_INVALIDES, Champs, Outil, Resultats, lireChamps } from './commun';

/** Une panne qui s'annonce : contrôle-t-on assez souvent pour avoir le temps d'agir ? */
export default function IntervalleControle() {
  const [v, setV] = useState({ seuil: '85', vitesse: '1', controle: '30', action: '5' });
  const n = lireChamps(v);
  const r = n && n.seuil < 100 && n.vitesse > 0 && n.controle > 0 ? intervalleControle(n.seuil, n.vitesse, n.controle, n.action) : null;
  return (
    <Outil titre="⏱️ Contrôlez-vous assez souvent ?">
      <Champs legende="Un volume qui se remplit" valeurs={v} changer={setV} champs={[
        { cle: 'seuil', libelle: 'Seuil d’alerte', unite: '%' },
        { cle: 'vitesse', libelle: 'Remplissage', unite: 'points par jour' },
        { cle: 'controle', libelle: 'Un contrôle tous les', unite: 'jours' },
        { cle: 'action', libelle: 'Temps nécessaire pour agir', unite: 'jours' },
      ]} />
      <div aria-live="polite">
        {r ? (
          <>
            <Resultats lignes={[
              ['Du seuil à la panne', `${formatNombre(r.pf, 1)} jours`],
              ['Reste au pire, à la découverte', r.reste > 0 ? `${formatNombre(r.reste, 1)} jours` : 'rien : la panne arrive avant le contrôle'],
            ]} />
            <p className={`retour ${r.suffisant ? 'juste' : 'faux'}`}>
              {r.suffisant ? 'Même dans le pire cas, vous avez le temps d’agir.' : 'Trop tard dans le pire cas. Contrôlez plus souvent, ou abaissez le seuil.'}
            </p>
          </>
        ) : <p className="retour faux">{CHAMPS_INVALIDES} Le seuil doit être inférieur à 100 %.</p>}
      </div>
    </Outil>
  );
}
