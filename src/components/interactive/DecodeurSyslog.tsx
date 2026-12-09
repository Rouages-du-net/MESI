import { useId, useState } from 'react';
import { FACILITIES, SEVERITES, analyserLigneSyslog, pri } from '@/lib/journalisation';

const EXEMPLES = [
  '<131>1 2026-12-07T11:53:26.569473+00:00 web01.exemple.fr commandes - - -  Connexion à la base impossible',
  '<37>Dec  7 11:53:26 web01.exemple.fr sshd: Accepted publickey for alice from 192.0.2.10 port 50122 ssh2',
  '<85>1 2026-12-07T12:01:02.004+01:00 adm01 sudo 4312 - - alice : TTY=pts/0 ; COMMAND=/usr/bin/systemctl restart nginx',
];

/** Composer une priorité syslog, ou décoder une trame RFC 5424 ou RFC 3164. */
export default function DecodeurSyslog() {
  const [facility, setFacility] = useState(16);
  const [severite, setSeverite] = useState(3);
  const [ligne, setLigne] = useState(EXEMPLES[1]);
  const id = useId();
  const p = pri(facility, severite);
  const a = analyserLigneSyslog(ligne);
  const fac = (c: number) => FACILITIES[c];
  const sev = (c: number) => SEVERITES[c];

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🏷️ Décodeur : priorité et trames syslog
      </p>
      <div className="outil-corps">
        <p className="outil-sous-titre">Composer une priorité</p>
        <div className="outil-ligne">
          <label htmlFor={`${id}-f`}>Facility</label>
          <select id={`${id}-f`} value={facility} onChange={(e) => setFacility(Number(e.target.value))}>
            {FACILITIES.map((f) => (
              <option key={f.code} value={f.code}>
                {f.code} – {f.motCle} ({f.description})
              </option>
            ))}
          </select>
          <label htmlFor={`${id}-s`}>sévérité</label>
          <select id={`${id}-s`} value={severite} onChange={(e) => setSeverite(Number(e.target.value))}>
            {SEVERITES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} – {s.motCle} ({s.description})
              </option>
            ))}
          </select>
        </div>
        <dl className="outil-resultats" aria-live="polite">
          <div>
            <dt>PRI = {facility} × 8 + {severite}</dt>
            <dd>&lt;{p}&gt;</dd>
          </div>
          <div>
            <dt>Sélecteur rsyslog</dt>
            <dd>
              <code>
                {fac(facility).motCle}.{sev(severite).motCle}
              </code>
            </dd>
          </div>
          <div>
            <dt>Ce sélecteur retient aussi</dt>
            <dd>{severite === 0 ? '—' : SEVERITES.slice(0, severite).map((s) => s.motCle).join(', ')}</dd>
          </div>
        </dl>

        <p className="outil-sous-titre">Décoder une trame</p>
        <div className="outil-ligne" role="group" aria-label="Exemples de trames">
          {EXEMPLES.map((e, i) => (
            <button key={e} type="button" className="outil-puce" aria-pressed={ligne === e} onClick={() => setLigne(e)}>
              Exemple {i + 1}
            </button>
          ))}
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-l`}>Trame syslog (avec sa priorité entre chevrons)</label>
          <textarea id={`${id}-l`} rows={3} spellCheck={false} value={ligne} onChange={(e) => setLigne(e.target.value)} />
        </div>
        <div aria-live="polite">
          {a ? (
            <>
              <table className="outil-table">
                <caption className="sr-only">Champs de la trame</caption>
                <tbody>
                  <tr>
                    <th scope="row">Format</th>
                    <td>{a.format}</td>
                  </tr>
                  <tr>
                    <th scope="row">Priorité</th>
                    <td>
                      {a.pri} = {a.facility} × 8 + {a.severite} → <code>{fac(a.facility).motCle}.{sev(a.severite).motCle}</code> (
                      {sev(a.severite).description})
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Horodatage</th>
                    <td>
                      <code>{a.horodatage}</code>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Machine</th>
                    <td>{a.machine}</td>
                  </tr>
                  <tr>
                    <th scope="row">Application</th>
                    <td>{a.application}</td>
                  </tr>
                  <tr>
                    <th scope="row">Message</th>
                    <td>{a.message.trim()}</td>
                  </tr>
                </tbody>
              </table>
              {a.manques.length > 0 ? (
                <p className="retour faux">
                  Il manque à cet horodatage : {a.manques.join(', ')}. La ligne se corrèle mal avec celles d’autres machines.
                </p>
              ) : (
                <p className="retour juste">Horodatage complet : date, heure, fraction de seconde et décalage par rapport à UTC.</p>
              )}
            </>
          ) : (
            <p className="retour faux">
              Trame non reconnue : elle doit commencer par la priorité entre chevrons, suivie de « 1 » et d’un horodatage
              (RFC 5424) ou d’une date du type « Dec  7 11:53:26 » (RFC 3164).
            </p>
          )}
        </div>
        <p className="outil-note">
          Les facilities 16 à 23 (local0 à local7) sont libres : attribuez-les à vos applications et notez
          l’attribution dans la documentation d’exploitation.
        </p>
      </div>
    </section>
  );
}
