import { useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { effectifPresence } from '@/lib/organisation';
import { CHAMPS_INVALIDES, Champs, Outil, Resultats, lireChamps, type Champ } from './commun';

type Cle = 'heuresParJour' | 'joursParSemaine' | 'postes' | 'heuresAn' | 'absencesPct';
const CHAMPS: Champ<Cle>[] = [
  { cle: 'heuresParJour', libelle: 'Heures couvertes par jour', unite: 'h' },
  { cle: 'joursParSemaine', libelle: 'Jours couverts par semaine', unite: 'j' },
  { cle: 'postes', libelle: 'Personnes présentes en même temps' },
  { cle: 'heuresAn', libelle: 'Heures travaillées par personne et par an', unite: 'h' },
  { cle: 'absencesPct', libelle: 'Formation, maladie', unite: '%' },
];

/** Combien de personnes pour une présence continue ? */
export default function EffectifPresence() {
  const [v, setV] = useState<Record<Cle, string>>({ heuresParJour: '24', joursParSemaine: '7', postes: '1', heuresAn: '1607', absencesPct: '10' });
  const n = lireChamps(v);
  const ok = n && n.heuresParJour <= 24 && n.joursParSemaine <= 7 && n.heuresAn > 0 && n.absencesPct < 100;
  const e = ok ? effectifPresence(n) : null;
  return (
    <Outil titre="👥 Combien de personnes pour être toujours présent ?">
      <Champs legende="Hypothèses" champs={CHAMPS} valeurs={v} changer={setV} />
      <div aria-live="polite">
        {e ? (
          <Resultats lignes={[['Heures à couvrir par an', `${formatNombre(e.aCouvrir, 0)} h`], ['Calcul exact', formatNombre(e.exact, 1)], ['Personnes nécessaires', String(e.personnes)]]} />
        ) : (
          <p className="retour faux">{CHAMPS_INVALIDES} Au plus 24 h par jour et 7 jours par semaine.</p>
        )}
      </div>
    </Outil>
  );
}
