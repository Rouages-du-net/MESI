import { useId, useState } from 'react';
import { ELEMENTS, arretes, touches } from '@/lib/operations';
import { Outil } from './commun';

/** Ce qui dépend d'un élément, et ce qui s'arrête vraiment. */
export default function AnalyseImpact() {
  const id = useId();
  const [e, setE] = useState('Hôte hv-01');
  const t = touches(e);
  const a = arretes(e);
  return (
    <Outil titre="🕸️ Que se passe-t-il si on l’arrête ?">
      <div className="outil-ligne">
        <label htmlFor={id}>Élément arrêté</label>
        <select id={id} value={e} onChange={(x) => setE(x.target.value)}>
          {ELEMENTS.map((x) => <option key={x}>{x}</option>)}
        </select>
      </div>
      <div aria-live="polite">
        {t.length === 0 ? <p>Rien n’en dépend dans la CMDB.</p> : (
          <table className="outil-table">
            <caption>{t.length} élément{t.length > 1 ? 's' : ''} touché{t.length > 1 ? 's' : ''}, {a.length} arrêté{a.length > 1 ? 's' : ''}</caption>
            <thead><tr><th scope="col">Élément</th><th scope="col">Effet</th></tr></thead>
            <tbody>
              {t.map((x) => <tr key={x}><th scope="row">{x}</th><td>{a.includes(x) ? '❌ arrêté' : '⚠️ sans secours, mais en marche'}</td></tr>)}
            </tbody>
          </table>
        )}
      </div>
    </Outil>
  );
}
