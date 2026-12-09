import { useId, useState } from 'react';
import { formatDuree, formatNombre, formatPct, lireNombre } from '@/lib/dispo';
import { calculerBilan } from '@/lib/cas-pme';

interface Valeurs {
  incidentsAvant: string;
  minutesAvant: string;
  incidentsApres: string;
  minutesApres: string;
  requetes: string;
  echecs: string;
  objectif: string;
}

const LIVRE: Valeurs = {
  incidentsAvant: '5',
  minutesAvant: '580',
  incidentsApres: '4',
  minutesApres: '126',
  requetes: '45000',
  echecs: '58',
  objectif: '99,5',
};

const LIGNES: { cle: keyof Valeurs; libelle: string; unite: string }[] = [
  { cle: 'incidentsAvant', libelle: 'Incidents P1-P2 avant (sept. 2025 – janv. 2026)', unite: '' },
  { cle: 'minutesAvant', libelle: 'Interruption cumulée avant', unite: 'min' },
  { cle: 'incidentsApres', libelle: 'Incidents P1-P2 après (juin – nov. 2026)', unite: '' },
  { cle: 'minutesApres', libelle: 'Interruption cumulée après', unite: 'min' },
  { cle: 'requetes', libelle: 'Requêtes de validation sur 28 jours', unite: '' },
  { cle: 'echecs', libelle: 'Dont échecs (5xx ou plus de 2 s)', unite: '' },
  { cle: 'objectif', libelle: 'Objectif (SLO)', unite: '%' },
];

/** Recalcule les indicateurs du bilan à partir des données brutes, avec les formules du chapitre 24. */
export default function BilanAvantApres() {
  const [v, setV] = useState<Valeurs>(LIVRE);
  const id = useId();
  const n = (k: keyof Valeurs) => lireNombre(v[k]);
  const objectif = n('objectif') / 100;
  const valide =
    Object.values(v).every((x) => Number.isFinite(lireNombre(x)) && lireNombre(x) >= 0) &&
    n('incidentsAvant') > 0 &&
    n('incidentsApres') > 0 &&
    n('requetes') > 0 &&
    n('echecs') <= n('requetes') &&
    objectif > 0 &&
    objectif < 1;
  const b = valide
    ? calculerBilan({
        incidentsAvant: n('incidentsAvant'),
        minutesAvant: n('minutesAvant'),
        incidentsApres: n('incidentsApres'),
        minutesApres: n('minutesApres'),
        requetes: n('requetes'),
        echecs: n('echecs'),
        objectif,
      })
    : null;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🧮 Vérificateur : les résultats annoncés tiennent-ils ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <button type="button" className="outil-puce" aria-pressed={v === LIVRE} onClick={() => setV(LIVRE)}>
            Données du bilan de Maison Lainière
          </button>
        </div>
        <table className="outil-table">
          <caption>Données brutes (tickets d’incident, journaux du répartiteur)</caption>
          <tbody>
            {LIGNES.map((l) => (
              <tr key={l.cle}>
                <th scope="row">
                  <label htmlFor={`${id}-${l.cle}`}>{l.libelle}</label>
                </th>
                <td className="avec-unite">
                  <input
                    id={`${id}-${l.cle}`}
                    type="text"
                    inputMode="decimal"
                    value={v[l.cle]}
                    onChange={(e) => setV({ ...v, [l.cle]: e.target.value })}
                  />{' '}
                  {l.unite}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div aria-live="polite">
          {!b ? (
            <p className="retour faux">
              Nombres positifs ; au moins un incident de chaque côté et une requête ; pas plus
              d’échecs que de requêtes ; objectif strictement entre 0 et 100 %.
            </p>
          ) : (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>MTTR avant</dt>
                  <dd>{formatDuree(b.mttrAvantMin)}</dd>
                </div>
                <div className={b.mttrApresMin < b.mttrAvantMin ? 'tenu' : 'depasse'}>
                  <dt>MTTR après</dt>
                  <dd>{formatDuree(b.mttrApresMin)}</dd>
                </div>
                <div className={b.sli >= objectif ? 'tenu' : 'depasse'}>
                  <dt>SLI mesuré</dt>
                  <dd>{formatPct(b.sli, 2)}</dd>
                </div>
                <div>
                  <dt>Budget d’erreur (échecs admis)</dt>
                  <dd>{formatNombre(b.budgetEchecs, 0)}</dd>
                </div>
                <div className={b.partConsommee > 1 ? 'depasse' : undefined}>
                  <dt>Budget consommé</dt>
                  <dd>{formatNombre(b.partConsommee * 100, 1)} %</dd>
                </div>
                <div className={`politique politique-${b.politique.niveau}`}>
                  <dt>Niveau de la politique (chapitre 24)</dt>
                  <dd>
                    {b.politique.niveau} : {b.politique.consigne}
                  </dd>
                </div>
              </dl>
              <p className="outil-note">
                Pour comparaison, le même objectif mesuré en temps autorise{' '}
                {formatDuree(b.panneMensuelleMin)} de panne totale par mois de 30 jours.
              </p>
            </>
          )}
        </div>
        <p className="outil-note">
          MTTR = durée cumulée ÷ nombre d’incidents, depuis le début de l’impact. SLI = requêtes
          réussies ÷ requêtes. Budget = (1 − objectif) × requêtes. Ces calculs vérifient
          l’arithmétique du bilan, pas la qualité des données : un ticket mal horodaté fausse le
          MTTR sans qu’aucune formule ne le voie.
        </p>
      </div>
    </section>
  );
}
