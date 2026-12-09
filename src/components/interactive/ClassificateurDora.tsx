import { useId, useState } from 'react';
import { formatDuree, lireNombre } from '@/lib/dispo';
import { formatDateHeure, lireDateHeure, versChampDateHeure } from '@/lib/cycle-incident';
import {
  INCIDENT_CARTE,
  INCIDENT_SAMEDI,
  classerIncident,
  echeancesDora,
  type DonneesIncident,
  type TypeEntite,
} from '@/lib/cas-banque';

interface Saisie {
  serviceCritique: boolean;
  accesMalveillant: boolean;
  clientsTouches: string;
  clientsDuService: string;
  partTransactions: string;
  atteinteReputation: boolean;
  dureeIncidentH: string;
  interruptionServiceH: string;
  etatsMembres: string;
  pertesDonneesGraves: boolean;
  coutsEuros: string;
  connaissance: string;
  classification: string;
  envoiInitiale: string;
  envoiIntermediaire: string;
  entite: TypeEntite;
}

const ic = INCIDENT_CARTE.donnees;
const PRESETS: Record<string, { libelle: string; saisie: Saisie }> = {
  carte: {
    libelle: 'Incident carte du 18 juin 2026',
    saisie: {
      serviceCritique: true,
      accesMalveillant: false,
      clientsTouches: String(ic.clientsTouches),
      clientsDuService: String(ic.clientsDuService),
      partTransactions: '6',
      atteinteReputation: true,
      dureeIncidentH: '0,78',
      interruptionServiceH: '0,78',
      etatsMembres: '1',
      pertesDonneesGraves: false,
      coutsEuros: '40000',
      connaissance: versChampDateHeure(INCIDENT_CARTE.debut),
      classification: versChampDateHeure(INCIDENT_CARTE.classification),
      envoiInitiale: versChampDateHeure(INCIDENT_CARTE.notificationInitiale),
      envoiIntermediaire: versChampDateHeure(INCIDENT_CARTE.rapportIntermediaire),
      entite: 'etablissement-credit',
    },
  },
  samedi: {
    libelle: 'Question 4 : un samedi à 23 h',
    saisie: {
      serviceCritique: true,
      accesMalveillant: false,
      clientsTouches: '120000',
      clientsDuService: '320000',
      partTransactions: '2',
      atteinteReputation: true,
      dureeIncidentH: '0,42',
      interruptionServiceH: '0,42',
      etatsMembres: '1',
      pertesDonneesGraves: false,
      coutsEuros: '15000',
      connaissance: versChampDateHeure(INCIDENT_SAMEDI.connaissance),
      classification: versChampDateHeure(INCIDENT_SAMEDI.classification),
      envoiInitiale: '',
      envoiIntermediaire: '',
      entite: 'etablissement-credit',
    },
  },
};

