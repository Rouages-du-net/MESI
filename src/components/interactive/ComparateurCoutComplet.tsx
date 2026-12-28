import { useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { EN_LIGNE, SUR_SERVEUR, coutComplet } from '@/lib/introduction';
import { CHAMPS_INVALIDES, Champs, Outil, lireChamps, type Champ } from './commun';

type Cle = 'annees' | 'coutHeure' | 'heuresServeur' | 'heuresLigne' | 'abonnement';
const CHAMPS: Champ<Cle>[] = [
  { cle: 'annees', libelle: 'Durée d’utilisation', unite: 'ans' },
  { cle: 'coutHeure', libelle: 'Coût d’une heure de travail', unite: '€' },
  { cle: 'heuresServeur', libelle: 'Administration du serveur', unite: 'h/mois' },
  { cle: 'heuresLigne', libelle: 'Administration du service en ligne', unite: 'h/mois' },
  { cle: 'abonnement', libelle: 'Abonnement au service en ligne', unite: '€/an' },
];
const DEPART: Record<Cle, string> = { annees: '5', coutHeure: '50', heuresServeur: '4', heuresLigne: '0,5', abonnement: '3000' };
const euros = (n: number) => `${formatNombre(n, 0)} €`;

/** Coût total de possession de deux solutions. */
export default function ComparateurCoutComplet() {
  const [v, setV] = useState(DEPART);
  const n = lireChamps(v);
  const a = n && coutComplet({ ...SUR_SERVEUR, heuresMois: n.heuresServeur }, n.annees, n.coutHeure);
  const b = n && coutComplet({ ...EN_LIGNE, heuresMois: n.heuresLigne, abonnementAn: n.abonnement }, n.annees, n.coutHeure);
  return (
    <Outil titre="⚖️ Sur son serveur ou en ligne ?">
      <Champs legende="Hypothèses à faire varier" champs={CHAMPS} valeurs={v} changer={setV} />
      <div aria-live="polite">
        {n && a && b ? (
          <>
            <table className="outil-table">
              <caption>Coût complet</caption>
              <thead>
                <tr>
                  <th scope="col">Solution</th>
                  <th scope="col">dont temps passé</th>
                  <th scope="col">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Logiciel libre sur son serveur</th>
                  <td>{euros(a.temps)}</td>
                  <td>{euros(a.total)}</td>
                </tr>
                <tr>
                  <th scope="row">Service en ligne</th>
                  <td>{euros(b.temps)}</td>
                  <td>{euros(b.total)}</td>
                </tr>
              </tbody>
            </table>
            <p className="retour">
              {a.total === b.total ? 'Les deux solutions coûtent autant.' : `${a.total < b.total ? 'Le serveur' : 'Le service en ligne'} coûte ${euros(Math.abs(a.total - b.total))} de moins.`}
            </p>
          </>
        ) : (
          <p className="retour faux">{CHAMPS_INVALIDES}</p>
        )}
      </div>
      <p className="outil-note">Achat, hébergement et sortie : valeurs du tableau de la page.</p>
    </Outil>
  );
}
