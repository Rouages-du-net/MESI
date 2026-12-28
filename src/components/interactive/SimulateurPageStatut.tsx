import { useId, useState } from 'react';
import {
  COMPOSANTS,
  ETATS,
  HISTORIQUE,
  bilanPage,
  disponibiliteAffichee,
  etatGeneral,
  formatDureeMin,
  formatHeure,
  intervalles,
  lireHeure,
  pageAffichee,
  scenarioFilRouge,
  type EtatComposant,
  type Politique,
} from '@/lib/communication';
import { formatNombre } from '@/lib/dispo';

const LISTE_ETATS = Object.keys(ETATS) as EtatComposant[];
const SCENARIO = scenarioFilRouge();

const pastille = (e: EtatComposant) => (e === 'operationnel' ? '🟢' : e === 'maintenance' ? '🔵' : e === 'indisponible' ? '🔴' : '🟠');
const plage = (serie: boolean[]) =>
  intervalles(serie, SCENARIO.origine)
    .map(([a, b]) => `${formatHeure(a)}–${formatHeure(b)}`)
    .join(', ') || 'aucune';

/** Page de statut fictive : états des composants, hébergement, historique et règles de calcul, politique de mise à jour. */
export default function SimulateurPageStatut() {
  const [etats, setEtats] = useState<EtatComposant[]>(['indisponible', 'operationnel', 'operationnel', 'operationnel']);
  const [commun, setCommun] = useState(false);
  const [degradeCompte, setDegradeCompte] = useState(false);
  const [maintenanceComptee, setMaintenanceComptee] = useState(false);
  const [politique, setPolitique] = useState<Politique>('manuelle');
  const [debutManuel, setDebutManuel] = useState('10:45');
  const [finManuelle, setFinManuelle] = useState('11:45');
  const id = useId();

  const portailTouche = etats[0] === 'indisponible' || etats[0] === 'partiel';
  const inaccessible = commun && portailTouche;
  const regles = { degradeCompte, maintenanceComptee };

  const a = lireHeure(debutManuel) - SCENARIO.origine;
  const b = lireHeure(finManuelle) - SCENARIO.origine;
  const manuelleValide = Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b > a;
  const affiche = pageAffichee(SCENARIO, politique, manuelleValide ? [[a, b]] : []);
  const bilan = bilanPage(SCENARIO, affiche, commun);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🚦 Simulateur : la page de statut de TechCorp (fictive), le 16 février 2026
      </p>
      <div className="outil-corps">
        <p className="outil-sous-titre">1. États des composants</p>
        <table className="outil-table">
          <caption>Choisissez l’état publié de chaque composant</caption>
          <tbody>
            {COMPOSANTS.map((nom, i) => (
              <tr key={nom}>
                <th scope="row">
                  <label htmlFor={`${id}-c${i}`}>{nom}</label>
                </th>
                <td>
                  <select
                    id={`${id}-c${i}`}
                    value={etats[i]}
                    onChange={(e) => setEtats(etats.map((x, j) => (j === i ? (e.target.value as EtatComposant) : x)))}
                  >
                    {LISTE_ETATS.map((s) => (
                      <option key={s} value={s}>
                        {ETATS[s].libelle}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <fieldset className="outil-ligne">
          <legend>Hébergement de la page de statut</legend>
          <label>
            <input type="radio" name={`${id}-h`} checked={!commun} onChange={() => setCommun(false)} /> chez un autre hébergeur
          </label>
          <label>
            <input type="radio" name={`${id}-h`} checked={commun} onChange={() => setCommun(true)} /> sur les serveurs du portail
          </label>
        </fieldset>

        <div aria-live="polite">
          {inaccessible ? (
            <div className="page-statut page-statut-panne">
              <p>
                <strong>502 Bad Gateway</strong>
              </p>
              <p>La page de statut tombe avec le service qu’elle devait décrire : les clients n’ont plus aucune information, et appellent.</p>
            </div>
          ) : (
            <div className="page-statut">
              <p className="page-statut-titre">Statut des services, TechCorp (exemple fictif)</p>
              <p>
                <strong>{etatGeneral(etats)}</strong>
              </p>
              <ul>
                {COMPOSANTS.map((nom, i) => (
                  <li key={nom}>
                    <span aria-hidden="true">{pastille(etats[i])}</span> {nom} : {ETATS[etats[i]].libelle}
                  </li>
                ))}
              </ul>
              {portailTouche && (
                <>
                  <p className="page-statut-titre">Incident en cours : portail client inaccessible</p>
                  <ul>
                    <li>11 h 15, mise à jour : une piste est à l’étude. Prochain point à 11 h 45.</li>
                    <li>10 h 45, investigation : le portail renvoie une erreur. Nos équipes sont mobilisées.</li>
                  </ul>
                </>
              )}
            </div>
          )}
        </div>

        <p className="outil-sous-titre">2. Historique : la disponibilité affichée dépend de règles</p>
        <div className="outil-ligne">
          <label>
            <input type="checkbox" checked={degradeCompte} onChange={(e) => setDegradeCompte(e.target.checked)} /> compter le service dégradé comme indisponible
          </label>
          <label>
            <input type="checkbox" checked={maintenanceComptee} onChange={(e) => setMaintenanceComptee(e.target.checked)} /> compter la maintenance planifiée
          </label>
        </div>
        <table className="outil-table">
          <caption>Le soir du 16 février : 90 derniers jours (129 600 minutes)</caption>
          <thead>
            <tr>
              <th scope="col">Composant</th>
              <th scope="col">Épisodes</th>
              <th scope="col">Disponibilité affichée</th>
            </tr>
          </thead>
          <tbody aria-live="polite">
            {COMPOSANTS.map((nom) => {
              const ep = HISTORIQUE.filter((e) => e.composant === nom);
              return (
                <tr key={nom}>
                  <th scope="row">{nom}</th>
                  <td>
                    {ep.length === 0
                      ? '—'
                      : ep.map((e) => `${e.date.split('-').reverse().join('/')} ${e.libelle} (${ETATS[e.etat].libelle.toLowerCase()}, ${formatDureeMin(e.dureeMin)})`).join(' ; ')}
                  </td>
                  <td>{formatNombre(disponibiliteAffichee(HISTORIQUE, nom, 90, regles) * 100, 3)} %</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <p className="outil-sous-titre">3. Qui met la page à jour ? Le fil rouge minute par minute, de 10 h à 12 h</p>
        <div className="outil-ligne" role="group" aria-label="Politique de mise à jour">
          <button type="button" className="outil-puce" aria-pressed={politique === 'sonde'} onClick={() => setPolitique('sonde')}>
            La sonde externe, sans personne
          </button>
          <button type="button" className="outil-puce" aria-pressed={politique === 'manuelle'} onClick={() => setPolitique('manuelle')}>
            Une personne
          </button>
        </div>
        {politique === 'manuelle' && (
          <div className="outil-ligne">
            <label htmlFor={`${id}-a`}>Page passée en panne à</label>
            <input id={`${id}-a`} type="text" size={6} value={debutManuel} onChange={(e) => setDebutManuel(e.target.value)} />
            <label htmlFor={`${id}-b`}>remise au vert à</label>
            <input id={`${id}-b`} type="text" size={6} value={finManuelle} onChange={(e) => setFinManuelle(e.target.value)} />
          </div>
        )}
        <div aria-live="polite">
          {politique === 'manuelle' && !manuelleValide && <p className="retour faux">Heures illisibles ou dans le désordre (entre 10 h et 12 h).</p>}
          <table className="outil-table">
            <tbody>
              <tr>
                <th scope="row">Panne réelle</th>
                <td>{plage(SCENARIO.reel)}</td>
              </tr>
              <tr>
                <th scope="row">Sonde en alerte</th>
                <td>{plage(SCENARIO.sonde)}</td>
              </tr>
              <tr>
                <th scope="row">Page affichant une panne</th>
                <td>{plage(affiche)}</td>
              </tr>
            </tbody>
          </table>
          <dl className="outil-resultats">
            <div className={bilan.optimiste > 0 ? 'depasse' : 'tenu'}>
              <dt>Minutes « tout va bien » pendant la panne</dt>
              <dd>{bilan.optimiste}</dd>
            </div>
            <div>
              <dt>Minutes de panne affichée sans panne réelle</dt>
              <dd>{bilan.pessimiste}</dd>
            </div>
            <div>
              <dt>Changements d’état vus par les clients</dt>
              <dd>{bilan.changements}</dd>
            </div>
            {commun && (
              <div className="depasse">
                <dt>Minutes où la page est inaccessible</dt>
                <dd>{bilan.inaccessible}</dd>
              </div>
            )}
          </dl>
        </div>
        <p className="outil-note">
          Scénario reconstitué : la sonde passe en alerte après 7 échecs de suite, à raison d’un essai par minute
          (de 10 h 30 à 10 h 36, comme dans le ticket) et revient au vert au premier succès.
          La fausse alerte de 10 h 10 (4 minutes, incident réseau du côté
          de la sonde) est ajoutée pour l’exercice.
        </p>
      </div>
    </section>
  );
}
