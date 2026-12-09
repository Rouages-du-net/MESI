import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { debitMoyenGbits, debitPointeGbits, goParHeure, volumeMensuelTo } from '@/lib/synthese';

interface Valeurs {
  abonnes: string;
  heures: string;
  debit: string;
  pointe: string;
}

const DEPART: Valeurs = { abonnes: '50000', heures: '4', debit: '1,5', pointe: '5' };

const CHAMPS: { cle: keyof Valeurs; libelle: string; unite: string }[] = [
  { cle: 'abonnes', libelle: 'Abonnés actifs', unite: '' },
  { cle: 'heures', libelle: 'Vidéo regardée par abonné et par mois', unite: 'h' },
  { cle: 'debit', libelle: "Débit d'un flux vidéo", unite: 'Mbit/s' },
  { cle: 'pointe', libelle: 'Part des abonnés connectés en même temps à la pointe du soir', unite: '%' },
];

/** Volume mensuel et débit de pointe d'une plateforme de vidéo : pourquoi un réseau de diffusion. */
export default function CalculateurDiffusionVideo() {
  const [v, setV] = useState<Valeurs>(DEPART);
  const [croissance, setCroissance] = useState(1);
  const id = useId();
  const n = (k: keyof Valeurs) => lireNombre(v[k]);
  const valide = (Object.keys(v) as (keyof Valeurs)[]).every((k) => n(k) >= 0) && n('pointe') <= 100;
  const abonnes = n('abonnes') * croissance;
  const go = goParHeure(n('debit'));
  const volume = volumeMensuelTo(abonnes, n('heures'), go);
  const moyen = debitMoyenGbits(volume);
  const pointe = debitPointeGbits(abonnes * (n('pointe') / 100), n('debit'));

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🎬 Calculateur : combien de vidéo faut-il diffuser ?
      </p>
      <div className="outil-corps">
        <table className="outil-table">
          <caption>Hypothèses</caption>
          <tbody>
            {CHAMPS.map((c) => (
              <tr key={c.cle}>
                <th scope="row">
                  <label htmlFor={`${id}-${c.cle}`}>{c.libelle}</label>
                </th>
                <td className="avec-unite">
                  <input
                    id={`${id}-${c.cle}`}
                    type="text"
                    inputMode="decimal"
                    value={v[c.cle]}
                    onChange={(e) => setV({ ...v, [c.cle]: e.target.value })}
                  />{' '}
                  {c.unite}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="outil-ligne" role="group" aria-label="Nombre d'abonnés">
          <span>Abonnés :</span>
          <button type="button" className="outil-puce" aria-pressed={croissance === 1} onClick={() => setCroissance(1)}>
            aujourd'hui
          </button>
          <button type="button" className="outil-puce" aria-pressed={croissance === 3} onClick={() => setCroissance(3)}>
            dans deux ans (× 3)
          </button>
        </div>
        <div aria-live="polite">
          {valide ? (
            <dl className="outil-resultats">
              <div>
                <dt>Volume d'une heure de vidéo</dt>
                <dd>{formatNombre(go, 3)} Go</dd>
              </div>
              <div>
                <dt>Volume diffusé par mois</dt>
                <dd>{formatNombre(volume, 0)} To</dd>
              </div>
              <div>
                <dt>Débit moyen sur 30 jours</dt>
                <dd>{formatNombre(moyen, 2)} Gbit/s</dd>
              </div>
              <div className={pointe > 1 ? 'depasse' : 'tenu'}>
                <dt>Débit à la pointe du soir</dt>
                <dd>{formatNombre(pointe, 2)} Gbit/s</dd>
              </div>
            </dl>
          ) : (
            <p className="retour faux">Saisissez des nombres positifs, et une part de 0 à 100 %.</p>
          )}
        </div>
        <p className="outil-note">
          Un serveur relié par un lien de 1 Gbit/s sert au plus environ 660 flux de 1,5 Mbit/s, avant
          même de compter la lecture des disques. Le débit moyen est trompeur : c'est la pointe du soir
          qui dimensionne la diffusion.
        </p>
      </div>
    </section>
  );
}
