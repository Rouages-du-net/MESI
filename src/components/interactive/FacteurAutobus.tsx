import { useState } from 'react';
import { PERSONNES, SAVOIRS, orphelins } from '@/lib/organisation';
import { Outil } from './commun';

/** Qui sait relancer quoi, et que reste-t-il quand quelqu'un manque ? */
export default function FacteurAutobus() {
  const [absents, setAbsents] = useState<string[]>([]);
  const seuls = orphelins(absents);
  return (
    <Outil titre="🚌 Que se passe-t-il si cette personne est absente ?">
      <div className="outil-ligne" role="group" aria-label="Personnes absentes">
        <span>Absents :</span>
        {PERSONNES.map((p) => (
          <button key={p} type="button" className="outil-puce" aria-pressed={absents.includes(p)}
            onClick={() => setAbsents(absents.includes(p) ? absents.filter((x) => x !== p) : [...absents, p])}>
            {p}
          </button>
        ))}
      </div>
      <table className="outil-table">
        <caption>Qui saurait remettre le service en route, seul ?</caption>
        <thead>
          <tr><th scope="col">Service</th><th scope="col">Personnes présentes</th></tr>
        </thead>
        <tbody>
          {SAVOIRS.map((s) => {
            const la = s.savent.filter((p) => !absents.includes(p));
            return (
              <tr key={s.service}>
                <th scope="row">{s.service}</th>
                <td>{la.length ? la.join(', ') : '❌ personne'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={`retour ${seuls.length ? 'faux' : 'juste'}`} aria-live="polite">
        {seuls.length ? `Sans secours : ${seuls.join(', ')}.` : 'Chaque service a encore quelqu’un.'}
      </p>
    </Outil>
  );
}
