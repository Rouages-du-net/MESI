import { useId, useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { augmentation, compteurSimule, debit, debitDeLaSomme } from '@/lib/supervision';

const INTERVALLE = 30;
const RELEVES = 10; // 4 min 30 de relevés toutes les 30 s

/** Deux compteurs, un redémarrage : pourquoi on écrit sum(rate(...)) et jamais rate(sum(...)). */
export default function SimulateurCompteurs() {
  const id = useId();
  const [redemarre, setRedemarre] = useState(true);
  const [instant, setInstant] = useState(150);
  const web1 = compteurSimule(10, 1000, INTERVALLE, RELEVES);
  const web2 = compteurSimule(20, 5000, INTERVALLE, RELEVES, redemarre ? instant : undefined);
  const somme = web1.map((r, i) => r.valeur + web2[i].valeur);
  const parServeur = debit(web1) + debit(web2);
  const deLaSomme = debitDeLaSomme([web1, web2]);
  const ecart = Math.abs(deLaSomme - parServeur) > 1e-9;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔁 Simulateur : compteurs, redémarrage et rate()
      </p>
      <div className="outil-corps">
        <p>
          <code>web1</code> sert 10 requêtes/s, <code>web2</code> en sert 20. Un relevé toutes les
          30 s pendant 4 min 30. Le vrai débit total est donc de 30 requêtes/s.
        </p>
        <div className="outil-ligne">
          <label>
            <input type="checkbox" checked={redemarre} onChange={(e) => setRedemarre(e.target.checked)} /> web2
            redémarre (son compteur repart de zéro)
          </label>
        </div>
        {redemarre && (
          <div className="outil-curseur">
            <label htmlFor={`${id}-t`}>Instant du redémarrage : {instant} s</label>
            <input id={`${id}-t`} type="range" min={30} max={270} step={30} value={instant} onChange={(e) => setInstant(Number(e.target.value))} />
          </div>
        )}
        <table className="outil-table">
          <caption>Valeurs relevées des compteurs http_requests_total</caption>
          <thead>
            <tr>
              <th scope="col">t (s)</th>
              <th scope="col">web1</th>
              <th scope="col">web2</th>
              <th scope="col">sum(...)</th>
            </tr>
          </thead>
          <tbody>
            {web1.map((r, i) => (
              <tr key={r.t} className={i > 0 && web2[i].valeur < web2[i - 1].valeur ? 'maillon-faible' : ''}>
                <th scope="row">{r.t}</th>
                <td>{formatNombre(r.valeur, 0)}</td>
                <td>{formatNombre(web2[i].valeur, 0)}</td>
                <td>{formatNombre(somme[i], 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="outil-resultats" aria-live="polite">
          <div>
            <dt>Augmentation web1 / web2</dt>
            <dd>
              {formatNombre(augmentation(web1), 0)} / {formatNombre(augmentation(web2), 0)}
            </dd>
          </div>
          <div className="tenu">
            <dt>sum(rate(...)) : débit par serveur, puis somme</dt>
            <dd className="avec-unite">{formatNombre(parServeur, 2)} req/s</dd>
          </div>
          <div className={ecart ? 'depasse' : 'tenu'}>
            <dt>rate(sum(...)) : somme, puis débit</dt>
            <dd className="avec-unite">{formatNombre(deLaSomme, 2)} req/s</dd>
          </div>
        </dl>
        <p className="outil-note">
          Une baisse d'un compteur est lue comme une remise à zéro : rate() repart de la nouvelle
          valeur. Calculé par serveur, cela ne perd que l'intervalle du redémarrage. Sur la somme,
          la baisse de web2 est masquée par la croissance de web1 ou interprétée à tort, et le
          résultat est faux. Prometheus extrapole en plus aux bords de la fenêtre : ses valeurs
          diffèrent légèrement de celles-ci, pas le sens de l'écart.
        </p>
      </div>
    </section>
  );
}
