import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { debitReseauMoS, etapesReprise, formatHeures, perteMaxH, totalH } from '@/lib/sauvegarde';

interface Valeurs {
  rpo: string;
  rto: string;
  intervalle: string;
  duree: string;
  copie: string;
  detection: string;
  decision: string;
  preparation: string;
  volume: string;
  gbit: string;
  rechargement: string;
  verification: string;
}

const SCENARIOS: { libelle: string; valeurs: Valeurs }[] = [
  {
    libelle: 'Exemple du livre : 2 To depuis un stockage distant',
    valeurs: {
      rpo: '24', rto: '4', intervalle: '24', duree: '2', copie: '1',
      detection: '0,5', decision: '1', preparation: '2', volume: '2000', gbit: '1',
      rechargement: '0', verification: '1,5',
    },
  },
  {
    libelle: 'Exercice : la boutique en ligne (500 Go)',
    valeurs: {
      rpo: '1', rto: '4', intervalle: '24', duree: '1,5', copie: '1,4',
      detection: '0,5', decision: '0,5', preparation: '1', volume: '500', gbit: '1',
      rechargement: '2', verification: '1',
    },
  },
  {
    libelle: 'Après correction : copie locale et journaux archivés',
    valeurs: {
      rpo: '1', rto: '4', intervalle: '0,08', duree: '0', copie: '0',
      detection: '0,5', decision: '0,5', preparation: '0,5', volume: '500', gbit: '10',
      rechargement: '0,5', verification: '1',
    },
  },
];

const CHAMPS_RPO: { cle: keyof Valeurs; libelle: string }[] = [
  { cle: 'intervalle', libelle: 'Intervalle entre deux sauvegardes' },
  { cle: 'duree', libelle: 'Durée d’une sauvegarde' },
  { cle: 'copie', libelle: 'Délai avant la copie hors site' },
];

const CHAMPS_RTO: { cle: keyof Valeurs; libelle: string; unite: string }[] = [
  { cle: 'detection', libelle: 'Détection', unite: 'h' },
  { cle: 'decision', libelle: 'Décision', unite: 'h' },
  { cle: 'preparation', libelle: 'Préparation de l’infrastructure', unite: 'h' },
  { cle: 'volume', libelle: 'Volume à copier', unite: 'Go' },
  { cle: 'gbit', libelle: 'Lien réseau', unite: 'Gbit/s' },
  { cle: 'rechargement', libelle: 'Rechargement après la copie', unite: 'h' },
  { cle: 'verification', libelle: 'Vérification et bascule', unite: 'h' },
];

/** Compare les objectifs du métier (RPO, RTO) à ce que le dispositif tient réellement. */
export default function CalculateurReprise() {
  const [v, setV] = useState<Valeurs>(SCENARIOS[0].valeurs);
  const id = useId();
  const n = (k: keyof Valeurs) => lireNombre(v[k]);
  const maj = (k: keyof Valeurs) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });

  const valeurs = Object.keys(v).map((k) => n(k as keyof Valeurs));
  const valide = valeurs.every((x) => Number.isFinite(x) && x >= 0) && n('gbit') > 0;

  const debit = debitReseauMoS(n('gbit'));
  const etapes = valide
    ? etapesReprise({
        detectionH: n('detection'),
        decisionH: n('decision'),
        preparationH: n('preparation'),
        volumeGo: n('volume'),
        debitMoS: debit,
        rechargementH: n('rechargement'),
        verificationH: n('verification'),
      })
    : [];
  const rtoReel = totalH(etapes);
  const rpoReel = perteMaxH(n('intervalle'), n('duree'), n('copie'));
  const echelle = Math.max(rtoReel, n('rto'), 0.01);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        ⏱️ Calculateur : les objectifs de reprise que l’on tient vraiment
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Scénarios">
          {SCENARIOS.map((s) => (
            <button
              key={s.libelle}
              type="button"
              className="outil-puce"
              aria-pressed={s.valeurs === v}
              onClick={() => setV(s.valeurs)}
            >
              {s.libelle}
            </button>
          ))}
        </div>

        <div className="outil-ligne">
          <label htmlFor={`${id}-rpo`}>Objectifs du métier : RPO</label>
          <input id={`${id}-rpo`} type="text" inputMode="decimal" size={4} value={v.rpo} onChange={maj('rpo')} />
          <span>h</span>
          <label htmlFor={`${id}-rto`}>RTO</label>
          <input id={`${id}-rto`} type="text" inputMode="decimal" size={4} value={v.rto} onChange={maj('rto')} />
          <span>h</span>
        </div>

        <table className="outil-table">
          <caption>Perte de données : ce qui fixe le RPO réel</caption>
          <tbody>
            {CHAMPS_RPO.map((c) => (
              <tr key={c.cle}>
                <th scope="row">
                  <label htmlFor={`${id}-${c.cle}`}>{c.libelle}</label>
                </th>
                <td className="avec-unite">
                  <input id={`${id}-${c.cle}`} type="text" inputMode="decimal" value={v[c.cle]} onChange={maj(c.cle)} /> h
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <table className="outil-table">
          <caption>Interruption : les étapes de la reprise</caption>
          <tbody>
            {CHAMPS_RTO.map((c) => (
              <tr key={c.cle}>
                <th scope="row">
                  <label htmlFor={`${id}-${c.cle}`}>{c.libelle}</label>
                </th>
                <td className="avec-unite">
                  <input id={`${id}-${c.cle}`} type="text" inputMode="decimal" value={v[c.cle]} onChange={maj(c.cle)} />{' '}
                  {c.unite}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div aria-live="polite">
          {valide ? (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Débit utile</dt>
                  <dd>{formatNombre(debit, 0)} Mo/s</dd>
                </div>
                <div className={rpoReel > n('rpo') ? 'depasse' : 'tenu'}>
                  <dt>Perte de données au pire (RPO réel)</dt>
                  <dd>
                    {formatHeures(rpoReel)} {rpoReel > n('rpo') ? '❌' : '✅'}
                  </dd>
                </div>
                <div className={rtoReel > n('rto') ? 'depasse' : 'tenu'}>
                  <dt>Durée de la reprise (RTO réel)</dt>
                  <dd>
                    {formatHeures(rtoReel)} {rtoReel > n('rto') ? '❌' : '✅'}
                  </dd>
                </div>
              </dl>
              <table className="outil-table">
                <caption>Où passe le temps de la reprise</caption>
                <thead>
                  <tr>
                    <th scope="col">Étape</th>
                    <th scope="col">Durée</th>
                    <th scope="col">Part</th>
                  </tr>
                </thead>
                <tbody>
                  {etapes.map((e) => (
                    <tr key={e.nom}>
                      <th scope="row">{e.nom}</th>
                      <td className="avec-unite">{formatHeures(e.heures)}</td>
                      <td style={{ width: '45%' }}>
                        <span
                          className="barre"
                          style={{ width: `${(e.heures / echelle) * 100}%` }}
                          aria-hidden="true"
                        />
                        <span className="sr-only">{formatNombre(rtoReel ? (e.heures / rtoReel) * 100 : 0, 0)} %</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p className="retour faux">Toutes les valeurs doivent être des nombres positifs ou nuls, et le lien réseau non nul.</p>
          )}
        </div>
        <p className="outil-note">
          Pire cas pour la perte de données : le sinistre survient juste avant que la sauvegarde
          suivante soit terminée et copiée hors site. Débit utile : environ 80 % du débit nominal.
          Une estimation ne remplace pas un test de restauration chronométré (chapitre 11).
        </p>
      </div>
    </section>
  );
}
