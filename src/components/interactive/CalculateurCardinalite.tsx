import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { cardinaliteCompteur, cardinaliteHistogramme } from '@/lib/supervision';

interface Etiquette {
  nom: string;
  valeurs: string;
  active: boolean;
  /** Commentaire affiché quand l'étiquette est active. */
  remarque?: string;
}

const DEPART: Etiquette[] = [
  { nom: 'method', valeurs: '5', active: true },
  { nom: 'route', valeurs: '40', active: true },
  { nom: 'code', valeurs: '8', active: true, remarque: 'Rarement utile sur un histogramme de durées.' },
  { nom: 'instance', valeurs: '6', active: true },
  { nom: 'client_id', valeurs: '20000', active: false, remarque: 'Valeurs non bornées : leur place est dans les journaux et les traces.' },
  { nom: 'path (URL complète)', valeurs: '500000', active: false, remarque: 'Une série par URL distincte : étiqueter le gabarit de route.' },
];

/** Nombre de séries d'un compteur ou d'un histogramme selon ses étiquettes. */
export default function CalculateurCardinalite() {
  const [etiquettes, setEtiquettes] = useState<Etiquette[]>(DEPART);
  const [type, setType] = useState<'compteur' | 'histogramme'>('histogramme');
  const [tranches, setTranches] = useState('12');
  const id = useId();
  const actives = etiquettes.filter((e) => e.active && !(type === 'histogramme' && e.nom === 'code'));
  const nombres = actives.map((e) => lireNombre(e.valeurs));
  const nt = lireNombre(tranches);
  const valide = nombres.every((n) => Number.isInteger(n) && n > 0) && Number.isInteger(nt) && nt >= 2;
  const series = !valide ? NaN : type === 'compteur' ? cardinaliteCompteur(nombres) : cardinaliteHistogramme(nombres, nt);
  const maj = (i: number, champ: Partial<Etiquette>) => setEtiquettes(etiquettes.map((e, k) => (k === i ? { ...e, ...champ } : e)));
  const niveau = series > 100_000 ? 'depasse' : 'tenu';

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🧮 Calculateur : combien de séries pour une métrique ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Type de métrique">
          <button type="button" className="outil-puce" aria-pressed={type === 'compteur'} onClick={() => setType('compteur')}>
            Compteur http_requests_total
          </button>
          <button type="button" className="outil-puce" aria-pressed={type === 'histogramme'} onClick={() => setType('histogramme')}>
            Histogramme http_request_duration_seconds
          </button>
          {type === 'histogramme' && (
            <>
              <label htmlFor={`${id}-tr`}>tranches (+Inf comprise)</label>
              <input id={`${id}-tr`} type="text" inputMode="numeric" size={3} value={tranches} onChange={(e) => setTranches(e.target.value)} />
            </>
          )}
        </div>
        <table className="outil-table">
          <caption>Étiquettes de la métrique</caption>
          <thead>
            <tr>
              <th scope="col">Utilisée</th>
              <th scope="col">Étiquette</th>
              <th scope="col">Nombre de valeurs</th>
            </tr>
          </thead>
          <tbody>
            {etiquettes.map((e, i) => {
              const ignoree = type === 'histogramme' && e.nom === 'code';
              return (
                <tr key={e.nom} className={e.active && e.remarque && !ignoree && e.nom !== 'code' ? 'maillon-faible' : ''}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Utiliser l’étiquette ${e.nom}`}
                      checked={e.active && !ignoree}
                      disabled={ignoree}
                      onChange={(ev) => maj(i, { active: ev.target.checked })}
                    />
                  </td>
                  <th scope="row">
                    <code>{e.nom}</code>
                    {ignoree && <span className="badge-faible"> (pas sur l’histogramme)</span>}
                    {e.active && !ignoree && e.remarque && e.nom !== 'code' && <span className="badge-faible"> {e.remarque}</span>}
                  </th>
                  <td>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label={`Nombre de valeurs de ${e.nom}`}
                      value={e.valeurs}
                      onChange={(ev) => maj(i, { valeurs: ev.target.value })}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div aria-live="polite">
          {valide ? (
            <dl className="outil-resultats">
              <div className={niveau}>
                <dt>Séries temporelles</dt>
                <dd>{formatNombre(series, 0)}</dd>
              </div>
              <div>
                <dt>Calcul</dt>
                <dd>
                  {nombres.map((n) => formatNombre(n, 0)).join(' × ')}
                  {type === 'histogramme' ? ` × (${nt} + 2)` : ''}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="retour faux">Nombres entiers positifs ; au moins 2 tranches.</p>
          )}
        </div>
        <p className="outil-note">
          Chaque combinaison de valeurs d’étiquettes est une série distincte. Un histogramme en
          compte une par tranche, plus <code>_sum</code> et <code>_count</code>. Un serveur
          Prometheus se dimensionne en millions de séries actives au total, toutes métriques
          confondues.
        </p>
      </div>
    </section>
  );
}
