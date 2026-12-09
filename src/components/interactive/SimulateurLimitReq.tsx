import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { codesDansLOrdre, rafale, simulerLimitReq } from '@/lib/cas-pme';

interface Reglage {
  libelle: string;
  debit: string;
  burst: string;
  nodelay: boolean;
  nombre: string;
  cadence: string;
}

const SCENARIOS: Reglage[] = [
  { libelle: 'Essai du livre : 10 validations simultanées', debit: '2', burst: '5', nodelay: false, nombre: '10', cadence: '0' },
  { libelle: 'Client normal : 2 validations à environ 3 s d’écart', debit: '2', burst: '5', nodelay: false, nombre: '2', cadence: '0,33' },
  { libelle: 'Robot : 30 requêtes à 10 par seconde', debit: '2', burst: '5', nodelay: false, nombre: '30', cadence: '10' },
  { libelle: 'Catalogue : 60 requêtes simultanées, nodelay', debit: '20', burst: '40', nodelay: true, nombre: '60', cadence: '0' },
];

const ISSUE = { immediate: 'transmise tout de suite', differee: 'mise en attente', rejetee: 'rejetée (429)' };

/** Simule la directive limit_req de nginx pour une adresse : débit, file (burst), nodelay. */
export default function SimulateurLimitReq() {
  const [r, setR] = useState<Reglage>(SCENARIOS[0]);
  const id = useId();
  const debit = lireNombre(r.debit);
  const burst = Math.round(lireNombre(r.burst));
  const nombre = Math.round(lireNombre(r.nombre));
  const cadence = lireNombre(r.cadence);
  const valide = debit > 0 && burst >= 0 && nombre >= 1 && nombre <= 200 && cadence >= 0;
  const resultats = valide ? simulerLimitReq(rafale(nombre, cadence), debit, burst, r.nodelay) : [];
  const compte = (i: string) => resultats.filter((x) => x.issue === i).length;
  const derniere = resultats.reduce((m, x) => (x.issue === 'rejetee' ? m : Math.max(m, x.arrivee + x.attente)), 0);
  const maj = (k: keyof Reglage) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setR({ ...r, libelle: '', [k]: k === 'nodelay' ? e.target.checked : e.target.value });

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🚦 Simulateur : la limitation de débit de nginx (limit_req)
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Scénarios">
          {SCENARIOS.map((s) => (
            <button key={s.libelle} type="button" className="outil-puce" aria-pressed={s.libelle === r.libelle} onClick={() => setR(s)}>
              {s.libelle}
            </button>
          ))}
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-debit`}>rate</label>
          <input id={`${id}-debit`} type="text" inputMode="decimal" size={4} value={r.debit} onChange={maj('debit')} />
          <span>r/s</span>
          <label htmlFor={`${id}-burst`}>burst</label>
          <input id={`${id}-burst`} type="text" inputMode="numeric" size={4} value={r.burst} onChange={maj('burst')} />
          <input id={`${id}-nodelay`} type="checkbox" checked={r.nodelay} onChange={maj('nodelay')} />
          <label htmlFor={`${id}-nodelay`}>nodelay</label>
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-nombre`}>Requêtes envoyées par une même adresse</label>
          <input id={`${id}-nombre`} type="text" inputMode="numeric" size={4} value={r.nombre} onChange={maj('nombre')} />
          <label htmlFor={`${id}-cadence`}>à raison de</label>
          <input id={`${id}-cadence`} type="text" inputMode="decimal" size={4} value={r.cadence} onChange={maj('cadence')} />
          <span>par seconde (0 = simultanées)</span>
        </div>
        <div aria-live="polite">
          {!valide ? (
            <p className="retour faux">Débit positif, burst positif ou nul, de 1 à 200 requêtes, cadence positive ou nulle.</p>
          ) : (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Transmises tout de suite</dt>
                  <dd>{compte('immediate')}</dd>
                </div>
                <div>
                  <dt>Mises en attente</dt>
                  <dd>{compte('differee')}</dd>
                </div>
                <div className={compte('rejetee') ? 'depasse' : undefined}>
                  <dt>Rejetées (429)</dt>
                  <dd>{compte('rejetee')}</dd>
                </div>
                <div>
                  <dt>Dernière requête transmise à</dt>
                  <dd>{formatNombre(derniere / 1000, 1)} s</dd>
                </div>
              </dl>
              <p>
                Codes dans l’ordre d’arrivée des réponses :{' '}
                <code>{codesDansLOrdre(resultats).slice(0, 40).join(' ')}{resultats.length > 40 ? ' …' : ''}</code>
              </p>
              <table className="outil-table">
                <caption>Requête par requête{resultats.length > 30 ? ' (30 premières)' : ''}</caption>
                <thead>
                  <tr>
                    <th scope="col">N°</th>
                    <th scope="col">Arrivée</th>
                    <th scope="col">Excédent</th>
                    <th scope="col">Issue</th>
                    <th scope="col">Attente</th>
                  </tr>
                </thead>
                <tbody>
                  {resultats.slice(0, 30).map((x, i) => (
                    <tr key={i}>
                      <th scope="row">{i + 1}</th>
                      <td>{formatNombre(x.arrivee / 1000, 2)} s</td>
                      <td>{formatNombre(x.excedent, 2)}</td>
                      <td>{ISSUE[x.issue]}</td>
                      <td>{x.issue === 'differee' ? `${formatNombre(x.attente / 1000, 2)} s` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
        <p className="outil-note">
          Modèle du « seau qui fuit » de nginx pour une seule adresse : l’excédent baisse de
          <em> rate</em> requêtes par seconde et monte de 1 par requête acceptée ; au-delà de
          <em> burst</em>, la requête est rejetée. Sans <code>nodelay</code>, une requête acceptée
          attend excédent ÷ rate ; avec, elle passe tout de suite. Le premier et le troisième
          scénario, rejoués sur nginx 1.24, donnent les mêmes résultats ; pour le dernier, nginx en a
          admis 43 au lieu de 41, car 60 connexions TLS ne s’ouvrent jamais exactement au même
          instant : à 20 r/s, 100 ms d’étalement libèrent deux places.
        </p>
      </div>
    </section>
  );
}
