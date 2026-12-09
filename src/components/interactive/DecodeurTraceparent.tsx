import { useId, useState } from 'react';
import { lireTraceparent } from '@/lib/centralisation';

const EXEMPLES = [
  { libelle: 'Exemple du livre', valeur: '00-76aa74c9be15f962218d3b57c81a930a-181aa075751cc7df-03' },
  { libelle: 'Trace non échantillonnée', valeur: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-00' },
  { libelle: 'En-tête invalide', valeur: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7' },
];

/** Lire un en-tête W3C traceparent, champ par champ. */
export default function DecodeurTraceparent() {
  const [entete, setEntete] = useState(EXEMPLES[0].valeur);
  const id = useId();
  const r = lireTraceparent(entete);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔎 Décodeur : l’en-tête <code>traceparent</code>
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Exemples">
          {EXEMPLES.map((e) => (
            <button key={e.libelle} type="button" className="outil-puce" aria-pressed={entete === e.valeur} onClick={() => setEntete(e.valeur)}>
              {e.libelle}
            </button>
          ))}
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-e`}>traceparent :</label>
          <input id={`${id}-e`} type="text" spellCheck={false} value={entete} onChange={(e) => setEntete(e.target.value)} />
        </div>
        <div aria-live="polite">
          {'erreur' in r ? (
            <p className="retour faux">{r.erreur}</p>
          ) : (
            <table className="outil-table">
              <caption className="sr-only">Champs de l’en-tête</caption>
              <tbody>
                <tr>
                  <th scope="row">Version</th>
                  <td>
                    <code>{r.version}</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Identifiant de la trace (32 hexa)</th>
                  <td>
                    <code>{r.traceId}</code> : le même dans tous les services traversés
                  </td>
                </tr>
                <tr>
                  <th scope="row">Portée appelante (16 hexa)</th>
                  <td>
                    <code>{r.parentId}</code> : deviendra le parent de la portée créée par le service appelé
                  </td>
                </tr>
                <tr>
                  <th scope="row">Options</th>
                  <td>
                    <code>{r.options.toString(16).padStart(2, '0')}</code> ={' '}
                    {r.echantillonnee ? 'trace échantillonnée (enregistrée)' : 'trace non échantillonnée (non enregistrée)'}
                    {r.aleatoire ? ' ; identifiant de trace tiré au hasard' : ''}
                  </td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
        <p className="outil-note">
          Recommandation W3C <em>Trace Context</em>. Bit 01 des options : trace échantillonnée ; bit 02
          (niveau 2 de la spécification, encore à l’état de projet) : identifiant de trace aléatoire.
        </p>
      </div>
    </section>
  );
}
