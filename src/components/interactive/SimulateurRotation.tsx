import { useId, useState } from 'react';
import { lireNombre } from '@/lib/dispo';
import { findMtimePlus, simulerRotation } from '@/lib/journalisation';

/** Ce que laisse logrotate après N jours, et ce que trouverait un « find -mtime +n » d'archivage. */
export default function SimulateurRotation() {
  const [rotate, setRotate] = useState('7');
  const [jours, setJours] = useState('20');
  const [compress, setCompress] = useState(true);
  const [delaycompress, setDelaycompress] = useState(true);
  const [dateext, setDateext] = useState(false);
  const [seuil, setSeuil] = useState('7');
  const id = useId();
  const r = lireNombre(rotate);
  const j = lireNombre(jours);
  const n = lireNombre(seuil);
  const valide = [r, j, n].every((x) => Number.isInteger(x) && x >= 0) && r <= 60 && j <= 120;
  const fichiers = valide ? simulerRotation('appli.log', j, { rotate: r, compress, delaycompress, dateext }) : [];
  const archives = fichiers.slice(1);
  // Âge (en jours révolus) de chaque archive au moment du find, juste après la rotation du jour
  const age = (jour: number) => j - jour;
  const trouves = archives.filter((f) => findMtimePlus(age(f.jour), n));
  const supprimes = valide ? Math.max(0, j - r) : 0;

  const caseACocher = (cle: string, libelle: string, val: boolean, set: (b: boolean) => void) => (
    <label htmlFor={`${id}-${cle}`}>
      <input id={`${id}-${cle}`} type="checkbox" checked={val} onChange={(e) => set(e.target.checked)} /> <code>{libelle}</code>
    </label>
  );

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔄 Simulateur : rotation quotidienne avec logrotate
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <label htmlFor={`${id}-r`}>
            <code>rotate</code>
          </label>
          <input id={`${id}-r`} type="text" inputMode="numeric" size={3} value={rotate} onChange={(e) => setRotate(e.target.value)} />
          <label htmlFor={`${id}-j`}>après</label>
          <input id={`${id}-j`} type="text" inputMode="numeric" size={3} value={jours} onChange={(e) => setJours(e.target.value)} />
          <span>jours (une rotation par jour, des lignes écrites chaque jour)</span>
        </div>
        <div className="outil-ligne">
          {caseACocher('c', 'compress', compress, setCompress)}
          {caseACocher('d', 'delaycompress', delaycompress, setDelaycompress)}
          {caseACocher('e', 'dateext', dateext, setDateext)}
        </div>
        <div aria-live="polite">
          {valide ? (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Archives présentes</dt>
                  <dd>{archives.length}</dd>
                </div>
                <div>
                  <dt>Plus ancien contenu conservé</dt>
                  <dd>{archives.length ? `jour ${archives.at(-1)!.jour} (${age(archives.at(-1)!.jour)} j)` : '—'}</dd>
                </div>
                <div className={supprimes > 0 ? 'depasse' : ''}>
                  <dt>Jours de journaux supprimés par logrotate</dt>
                  <dd>{supprimes}</dd>
                </div>
              </dl>
              <table className="outil-table">
                <caption>Contenu du répertoire après la rotation du jour {j}</caption>
                <thead>
                  <tr>
                    <th scope="col">Fichier</th>
                    <th scope="col">Contenu</th>
                    <th scope="col">
                      Trouvé par <code>find -mtime +{n}</code> ?
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {fichiers.map((f, i) => (
                    <tr key={f.nom}>
                      <th scope="row">
                        <code>{f.nom}</code>
                      </th>
                      <td>{i === 0 ? 'fichier courant (vide)' : `jour ${f.jour}`}</td>
                      <td>{i === 0 ? '—' : findMtimePlus(age(f.jour), n) ? '✅ oui' : 'non'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="outil-ligne">
                <label htmlFor={`${id}-n`}>
                  Archivage par <code>find -mtime +n</code>, n =
                </label>
                <input id={`${id}-n`} type="text" inputMode="numeric" size={3} value={seuil} onChange={(e) => setSeuil(e.target.value)} />
              </div>
              <p className={trouves.length ? 'retour juste' : 'retour faux'}>
                {trouves.length
                  ? `${trouves.length} archive(s) seraient copiées avant suppression.`
                  : `Aucune archive n’a plus de ${n} jours révolus : le find ne copie jamais rien, et logrotate supprime les journaux sans qu’ils aient été archivés.`}
              </p>
            </>
          ) : (
            <p className="retour faux">Nombres entiers positifs ; rotate jusqu’à 60, jusqu’à 120 jours.</p>
          )}
        </div>
        <p className="outil-note">
          Modèle simplifié : l’âge d’une archive est compté depuis l’écriture de son contenu, et le <code>find</code>{' '}
          tourne juste après la rotation. <code>find -mtime +n</code> arrondit l’âge à des jours entiers et ne retient
          que ce qui dépasse strictement n. La simulation reproduit le résultat de logrotate 3.21 sur le cas du livre
          (rotate 3, cinq rotations).
        </p>
      </div>
    </section>
  );
}
