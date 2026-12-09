import { useId, useState } from 'react';
import { detecterSensibles } from '@/lib/journalisation';

const EXEMPLES: { libelle: string; ligne: string }[] = [
  { libelle: 'Connexion', ligne: 'INFO boutique Connexion de alice@exemple.fr mdp=hunter2 ok=False' },
  { libelle: "Journal d'accès", ligne: '192.0.2.10 - - [07/Dec/2026:10:30:00 +0000] "GET /reinitialiser?token=8f2a9c1e77b04d1f HTTP/1.1" 200 512' },
  { libelle: 'Paiement en debug', ligne: 'DEBUG paiement requete={"carte": "4111 1111 1111 1111", "montant": 42.5} Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhbGljZSJ9.c2lnbmF0dXJlLWRlLXRlc3Q' },
  {
    libelle: 'Ligne corrigée',
    ligne: '{"@timestamp": "2026-12-07T11:43:57.219Z", "log.level": "info", "message": "Commande reçue", "user.id": "29fcd43a5583fcebf298fd33c86be91e", "montant": 42.5}',
  },
];

/** Repérer, dans une ligne de journal, ce qui n'a rien à y faire et les données personnelles. */
export default function InspecteurJournal() {
  const [ligne, setLigne] = useState(EXEMPLES[0].ligne);
  const id = useId();
  const detections = detecterSensibles(ligne);
  const interdits = detections.filter((d) => d.gravite === 'interdit');
  const personnelles = detections.filter((d) => d.gravite === 'donnee-personnelle');

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔍 Inspecteur : que contient cette ligne de journal ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Exemples de lignes">
          {EXEMPLES.map((e) => (
            <button key={e.libelle} type="button" className="outil-puce" aria-pressed={ligne === e.ligne} onClick={() => setLigne(e.ligne)}>
              {e.libelle}
            </button>
          ))}
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-l`}>Ligne de journal (modifiable)</label>
          <textarea id={`${id}-l`} rows={3} spellCheck={false} value={ligne} onChange={(e) => setLigne(e.target.value)} />
        </div>
        <div aria-live="polite">
          {detections.length === 0 ? (
            <p className="retour juste">
              Rien de repéré. L’outil ne voit que des motifs courants : une donnée sensible glissée dans un texte libre peut
              lui échapper.
            </p>
          ) : (
            <table className="outil-table">
              <caption>
                {interdits.length} valeur(s) à ne jamais journaliser, {personnelles.length} donnée(s) personnelle(s)
              </caption>
              <thead>
                <tr>
                  <th scope="col">Repéré</th>
                  <th scope="col">Extrait</th>
                  <th scope="col">Que faire</th>
                </tr>
              </thead>
              <tbody>
                {detections.map((d, i) => (
                  <tr key={i} className={d.gravite === 'interdit' ? 'maillon-faible' : ''}>
                    <th scope="row">
                      {d.gravite === 'interdit' ? '⛔ ' : '👤 '}
                      {d.type}
                    </th>
                    <td>
                      <code>{d.extrait.length > 40 ? `${d.extrait.slice(0, 40)}…` : d.extrait}</code>
                    </td>
                    <td>{d.conseil}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <p className="outil-note">
          ⛔ : n’a rien à faire dans un journal. 👤 : donnée personnelle, admise si elle sert la finalité du journal,
          avec une durée de conservation et des droits d’accès définis. Un numéro de carte n’est signalé que s’il passe
          le contrôle de Luhn, comme les vrais numéros. Ce filtre est un filet, pas une garantie : la vraie protection
          est de ne pas passer ces valeurs au journal.
        </p>
      </div>
    </section>
  );
}
