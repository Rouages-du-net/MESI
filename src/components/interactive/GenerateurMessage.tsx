import { useId, useState } from 'react';
import { genererMessage, nombreDefauts, type ChampsMessage } from '@/lib/communication';
import { ListeConstats } from './RelecteurMessage';

const FIL_ROUGE: ChampsMessage = {
  type: 'debut',
  service: 'le portail client',
  etat: 'inaccessible',
  detail: 'les pages affichent une erreur 502',
  debut: '10:30',
  perimetre: 'tous les utilisateurs sont concernés',
  envoi: '11:15',
  precedent: '10:45',
  changement: 'un redémarrage a rétabli le service quelques minutes, sans succès durable.',
  cause: 'inconnue',
  causeTexte: '',
  donnees: '',
  contournement: 'les commandes urgentes peuvent être passées par téléphone au 01 00 00 00 00 (numéro fictif)',
  heure: '11:15',
  fuseau: '',
  signature: 'Le support TechCorp',
};

const PRESSE: ChampsMessage = {
  ...FIL_ROUGE,
  etat: 'down',
  detail: 'le pool JDBC est saturé',
  perimetre: '',
  cause: 'identifiee',
  causeTexte: "c'est sûrement la faute de notre hébergeur",
  contournement: '',
  heure: "ce sera réglé d'ici 20 min",
};

const TYPES: { cle: ChampsMessage['type']; libelle: string }[] = [
  { cle: 'debut', libelle: 'Début d’incident' },
  { cle: 'mise-a-jour', libelle: 'Mise à jour' },
  { cle: 'fin', libelle: 'Rétablissement' },
];

/** Heure proposée en changeant de type : prochains points et rétablissement du fil rouge. */
const HEURES: Record<ChampsMessage['type'], string> = { debut: '11:15', 'mise-a-jour': '11:45', fin: '11:45' };

type CleTexte = Exclude<keyof ChampsMessage, 'type' | 'cause'>;

/** Compose un message d'incident à partir de champs et signale ce qui manque ou ce qui est à éviter. */
export default function GenerateurMessage() {
  const [c, setC] = useState<ChampsMessage>(FIL_ROUGE);
  const [fuseaux, setFuseaux] = useState(false);
  const id = useId();
  const maj = (k: CleTexte) => (e: React.ChangeEvent<HTMLInputElement>) => setC({ ...c, [k]: e.target.value });
  const champ = (k: CleTexte, libelle: string, taille = 40) => (
    <div className="outil-ligne">
      <label htmlFor={`${id}-${k}`}>{libelle}</label>
      <input id={`${id}-${k}`} type="text" size={taille} value={c[k] ?? ''} onChange={maj(k)} />
    </div>
  );
  const m = genererMessage(c, { plusieursFuseaux: fuseaux });
  const nd = nombreDefauts(m.constats);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        ✉️ Générateur : un message d’incident à partir de ses éléments
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Exemples">
          <button type="button" className="outil-puce" aria-pressed={c === FIL_ROUGE} onClick={() => setC(FIL_ROUGE)}>
            Fil rouge
          </button>
          <button type="button" className="outil-puce" aria-pressed={c === PRESSE} onClick={() => setC(PRESSE)}>
            Rédigé dans la précipitation
          </button>
        </div>
        <div className="outil-ligne" role="group" aria-label="Type de message">
          {TYPES.map((t) => (
            <button key={t.cle} type="button" className="outil-puce" aria-pressed={c.type === t.cle} onClick={() => setC({ ...c, type: t.cle, heure: HEURES[t.cle] })}>
              {t.libelle}
            </button>
          ))}
        </div>
        {champ('service', 'Service, avec son article')}
        {c.type !== 'fin' && champ('etat', 'État vu par l’utilisateur', 20)}
        {c.type !== 'fin' && champ('detail', 'Précision sur l’effet')}
        {champ('debut', 'Début de l’impact', 6)}
        {c.type === 'debut' && champ('perimetre', 'Qui est concerné')}
        {c.type === 'mise-a-jour' && champ('envoi', 'Heure de ce message', 6)}
        {c.type === 'mise-a-jour' && champ('precedent', 'Heure du message précédent', 6)}
        {c.type === 'mise-a-jour' && champ('changement', 'Ce qui a changé depuis')}
        <fieldset className="outil-ligne">
          <legend>Cause</legend>
          {(
            [
              ['inconnue', 'pas encore identifiée'],
              ['piste', 'une piste est à l’étude'],
              ['identifiee', 'identifiée'],
            ] as const
          ).map(([v, l]) => (
            <label key={v}>
              <input type="radio" name={`${id}-cause`} checked={c.cause === v} onChange={() => setC({ ...c, cause: v })} /> {l}
            </label>
          ))}
        </fieldset>
        {c.cause !== 'inconnue' && champ('causeTexte', 'Cause ou piste, en termes simples')}
        {champ('donnees', 'Données et opérations déjà faites (vérifié)')}
        {c.type !== 'fin' && champ('contournement', 'Contournement (« En attendant, … »)')}
        {champ('heure', c.type === 'fin' ? 'Heure du rétablissement' : 'Prochaine information à', 12)}
        {champ('fuseau', 'Fuseau horaire (facultatif)', 16)}
        {champ('signature', 'Signature', 24)}
        <label>
          <input type="checkbox" checked={fuseaux} onChange={(e) => setFuseaux(e.target.checked)} /> Public réparti sur plusieurs fuseaux horaires
        </label>

        <pre className="message-genere" tabIndex={0} aria-label="Message composé">
          {m.texte}
        </pre>
        <div aria-live="polite">
          {m.constats.length > 0 && (
            <p className={nd > 0 ? 'retour faux' : 'retour juste'}>
              {nd} défaut{nd > 1 ? 's' : ''}, {m.constats.length - nd} point{m.constats.length - nd > 1 ? 's' : ''} à vérifier.
            </p>
          )}
          <ListeConstats constats={m.constats} />
        </div>
        <p className="outil-note">
          Le générateur suppose un sujet au singulier (« le portail client est… »). Il assemble des phrases ; le
          contenu reste à valider par le responsable de l’incident (les faits) et, pour un P1, par la direction.
        </p>
      </div>
    </section>
  );
}
