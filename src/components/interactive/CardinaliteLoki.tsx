import { useId, useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { fluxMaximum, verdictCardinalite } from '@/lib/centralisation';

interface Candidate {
  nom: string;
  valeurs: number;
  exemple: string;
}

const CANDIDATES: Candidate[] = [
  { nom: 'service_name', valeurs: 8, exemple: 'commandes, panier, produits…' },
  { nom: 'env', valeurs: 3, exemple: 'production, préproduction, test' },
  { nom: 'level', valeurs: 5, exemple: 'debug, info, warning, error, critical' },
  { nom: 'host', valeurs: 40, exemple: 'web01 … web40' },
  { nom: 'status_code', valeurs: 40, exemple: '200, 201, 404, 500… (codes observés)' },
  { nom: 'url_path', valeurs: 20_000, exemple: '/api/commandes/18342, /api/commandes/18343…' },
  { nom: 'user_id', valeurs: 50_000, exemple: 'un identifiant par client actif' },
  { nom: 'trace_id', valeurs: 10_000_000, exemple: 'un identifiant par requête' },
];

const LIBELLES = {
  sain: '✅ Raisonnable',
  'a-surveiller': '⚠️ À surveiller',
  dangereux: '❌ Dangereux pour Loki',
};

/** Choisir les étiquettes d'un flux Loki et voir combien de flux elles peuvent créer. */
export default function CardinaliteLoki() {
  const [choix, setChoix] = useState<string[]>(['service_name', 'env', 'level']);
  const id = useId();
  const retenues = CANDIDATES.filter((c) => choix.includes(c.nom));
  const flux = fluxMaximum(retenues);
  const verdict = verdictCardinalite(flux);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🏷️ Simulateur : combien de flux créent vos étiquettes Loki ?
      </p>
      <div className="outil-corps">
        <fieldset>
          <legend>Champs promus en étiquettes (cochez)</legend>
          <ul className="selection-liste">
            {CANDIDATES.map((c) => (
              <li key={c.nom}>
                <label>
                  <input
                    type="checkbox"
                    checked={choix.includes(c.nom)}
                    onChange={(e) => setChoix(e.target.checked ? [...choix, c.nom] : choix.filter((x) => x !== c.nom))}
                  />{' '}
                  <code>{c.nom}</code> : {formatNombre(c.valeurs, 0)} valeurs ({c.exemple})
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <dl className="outil-resultats" aria-live="polite">
          <div>
            <dt>Nombre maximal de flux</dt>
            <dd>{flux >= 1e9 ? `${formatNombre(flux, 0)} (plus d’un milliard)` : formatNombre(flux, 0)}</dd>
          </div>
          <div className={verdict === 'sain' ? 'tenu' : 'depasse'}>
            <dt>Verdict</dt>
            <dd>{LIBELLES[verdict]}</dd>
          </div>
        </dl>
        <p className="outil-note">
          Chaque combinaison de valeurs d’étiquettes crée un flux distinct, avec son propre index et
          ses propres blocs : le nombre de flux est au plus le produit des nombres de valeurs. Les
          seuils affichés sont des ordres de grandeur indicatifs. Un identifiant (trace, utilisateur,
          chemin avec identifiant) reste dans la ligne : on le filtre à la lecture avec{' '}
          <code>| json</code> ou <code>|=</code>.
        </p>
      </div>
    </section>
  );
}
