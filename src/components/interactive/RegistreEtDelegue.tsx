import { useId, useState } from 'react';
import { delegueObligatoire, registreObligatoire, type Obligation, type Organisme } from '@/lib/rgpd';

type Case = Exclude<keyof Organisme, 'effectif'>;

const CASES: { cle: Case; libelle: string }[] = [
  { cle: 'public', libelle: 'Autorité ou organisme public' },
  { cle: 'nonOccasionnel', libelle: 'Au moins un traitement régulier (paie, clients, journaux…)' },
  { cle: 'risque', libelle: 'Au moins un traitement qui présente un risque pour les personnes' },
  { cle: 'sensibles', libelle: 'Au moins un traitement de données sensibles ou d’infractions' },
  { cle: 'suiviGrandeEchelle', libelle: 'Activité de base : suivi régulier de personnes à grande échelle' },
  { cle: 'sensiblesGrandeEchelle', libelle: 'Activité de base : données sensibles à grande échelle' },
];

const VIDE = { public: false, nonOccasionnel: false, risque: false, sensibles: false, suiviGrandeEchelle: false, sensiblesGrandeEchelle: false };

const EXEMPLES: { libelle: string; o: Organisme }[] = [
  { libelle: 'Jeune pousse de santé, 15 personnes', o: { ...VIDE, effectif: 15, nonOccasionnel: true, risque: true, sensibles: true, sensiblesGrandeEchelle: true } },
  { libelle: 'Industriel, 2 000 salariés', o: { ...VIDE, effectif: 2000, nonOccasionnel: true } },
  { libelle: 'Mairie, 30 agents', o: { ...VIDE, effectif: 30, public: true, nonOccasionnel: true } },
];

function Resultat({ titre, o, non }: { titre: string; o: Obligation; non: string }) {
  return (
    <div>
      <dt>{titre}</dt>
      <dd>{o.obligatoire ? 'Obligatoire' : 'Non obligatoire'}</dd>
      <dd className="outil-motif">{o.obligatoire ? `Motif : ${o.motifs.join(' ; ')}.` : non}</dd>
    </div>
  );
}

/** Registre (art. 30) et délégué (art. 37) : deux obligations aux critères différents. */
export default function RegistreEtDelegue() {
  const [o, setO] = useState<Organisme>(EXEMPLES[0].o);
  const [saisie, setSaisie] = useState(String(EXEMPLES[0].o.effectif));
  const id = useId();
  const valide = /^\d+$/.test(saisie.trim());

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        📋 Registre, délégué : qui est obligé ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Exemples d’organismes">
          {EXEMPLES.map((e) => (
            <button
              key={e.libelle}
              type="button"
              className="outil-puce"
              aria-pressed={o === e.o}
              onClick={() => {
                setO(e.o);
                setSaisie(String(e.o.effectif));
              }}
            >
              {e.libelle}
            </button>
          ))}
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-eff`}>Effectif</label>
          <input
            id={`${id}-eff`}
            type="text"
            inputMode="numeric"
            size={6}
            value={saisie}
            onChange={(e) => {
              setSaisie(e.target.value);
              if (/^\d+$/.test(e.target.value.trim())) setO({ ...o, effectif: Number(e.target.value) });
            }}
          />
          <span>employés</span>
        </div>
        <fieldset className="outil-ligne">
          <legend>Situation</legend>
          {CASES.map((c) => (
            <label key={c.cle}>
              <input type="checkbox" checked={o[c.cle]} onChange={(e) => setO({ ...o, [c.cle]: e.target.checked })} /> {c.libelle}
            </label>
          ))}
        </fieldset>
        <div aria-live="polite">
          {valide ? (
            <dl className="outil-resultats">
              <Resultat titre="Registre des traitements (art. 30)" o={registreObligatoire(o)} non="Moins de 250 employés et aucune des trois exceptions : un cas très rare en pratique." />
              <Resultat titre="Délégué à la protection des données (art. 37)" o={delegueObligatoire(o)} non="Désignation volontaire possible. L’effectif ne compte pas." />
            </dl>
          ) : (
            <p className="retour faux">Indiquez un effectif en nombre entier.</p>
          )}
        </div>
        <p className="outil-note">
          « Grande échelle » n’est pas chiffré par le règlement : on regarde le nombre de personnes, le volume, la durée et
          l’étendue géographique. Sous 250 employés, le registre peut se limiter aux traitements visés par une exception.
        </p>
      </div>
    </section>
  );
}
