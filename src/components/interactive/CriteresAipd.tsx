import { useId, useState } from 'react';
import { CRITERES_AIPD, PROJETS_AIPD, avisAipd, type CritereAipd } from '@/lib/rgpd';

const AVIS = {
  requise: { classe: 'faux', texte: 'AIPD obligatoire : ce type de traitement figure dans la liste de la CNIL.' },
  recommandee: { classe: 'faux', texte: 'AIPD à mener : deux critères ou plus font présumer un risque élevé.' },
  'a-documenter': { classe: 'juste', texte: 'Pas d’AIPD à première vue : notez par écrit pourquoi, et revoyez la réponse si le projet change.' },
} as const;

/** Faut-il une analyse d'impact ? Liste de la CNIL, puis décompte des critères du Comité européen. */
export default function CriteresAipd() {
  const [projet, setProjet] = useState<string | null>(null);
  const [criteres, setCriteres] = useState<CritereAipd[]>([]);
  const [liste, setListe] = useState(false);
  const id = useId();
  const avis = AVIS[avisAipd(criteres.length, liste)];
  const commentaire = PROJETS_AIPD.find((p) => p.cle === projet)?.commentaire;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        ⚖️ Faut-il une analyse d’impact ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Exemples de projets">
          {PROJETS_AIPD.map((p) => (
            <button
              key={p.cle}
              type="button"
              className="outil-puce"
              aria-pressed={projet === p.cle}
              onClick={() => {
                setProjet(p.cle);
                setCriteres(p.criteres);
                setListe(p.listeCnil);
              }}
            >
              {p.libelle}
            </button>
          ))}
        </div>
        <fieldset className="outil-ligne">
          <legend>Liste de la CNIL</legend>
          <label>
            <input
              type="checkbox"
              checked={liste}
              onChange={(e) => {
                setListe(e.target.checked);
                setProjet(null);
              }}
            />{' '}
            Le traitement y figure (délibération n° 2018-327)
          </label>
        </fieldset>
        <fieldset className="outil-ligne">
          <legend>Critères du Comité européen</legend>
          {CRITERES_AIPD.map((c) => (
            <label key={c.cle}>
              <input
                type="checkbox"
                checked={criteres.includes(c.cle)}
                onChange={(e) => {
                  setCriteres(e.target.checked ? [...criteres, c.cle] : criteres.filter((x) => x !== c.cle));
                  setProjet(null);
                }}
              />{' '}
              {c.libelle}
            </label>
          ))}
        </fieldset>
        <div aria-live="polite">
          <p className={`retour ${avis.classe}`}>
            {criteres.length} critère{criteres.length > 1 ? 's' : ''} sur {CRITERES_AIPD.length}. {avis.texte}
          </p>
          {commentaire && <p>{commentaire}</p>}
        </div>
        <p className="outil-note">
          Les trois cas de l’article 35.3 imposent aussi une AIPD. Un seul critère peut suffire si le risque est élevé : la
          décision revient au responsable du traitement, après avis du délégué.
        </p>
      </div>
    </section>
  );
}
