import { useId, useState } from 'react';
import {
  DATE_REX_FIL_ROUGE,
  EXEMPLES_ACTIONS,
  TYPES_ACTION,
  evaluerAction,
  type ActionCorrective,
  type Niveau,
  type TypeAction,
} from '@/lib/retex';

const SYMBOLES: Record<Niveau, string> = { ok: '✅', attention: '⚠️', ko: '❌' };

/** Évalue une action issue d'un REX : précise, portée, datée, vérifiable, et de quel type. */
export default function EvaluateurAction() {
  const [action, setAction] = useState<ActionCorrective>(EXEMPLES_ACTIONS[1].action);
  const id = useId();
  const maj = (k: keyof ActionCorrective) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setAction({ ...action, [k]: e.target.value });

  const criteres = evaluerAction(action, DATE_REX_FIL_ROUGE);
  const ok = criteres.filter((c) => c.niveau === 'ok').length;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🛠️ Évaluateur : cette action changera-t-elle quelque chose ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Exemples">
          {EXEMPLES_ACTIONS.map((x) => (
            <button key={x.libelle} type="button" className="outil-puce" aria-pressed={x.action === action} onClick={() => setAction(x.action)}>
              {x.libelle}
            </button>
          ))}
        </div>

        <div className="outil-curseur">
          <label htmlFor={`${id}-libelle`}>Action</label>
          <textarea id={`${id}-libelle`} rows={2} value={action.libelle} onChange={maj('libelle')} />
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-type`}>Type</label>
          <select id={`${id}-type`} value={action.type} onChange={maj('type')}>
            {(Object.keys(TYPES_ACTION) as TypeAction[]).map((t) => (
              <option key={t} value={t}>
                {TYPES_ACTION[t].libelle}
              </option>
            ))}
          </select>
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-resp`}>Responsable</label>
          <input id={`${id}-resp`} type="text" size={28} value={action.responsable} onChange={maj('responsable')} />
          <label htmlFor={`${id}-ech`}>Échéance (AAAA-MM-JJ)</label>
          <input id={`${id}-ech`} type="text" size={11} value={action.echeance} onChange={maj('echeance')} placeholder="2026-03-13" />
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-verif`}>Critère de vérification</label>
          <input id={`${id}-verif`} type="text" value={action.verification} onChange={maj('verification')} />
        </div>

        <div aria-live="polite">
          <table className="outil-table">
            <caption>
              Retour : {ok} critère{ok > 1 ? 's' : ''} sur {criteres.length} satisfait{ok > 1 ? 's' : ''} (REX du mercredi
              18 février 2026)
            </caption>
            <tbody>
              {criteres.map((c) => (
                <tr key={c.cle} className={c.niveau === 'ko' ? 'maillon-faible' : undefined}>
                  <th scope="row">
                    {SYMBOLES[c.niveau]} {c.libelle}
                  </th>
                  <td>{c.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="outil-note">
          L’analyse du texte est volontairement simple (mots vagues, responsable collectif,
          critère qui vérifie l’effet) : elle aide à relire, elle ne remplace pas la discussion en
          réunion. Échelle d’efficacité : supprimer le risque et garde-fou technique (forte),
          détecter plus tôt et limiter l’impact (moyenne à forte), procédure (moyenne),
          sensibilisation (faible si elle est seule).
        </p>
      </div>
    </section>
  );
}
