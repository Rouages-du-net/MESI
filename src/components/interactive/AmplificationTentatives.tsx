import { useId, useState } from 'react';
import { amplificationTentatives, delaisReculExponentiel, formatNombre } from '@/lib/dispo';

/** Nouvelles tentatives à chaque couche : combien de requêtes arrivent sur le service en panne ? */
export default function AmplificationTentatives() {
  const [tentatives, setTentatives] = useState(3);
  const [couches, setCouches] = useState(3);
  const [base, setBase] = useState(100);
  const id = useId();
  const facteur = amplificationTentatives(tentatives, couches);
  const delais = delaisReculExponentiel(base, 2, 10_000, tentatives);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔁 Simulateur : quand les nouvelles tentatives aggravent la panne
      </p>
      <div className="outil-corps">
        <div className="outil-curseur">
          <label htmlFor={`${id}-t`}>
            Nouvelles tentatives par appel en échec : <strong>{tentatives}</strong>
          </label>
          <input id={`${id}-t`} type="range" min={0} max={5} value={tentatives} onChange={(e) => setTentatives(Number(e.target.value))} />
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-c`}>
            Couches qui réessaient chacune (navigateur, passerelle d’API, service…) : <strong>{couches}</strong>
          </label>
          <input id={`${id}-c`} type="range" min={1} max={5} value={couches} onChange={(e) => setCouches(Number(e.target.value))} />
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-b`}>
            Premier délai avant de réessayer : <strong>{base} ms</strong>
          </label>
          <input id={`${id}-b`} type="range" min={50} max={1000} step={50} value={base} onChange={(e) => setBase(Number(e.target.value))} />
        </div>
        <dl className="outil-resultats" aria-live="polite">
          <div>
            <dt>Requêtes reçues par la couche la plus basse, pour 1 requête d’utilisateur</dt>
            <dd>× {formatNombre(facteur, 0)}</dd>
          </div>
          <div>
            <dt>Pour 1 000 req/s d’utilisateurs</dt>
            <dd>{formatNombre(1000 * facteur, 0)} req/s</dd>
          </div>
        </dl>
        {tentatives > 0 && (
          <p>
            Recul exponentiel (×2, plafonné à 10 s) : attendre{' '}
            {delais.map((d) => `${formatNombre(d / 1000, 2)} s`).join(', puis ')} avant chaque tentative. Avec
            de l’aléa (jitter), chaque client tire un délai au hasard entre 0 et cette valeur, et les
            clients ne réessaient plus tous au même instant.
          </p>
        )}
        <p className="outil-note">
          Pire cas : chaque couche réessaie quand celle du dessous échoue. Règle pratique : une seule
          couche réessaie (en général la plus proche du service appelé), avec recul exponentiel, aléa et
          un nombre limité de tentatives.
        </p>
      </div>
    </section>
  );
}
