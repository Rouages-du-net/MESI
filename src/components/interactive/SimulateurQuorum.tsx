import { useId, useState } from 'react';
import { issuePartition, majorite } from '@/lib/redondance';

type PositionTemoin = 'aucun' | 'A' | 'B' | 'isole';

interface Config {
  a: number;
  b: number;
  temoin: PositionTemoin;
}

const PRESETS: { libelle: string; c: Config }[] = [
  { libelle: '2 nœuds, sans témoin', c: { a: 1, b: 1, temoin: 'aucun' } },
  { libelle: '2 nœuds et un témoin', c: { a: 1, b: 1, temoin: 'A' } },
  { libelle: '3 nœuds sur 2 sites', c: { a: 2, b: 1, temoin: 'aucun' } },
  { libelle: '4 nœuds sur 2 sites', c: { a: 2, b: 2, temoin: 'aucun' } },
];

const TEMOINS: { v: PositionTemoin; libelle: string }[] = [
  { v: 'aucun', libelle: 'Pas de témoin' },
  { v: 'A', libelle: 'Témoin joignable depuis le site A' },
  { v: 'B', libelle: 'Témoin joignable depuis le site B' },
  { v: 'isole', libelle: 'Témoin injoignable des deux côtés' },
];

/** Coupure entre deux sites : qui garde le quorum, et que se passerait-il sans quorum ? */
export default function SimulateurQuorum() {
  const [c, setC] = useState<Config>(PRESETS[0].c);
  const id = useId();
  const avecTemoin = c.temoin !== 'aucun';
  const issue = issuePartition(
    [
      { nom: 'Site A', noeuds: c.a, temoin: c.temoin === 'A' },
      { nom: 'Site B', noeuds: c.b, temoin: c.temoin === 'B' },
    ],
    avecTemoin,
  );
  const total = c.a + c.b + (avecTemoin ? 1 : 0);
  const compteur = (cle: 'a' | 'b', libelle: string) => (
    <div className="outil-ligne">
      <span id={`${id}-${cle}`}>{libelle}</span>
      <button type="button" className="outil-bouton secondaire" aria-describedby={`${id}-${cle}`} disabled={c[cle] <= 0} onClick={() => setC({ ...c, [cle]: c[cle] - 1 })}>
        −<span className="sr-only"> un nœud</span>
      </button>
      <strong aria-live="polite">{c[cle]}</strong>
      <button type="button" className="outil-bouton secondaire" aria-describedby={`${id}-${cle}`} disabled={c[cle] >= 5} onClick={() => setC({ ...c, [cle]: c[cle] + 1 })}>
        +<span className="sr-only"> un nœud</span>
      </button>
    </div>
  );

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🗳️ Simulateur : le lien entre les deux sites est coupé
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Configurations types">
          {PRESETS.map((p) => (
            <button key={p.libelle} type="button" className="outil-puce" aria-pressed={p.c === c} onClick={() => setC(p.c)}>
              {p.libelle}
            </button>
          ))}
        </div>
        {compteur('a', 'Nœuds sur le site A')}
        {compteur('b', 'Nœuds sur le site B')}
        <div className="outil-ligne">
          <label htmlFor={`${id}-t`}>Témoin (un vote, sans données), sur un troisième site</label>
          <select id={`${id}-t`} value={c.temoin} onChange={(e) => setC({ ...c, temoin: e.target.value as PositionTemoin })}>
            {TEMOINS.map((t) => (
              <option key={t.v} value={t.v}>
                {t.libelle}
              </option>
            ))}
          </select>
        </div>
        <div aria-live="polite">
          <p>
            {total} vote{total > 1 ? 's' : ''} au total : la majorité est de <strong>{majorite(total)}</strong>.
          </p>
          <table className="outil-table">
            <caption className="sr-only">Issue de la coupure</caption>
            <thead>
              <tr>
                <th scope="col">Côté</th>
                <th scope="col">Votes</th>
                <th scope="col">Avec règle de quorum</th>
                <th scope="col">Sans règle de quorum</th>
              </tr>
            </thead>
            <tbody>
              {['Site A', 'Site B'].map((nom, i) => (
                <tr key={nom}>
                  <th scope="row">{nom}</th>
                  <td>{issue.votes[i]}</td>
                  <td>{issue.actifsAvecQuorum.includes(nom) ? '✅ reste ou devient actif' : '⏸️ s’arrête (pas de majorité)'}</td>
                  <td>{issue.actifsSansQuorum.includes(nom) ? '⚠️ se déclare actif' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul>
            <li className={issue.actifsAvecQuorum.length === 1 ? 'critere-ok' : 'critere-ko'}>
              Avec quorum :{' '}
              {issue.actifsAvecQuorum.length === 1
                ? `un seul côté actif (${issue.actifsAvecQuorum[0]}) : pas de split-brain.`
                : 'aucun côté n’a la majorité : le service s’arrête, mais les données restent cohérentes.'}
            </li>
            <li className={issue.actifsSansQuorum.length > 1 ? 'critere-ko' : 'critere-ok'}>
              Sans quorum :{' '}
              {issue.actifsSansQuorum.length > 1
                ? 'deux côtés actifs, chacun accepte des écritures : split-brain.'
                : 'au plus un côté a des nœuds : pas de split-brain possible.'}
            </li>
          </ul>
        </div>
        <p className="outil-note">
          Le quorum garantit qu’au plus un côté reste actif, car deux groupes disjoints ne peuvent pas
          avoir chacun la majorité. Il ne garantit pas qu’un côté reste actif : avec un nombre pair de
          votes coupé en deux moitiés égales, tout s’arrête. D’où les nombres impairs et le témoin
          sur un troisième site.
        </p>
      </div>
    </section>
  );
}
