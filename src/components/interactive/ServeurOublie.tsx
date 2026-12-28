import { useId, useState } from 'react';
import { SERVEUR_OUBLIE, survenus } from '@/lib/introduction';
import { Outil } from './commun';

const duree = (m: number) => {
  const a = Math.floor(m / 12);
  const r = m % 12;
  return [a ? `${a} an${a > 1 ? 's' : ''}` : '', r ? `${r} mois` : ''].filter(Boolean).join(' et ') || 'mise en service';
};

/** Curseur de temps : ce qui arrive à un serveur auquel personne ne touche. */
export default function ServeurOublie() {
  const [mois, setMois] = useState(0);
  const id = useId();
  const faits = survenus(mois);
  return (
    <Outil titre="🕸️ Cinq ans sans rien toucher">
      <p className="outil-note">Un petit serveur web est installé, puis oublié. Avancez dans le temps. (Scénario inventé, mais chaque événement est courant.)</p>
      <div className="outil-ligne">
        <label htmlFor={`${id}-m`}>Temps écoulé</label>
        <input id={`${id}-m`} type="range" min={0} max={60} step={1} value={mois} aria-valuetext={duree(mois)} onChange={(e) => setMois(Number(e.target.value))} />
        <strong>{duree(mois)}</strong>
      </div>
      <div aria-live="polite">
        {faits.length === 0 ? (
          <p className="retour juste">Tout fonctionne. Personne ne se plaint.</p>
        ) : (
          <table className="outil-table">
            <caption>{faits.length} événement{faits.length > 1 ? 's' : ''} sur {SERVEUR_OUBLIE.length}</caption>
            <thead>
              <tr>
                <th scope="col">Mois</th>
                <th scope="col">Ce qui arrive</th>
                <th scope="col">Ce qui l’aurait évité</th>
              </tr>
            </thead>
            <tbody>
              {faits.map((f) => (
                <tr key={f.mois}>
                  <td>{f.mois}</td>
                  <td>
                    <strong>{f.cause}.</strong> {f.effet}
                  </td>
                  <td>{f.prevention}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Outil>
  );
}
