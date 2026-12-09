import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { bilanCapacite, debitPointeNormal, debitPointePic, requetesParJour } from '@/lib/cas-pme';

interface Valeurs {
  visites: string;
  requetes: string;
  part: string;
  multiplicateur: string;
  capacite: string;
  serveurs: string;
  seuil: string;
  erreur: string;
}

const LIVRE: Valeurs = {
  visites: '5500',
  requetes: '25',
  part: '12',
  multiplicateur: '8',
  capacite: '40',
  serveurs: '2',
  seuil: '80',
  erreur: '0',
};

const CHAMPS: { cle: keyof Valeurs; libelle: string; unite: string }[] = [
  { cle: 'visites', libelle: 'Visites par jour (période normale)', unite: 'visites' },
  { cle: 'requetes', libelle: 'Requêtes dynamiques par visite', unite: 'req' },
  { cle: 'part', libelle: 'Part du trafic quotidien dans l’heure la plus chargée', unite: '%' },
  { cle: 'multiplicateur', libelle: 'Multiplicateur du jour de pic', unite: '×' },
  { cle: 'erreur', libelle: 'Erreur d’estimation à absorber', unite: '%' },
  { cle: 'capacite', libelle: 'Capacité mesurée d’un serveur (test de charge)', unite: 'req/s' },
  { cle: 'serveurs', libelle: 'Serveurs d’application actifs', unite: '' },
  { cle: 'seuil', libelle: 'Utilisation maximale visée', unite: '%' },
];

const VERDICT = { tient: '✅ tient', tendu: '⚠️ au-dessus du seuil visé', sature: '❌ saturé' };

/** Du trafic d'une journée au nombre de serveurs du jour de pic, en supportant la perte d'un serveur. */
export default function DimensionnementPic() {
  const [v, setV] = useState<Valeurs>(LIVRE);
  const id = useId();
  const n = (k: keyof Valeurs) => lireNombre(v[k]);
  const p = {
    visitesParJour: n('visites'),
    requetesParVisite: n('requetes'),
    partHeurePointe: n('part') / 100,
    multiplicateur: n('multiplicateur'),
  };
  const serveurs = Math.round(n('serveurs'));
  const umax = n('seuil') / 100;
  const valide =
    Object.values(v).every((x) => Number.isFinite(lireNombre(x)) && lireNombre(x) >= 0) &&
    n('capacite') > 0 &&
    serveurs >= 1 &&
    serveurs <= 50 &&
    umax > 0 &&
    umax <= 1 &&
    p.partHeurePointe <= 1;

  const pic = valide ? debitPointePic(p) * (1 + n('erreur') / 100) : 0;
  const bilan = valide ? bilanCapacite(pic, n('capacite'), serveurs, umax) : null;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        📈 Calculateur : dimensionner le jour de pic
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <button type="button" className="outil-puce" aria-pressed={v === LIVRE} onClick={() => setV(LIVRE)}>
            Valeurs de Maison Lainière
          </button>
        </div>
        <table className="outil-table">
          <caption>Hypothèses</caption>
          <tbody>
            {CHAMPS.map((c) => (
              <tr key={c.cle}>
                <th scope="row">
                  <label htmlFor={`${id}-${c.cle}`}>{c.libelle}</label>
                </th>
                <td className="avec-unite">
                  <input
                    id={`${id}-${c.cle}`}
                    type="text"
                    inputMode="decimal"
                    value={v[c.cle]}
                    onChange={(e) => setV({ ...v, [c.cle]: e.target.value })}
                  />{' '}
                  {c.unite}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div aria-live="polite">
          {!valide || !bilan ? (
            <p className="retour faux">
              Valeurs positives ; capacité non nulle ; entre 1 et 50 serveurs ; part et utilisation
              visée entre 1 et 100 %.
            </p>
          ) : (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Requêtes dynamiques par jour</dt>
                  <dd>{formatNombre(requetesParJour(p), 0)}</dd>
                </div>
                <div>
                  <dt>Heure de pointe, jour normal</dt>
                  <dd>{formatNombre(debitPointeNormal(p), 1)} req/s</dd>
                </div>
                <div>
                  <dt>Heure de pointe, jour de pic{n('erreur') > 0 ? ' (avec la marge d’erreur)' : ''}</dt>
                  <dd>{formatNombre(pic, 1)} req/s</dd>
                </div>
                <div className={serveurs >= bilan.necessairesNPlus1 ? 'tenu' : 'depasse'}>
                  <dt>Serveurs nécessaires en N+1 (seuil de {formatNombre(umax * 100, 0)} %)</dt>
                  <dd>{bilan.necessairesNPlus1}</dd>
                </div>
              </dl>
              <table className="outil-table">
                <caption>Utilisation des serveurs au pic</caption>
                <thead>
                  <tr>
                    <th scope="col">Situation</th>
                    <th scope="col">Serveurs restants</th>
                    <th scope="col">Utilisation de chacun</th>
                    <th scope="col">Verdict</th>
                  </tr>
                </thead>
                <tbody>
                  {bilan.lignes.map((l) => (
                    <tr key={l.pertes}>
                      <th scope="row">{l.pertes === 0 ? 'Tous les serveurs' : 'Un serveur perdu'}</th>
                      <td>{l.restants}</td>
                      <td>{formatNombre(l.utilisation * 100, 0)} %</td>
                      <td>{VERDICT[l.verdict]}</td>
                    </tr>
                  ))}
                  {serveurs === 1 && (
                    <tr>
                      <th scope="row">Un serveur perdu</th>
                      <td>0</td>
                      <td>—</td>
                      <td>❌ plus aucun serveur</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          )}
        </div>
        <p className="outil-note">
          Débit de l’heure de pointe = visites × requêtes par visite × part de l’heure de pointe ÷
          3 600, multiplié pour le jour de pic. La capacité d’un serveur se mesure par un test de
          charge sur un environnement identique à la production ; on la compare au pic en perdant
          un serveur (chapitre 21).
        </p>
      </div>
    </section>
  );
}
