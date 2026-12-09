import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { dimensionnerStockage, type CategorieJournaux } from '@/lib/centralisation';

interface Ligne {
  nom: string;
  sources: string;
  go: string;
  jours: string;
}

interface Scenario {
  libelle: string;
  lignes: Ligne[];
}

const SCENARIOS: Scenario[] = [
  {
    libelle: 'Exemple : 180 jours pour tout',
    lignes: [
      { nom: 'Système et application', sources: '25', go: '0,5', jours: '180' },
      { nom: 'Accès web', sources: '5', go: '4', jours: '180' },
    ],
  },
  {
    libelle: 'Exemple : accès web 30 jours',
    lignes: [
      { nom: 'Système et application', sources: '25', go: '0,5', jours: '180' },
      { nom: 'Accès web', sources: '5', go: '4', jours: '30' },
    ],
  },
  {
    libelle: 'Exercice : 40 serveurs',
    lignes: [
      { nom: 'Autres journaux', sources: '36', go: '0,4', jours: '365' },
      { nom: 'Accès web', sources: '4', go: '6', jours: '90' },
    ],
  },
];

const to = (go: number) => (go >= 1000 ? `${formatNombre(go / 1000, 1)} To` : `${formatNombre(go, 0)} Go`);

/** Volume brut, rapport indexé/brut, répliques et durées → disque à prévoir. */
export default function DimensionnementJournaux() {
  const [lignes, setLignes] = useState<Ligne[]>(SCENARIOS[0].lignes);
  const [rapport, setRapport] = useState('1');
  const [repliques, setRepliques] = useState('1');
  const [marge, setMarge] = useState('25');
  const id = useId();

  const cats: CategorieJournaux[] = lignes.map((l) => ({
    nom: l.nom,
    sources: lireNombre(l.sources),
    goParJourParSource: lireNombre(l.go),
    conservationJours: lireNombre(l.jours),
  }));
  const r = lireNombre(rapport);
  const rep = lireNombre(repliques);
  const m = lireNombre(marge);
  const valide =
    cats.every((c) => c.sources >= 0 && c.goParJourParSource >= 0 && c.conservationJours >= 0) &&
    r > 0 &&
    Number.isInteger(rep) &&
    rep >= 0 &&
    m >= 0 &&
    m < 100;
  const bilan = valide ? dimensionnerStockage(cats, { rapportIndexeBrut: r, repliques: rep, remplissageMax: 1 - m / 100 }) : null;
  const maj = (i: number, champ: keyof Ligne) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setLignes(lignes.map((l, k) => (k === i ? { ...l, [champ]: e.target.value } : l)));

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        💾 Calculateur : le disque nécessaire pour conserver les journaux
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Scénarios">
          {SCENARIOS.map((s) => (
            <button key={s.libelle} type="button" className="outil-puce" aria-pressed={s.lignes === lignes} onClick={() => setLignes(s.lignes)}>
              {s.libelle}
            </button>
          ))}
        </div>
        <table className="outil-table">
          <caption>Catégories de journaux</caption>
          <thead>
            <tr>
              <th scope="col">Catégorie</th>
              <th scope="col">Sources</th>
              <th scope="col">Go/jour par source</th>
              <th scope="col">Conservation (jours)</th>
              <th scope="col">Stockage</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l, i) => (
              <tr key={i}>
                <th scope="row">
                  <input type="text" aria-label={`Nom de la catégorie ${i + 1}`} value={l.nom} onChange={maj(i, 'nom')} />
                </th>
                <td>
                  <input type="text" inputMode="decimal" aria-label={`${l.nom} : nombre de sources`} value={l.sources} onChange={maj(i, 'sources')} />
                </td>
                <td>
                  <input type="text" inputMode="decimal" aria-label={`${l.nom} : Go par jour et par source`} value={l.go} onChange={maj(i, 'go')} />
                </td>
                <td>
                  <input type="text" inputMode="decimal" aria-label={`${l.nom} : conservation en jours`} value={l.jours} onChange={maj(i, 'jours')} />
                </td>
                <td className="avec-unite">{bilan ? to(bilan.categories[i].stockageGo) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="outil-ligne">
          <button
            type="button"
            className="outil-bouton secondaire"
            disabled={lignes.length >= 6}
            onClick={() => setLignes([...lignes, { nom: 'Sécurité', sources: '1', go: '1', jours: '365' }])}
          >
            Ajouter une catégorie
          </button>
          {lignes.length > 1 && (
            <button type="button" className="outil-bouton secondaire" onClick={() => setLignes(lignes.slice(0, -1))}>
              Retirer la dernière
            </button>
          )}
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-r`}>Rapport indexé/brut</label>
          <input id={`${id}-r`} type="text" inputMode="decimal" size={4} value={rapport} onChange={(e) => setRapport(e.target.value)} />
          <label htmlFor={`${id}-rep`}>répliques</label>
          <input id={`${id}-rep`} type="text" inputMode="numeric" size={2} value={repliques} onChange={(e) => setRepliques(e.target.value)} />
          <label htmlFor={`${id}-m`}>marge</label>
          <input id={`${id}-m`} type="text" inputMode="decimal" size={3} value={marge} onChange={(e) => setMarge(e.target.value)} />
          <span>%</span>
        </div>
        <div aria-live="polite">
          {bilan ? (
            <dl className="outil-resultats">
              <div>
                <dt>Volume brut par jour</dt>
                <dd>{formatNombre(bilan.brutParJour, 1)} Go</dd>
              </div>
              <div>
                <dt>Stockage occupé (copies comprises)</dt>
                <dd>{to(bilan.stockageGo)}</dd>
              </div>
              <div>
                <dt>Disque à prévoir avec la marge</dt>
                <dd>{to(bilan.disqueGo)}</dd>
              </div>
            </dl>
          ) : (
            <p className="retour faux">Nombres positifs ; répliques entières ; marge inférieure à 100 %.</p>
          )}
        </div>
        <p className="outil-note">
          Stockage = volume brut par jour × rapport indexé/brut × (1 + répliques) × conservation.
          La marge garde les disques sous les seuils d’Elasticsearch : au-delà de 85 % de
          remplissage, un nœud ne reçoit plus de nouveaux fragments ; à 95 %, les index passent en
          lecture seule. Le rapport indexé/brut se <strong>mesure</strong> sur une journée réelle.
        </p>
      </div>
    </section>
  );
}
