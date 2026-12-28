import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { GRILLE, penalite } from '@/lib/organisation';
import { Outil, Resultats } from './commun';

/** Pénalité contractuelle selon les heures d'arrêt du mois. */
export default function CalculateurPenalite() {
  const [heures, setHeures] = useState('5');
  const [perte, setPerte] = useState('4900');
  const id = useId();
  const h = lireNombre(heures);
  const p = lireNombre(perte);
  const ok = h >= 0 && h <= 744 && p >= 0;
  const pct = (100 * (744 - h)) / 744;
  const r = penalite(pct, 4000);
  return (
    <Outil titre="🧾 La pénalité couvre-t-elle la perte ?">
      <p className="outil-note">Contrat à 4 000 € par mois, grille de la page, mois de 31 jours.</p>
      <div className="outil-ligne">
        <label htmlFor={`${id}-h`}>Heures d’arrêt</label>
        <input id={`${id}-h`} type="text" inputMode="decimal" value={heures} onChange={(e) => setHeures(e.target.value)} />
        <label htmlFor={`${id}-p`}>Ce que vous perdez par heure (€)</label>
        <input id={`${id}-p`} type="text" inputMode="decimal" value={perte} onChange={(e) => setPerte(e.target.value)} />
      </div>
      <div aria-live="polite">
        {ok ? (
          <Resultats lignes={[
            ['Disponibilité du mois', `${formatNombre(pct, 2)} %`],
            ['Tranche', `${r.libelle} : ${r.taux} %`],
            ['Pénalité reçue', `${formatNombre(r.montant, 0)} €`],
            ['Votre perte', `${formatNombre(p * h, 0)} €`],
          ]} />
        ) : (
          <p className="retour faux">Indiquez entre 0 et 744 heures, et une perte positive.</p>
        )}
      </div>
      <p className="outil-note">Plafond : {GRILLE[GRILLE.length - 1].taux} % du montant mensuel, quelle que soit la durée.</p>
    </Outil>
  );
}