/** Incident majeur au sens de DORA ? Puis échéances de déclaration à l'autorité compétente. */
export default function ClassificateurDora({ preset = 'carte' }: { preset?: keyof typeof PRESETS }) {
  const [s, setS] = useState<Saisie>(PRESETS[preset].saisie);
  const id = useId();
  const maj = <K extends keyof Saisie>(k: K, v: Saisie[K]) => setS({ ...s, [k]: v });

  const nombres = {
    clientsTouches: lireNombre(s.clientsTouches),
    clientsDuService: lireNombre(s.clientsDuService),
    partTransactions: lireNombre(s.partTransactions) / 100,
    dureeIncidentH: lireNombre(s.dureeIncidentH),
    interruptionServiceH: lireNombre(s.interruptionServiceH),
    etatsMembres: lireNombre(s.etatsMembres),
    coutsEuros: lireNombre(s.coutsEuros),
  };
  const donneesValides = Object.values(nombres).every((x) => Number.isFinite(x) && x >= 0);
  const donnees: DonneesIncident = {
    ...nombres,
    partValeurTransactions: nombres.partTransactions,
    serviceCritique: s.serviceCritique,
    accesMalveillant: s.accesMalveillant,
    atteinteReputation: s.atteinteReputation,
    pertesDonneesGraves: s.pertesDonneesGraves,
  };
  const c = donneesValides ? classerIncident(donnees) : null;

  const connaissance = lireDateHeure(s.connaissance);
  const classification = lireDateHeure(s.classification);
  const envoiInitiale = s.envoiInitiale ? lireDateHeure(s.envoiInitiale) : undefined;
  const envoiIntermediaire = s.envoiIntermediaire ? lireDateHeure(s.envoiIntermediaire) : undefined;
  const datesValides =
    !Number.isNaN(connaissance) &&
    !Number.isNaN(classification) &&
    classification >= connaissance &&
    !Number.isNaN(envoiInitiale ?? 0) &&
    !Number.isNaN(envoiIntermediaire ?? 0);
  const echeances = datesValides
    ? echeancesDora({ connaissance, classification, entite: s.entite, envoiInitiale, envoiIntermediaire })
    : [];
  const envois = [envoiInitiale, envoiIntermediaire, undefined];

  const caseACocher = (k: 'serviceCritique' | 'accesMalveillant' | 'atteinteReputation' | 'pertesDonneesGraves', libelle: string) => (
    <label>
      <input type="checkbox" checked={s[k]} onChange={(e) => maj(k, e.target.checked)} /> {libelle}
    </label>
  );
  const champ = (k: keyof Saisie, libelle: string, unite: string, taille = 7) => (
    <span className="avec-unite">
      <label htmlFor={`${id}-${k}`}>{libelle}</label>{' '}
      <input
        id={`${id}-${k}`}
        type="text"
        inputMode="decimal"
        size={taille}
        value={s[k] as string}
        onChange={(e) => maj(k, e.target.value as never)}
      />{' '}
      {unite}
    </span>
  );

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🏛️ Classificateur : incident majeur au sens de DORA, et quand le déclarer
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Exemples">
          {Object.entries(PRESETS).map(([k, p]) => (
            <button key={k} type="button" className="outil-puce" onClick={() => setS(p.saisie)}>
              {p.libelle}
            </button>
          ))}
        </div>
        <fieldset className="outil-ligne">
          <legend>Condition préalable</legend>
          {caseACocher('serviceCritique', 'Un service critique est touché (fonction critique ou importante, service soumis à agrément)')}
          {caseACocher('accesMalveillant', 'Accès réussi, malveillant et non autorisé, susceptible d’entraîner des pertes de données')}
        </fieldset>
        <fieldset className="outil-ligne">
          <legend>Critères</legend>
          {champ('clientsTouches', 'Clients touchés', '')}
          {champ('clientsDuService', 'sur', 'clients du service')}
          {champ('partTransactions', 'Transactions touchées', '% de la moyenne journalière', 4)}
          {caseACocher('atteinteReputation', 'Atteinte à la réputation (médias, plaintes répétées…)')}
          {champ('dureeIncidentH', 'Durée de l’incident', 'h', 4)}
          {champ('interruptionServiceH', 'Interruption du service', 'h', 4)}
          {champ('etatsMembres', 'États membres touchés', '', 3)}
          {caseACocher('pertesDonneesGraves', 'Pertes de données qui nuisent aux objectifs ou aux obligations')}
          {champ('coutsEuros', 'Coûts et pertes', '€', 8)}
        </fieldset>
        <div aria-live="polite">
          {!c ? (
            <p className="retour faux">Les nombres doivent être positifs ou nuls.</p>
          ) : (
            <>
              <p className={c.majeur ? 'retour faux' : 'retour juste'}>
                {c.majeur ? 'Incident majeur : déclaration obligatoire.' : 'Pas un incident majeur au sens du règlement.'}{' '}
                {c.raison}
              </p>
              <ul>
                {c.seuils.map((x) => (
                  <li key={x.critere} className={x.atteint ? 'critere-ok' : ''}>
                    {x.atteint ? '✓' : '○'} {x.critere} <span className="outil-note">({x.detail})</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <fieldset className="outil-ligne">
          <legend>Délais de déclaration</legend>
          <span className="avec-unite">
            <label htmlFor={`${id}-co`}>Prise de connaissance</label>{' '}
            <input id={`${id}-co`} type="datetime-local" value={s.connaissance} onChange={(e) => maj('connaissance', e.target.value)} />
          </span>
          <span className="avec-unite">
            <label htmlFor={`${id}-cl`}>Classée majeure le</label>{' '}
            <input id={`${id}-cl`} type="datetime-local" value={s.classification} onChange={(e) => maj('classification', e.target.value)} />
          </span>
          <span className="avec-unite">
            <label htmlFor={`${id}-ei`}>Notification initiale envoyée (facultatif)</label>{' '}
            <input id={`${id}-ei`} type="datetime-local" value={s.envoiInitiale} onChange={(e) => maj('envoiInitiale', e.target.value)} />
          </span>
          <span className="avec-unite">
            <label htmlFor={`${id}-er`}>Rapport intermédiaire envoyé (facultatif)</label>{' '}
            <input id={`${id}-er`} type="datetime-local" value={s.envoiIntermediaire} onChange={(e) => maj('envoiIntermediaire', e.target.value)} />
          </span>
          <label htmlFor={`${id}-en`}>Entité</label>
          <select id={`${id}-en`} value={s.entite} onChange={(e) => maj('entite', e.target.value as TypeEntite)}>
            <option value="etablissement-credit">Établissement de crédit</option>
            <option value="autre">Autre entité financière, non exclue du report</option>
          </select>
        </fieldset>
        <div aria-live="polite">
          {!datesValides ? (
            <p className="retour faux">Indiquez des dates valides ; la classification ne peut pas précéder la prise de connaissance.</p>
          ) : (
            <table className="outil-table">
              <caption>Échéances (règlement délégué (UE) 2025/301, article 5)</caption>
              <thead>
                <tr>
                  <th scope="col">Étape</th>
                  <th scope="col">Au plus tard</th>
                  <th scope="col">Compté depuis</th>
                  <th scope="col">Envoi</th>
                </tr>
              </thead>
              <tbody>
                {echeances.map((e, i) => {
                  const envoi = envois[i];
                  const limite = e.limiteReportee ?? e.limite;
                  const enRetard = envoi !== undefined && envoi > limite;
                  return (
                    <tr key={e.etape} className={enRetard ? 'maillon-faible' : ''}>
                      <th scope="row">{e.libelle}</th>
                      <td>
                        {formatDateHeure(e.limite)}
                        {e.limiteReportee !== null && (
                          <>
                            <br />
                            report possible : {formatDateHeure(e.limiteReportee)}
                          </>
                        )}
                      </td>
                      <td>{e.depart}</td>
                      <td>
                        {envoi === undefined
                          ? '—'
                          : enRetard
                            ? `en retard de ${formatDuree((envoi - limite) / 60_000)}`
                            : `dans le délai (marge ${formatDuree((limite - envoi) / 60_000)})`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <p className="outil-note">
          Critères et seuils du règlement délégué (UE) 2024/1772 (articles 8 et 9 ; les incidents récurrents ne
          sont pas simulés) ; la valeur des transactions touchées est supposée dans la même proportion que leur
          nombre. Délais du règlement délégué (UE) 2025/301, article 5 : une échéance un samedi, un dimanche ou
          un jour férié en France peut être repoussée à midi le jour ouvrable suivant, sauf pour la notification
          initiale et le rapport intermédiaire des établissements de crédit, des contreparties centrales, des
          plates-formes de négociation et des entités essentielles ou importantes au sens de NIS 2. Le
          changement d’heure n’est pas simulé.
        </p>
      </div>
    </section>
  );
}
