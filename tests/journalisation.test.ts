// Vérifie les analyses du chapitre 14 et chaque valeur chiffrée citée dans ses pages.
// Lancer : npm test (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FACILITIES,
  PYTHON_VERS_SYSLOG,
  SEVERITES,
  ageMaxArchive,
  analyserLigneSyslog,
  decalageParisH,
  decomposerPri,
  detecterSensibles,
  findMtimePlus,
  heureParis,
  luhnValide,
  pri,
  probabiliteCollision,
  selecteurRetient,
  simulerRotation,
  tronquerIPv4,
} from '../src/lib/journalisation.ts';

test('priorité syslog (RFC 5424) : exemples de la page 1, vérifiés avec logger', () => {
  assert.equal(SEVERITES.length, 8);
  assert.equal(FACILITIES.length, 24);
  assert.equal(FACILITIES[16].motCle, 'local0');
  assert.equal(FACILITIES[10].motCle, 'authpriv');
  assert.equal(pri(16, 3), 131); // local0.err
  assert.equal(pri(4, 5), 37); // auth.notice
  assert.equal(pri(0, 0), 0);
  assert.equal(pri(23, 7), 191);
  assert.deepEqual(decomposerPri(131), { facility: 16, severite: 3 });
  assert.deepEqual(decomposerPri(86), { facility: 10, severite: 6 }); // authpriv.info
  assert.deepEqual(decomposerPri(30), { facility: 3, severite: 6 }); // daemon.info
  assert.throws(() => pri(24, 0), RangeError);
  assert.throws(() => decomposerPri(192), RangeError);
});

test('sélecteur rsyslog : ce niveau et les plus graves', () => {
  assert.equal(selecteurRetient(4, 3), true); // local0.warning retient err
  assert.equal(selecteurRetient(4, 4), true);
  assert.equal(selecteurRetient(4, 6), false);
});

test('analyse de trames syslog', () => {
  const a = analyserLigneSyslog('<131>1 2026-12-07T11:53:26.569473+00:00 web01.exemple.fr commandes - - -  Connexion à la base impossible');
  assert.ok(a);
  assert.equal(a.format, 'RFC 5424');
  assert.equal(a.facility, 16);
  assert.equal(a.severite, 3);
  assert.equal(a.application, 'commandes');
  assert.equal(a.message.trim(), 'Connexion à la base impossible');
  assert.deepEqual(a.manques, []);
  // Trame produite par logger (util-linux), avec données structurées
  const l = analyserLigneSyslog('<131>1 2026-12-09T21:03:50.993237+00:00 vm commandes - - [timeQuality tzKnown="1" isSynced="0"] Connexion');
  assert.equal(l?.message, 'Connexion');
  const b = analyserLigneSyslog('<37>Dec  7 11:53:26 web01.exemple.fr sshd: Accepted publickey for alice from 192.0.2.10 port 50122 ssh2');
  assert.ok(b);
  assert.equal(b.format, 'RFC 3164');
  assert.equal(b.facility, 4);
  assert.equal(b.severite, 5);
  assert.equal(b.application, 'sshd');
  assert.deepEqual(b.manques, ['année', 'fuseau horaire', 'fraction de seconde']);
  const c = analyserLigneSyslog('<38>Dec  7 11:53:26 web01 sshd[1234]: Accepted');
  assert.equal(c?.application, 'sshd');
  assert.deepEqual(analyserLigneSyslog('<14>1 2026-12-07T11:53:26 h a - - - m')?.manques, ['fuseau horaire']);
  assert.equal(analyserLigneSyslog('pas une trame'), null);
  assert.equal(analyserLigneSyslog('<200>1 2026-12-07T11:53:26Z h a - - - m'), null);
});

test('Python logging → syslog (priority_map, Python 3.13)', () => {
  assert.deepEqual(PYTHON_VERS_SYSLOG, { DEBUG: 7, INFO: 6, WARNING: 4, ERROR: 3, CRITICAL: 2 });
});

test("ce qu'il ne faut jamais journaliser", () => {
  const types = (l: string) => detecterSensibles(l).map((d) => d.type);
  assert.deepEqual(types('Connexion de alice@exemple.fr mdp=hunter2 ok=True'), ['Mot de passe', 'Adresse électronique']);
  assert.deepEqual(types('GET /reinit?token=8f2a9c1e77b0 HTTP/1.1 from 192.0.2.10'), [
    "Jeton ou clé dans un paramètre (URL, champ)",
    'Adresse IP',
  ]);
  assert.deepEqual(types('Authorization: Bearer abcdefghijklmnopqrstuvwxyz012345'), ["En-tête Authorization ou jeton d'accès"]);
  assert.ok(types('carte=4111 1111 1111 1111 refusée').includes('Numéro de carte bancaire'));
  assert.ok(!types('commande 4111111111111112 créée').includes('Numéro de carte bancaire')); // Luhn faux
  assert.deepEqual(types('{"log.level":"info","message":"Commande reçue","user.id":"29fcd43a5583fcebf298fd33c86be91e"}'), []);
  assert.equal(luhnValide('4111111111111111'), true);
  assert.equal(luhnValide('4111111111111112'), false);
  assert.equal(tronquerIPv4('192.0.2.10'), '192.0.2.0');
});

test('collisions de pseudonymes tronqués (page 3)', () => {
  // 10 millions de personnes : 48 bits (12 caractères hexadécimaux) ou 128 bits (32 caractères)
  const p48 = probabiliteCollision(1e7, 48);
  assert.ok(p48 > 0.16 && p48 < 0.17, String(p48)); // environ 16 %
  assert.ok(probabiliteCollision(1e7, 128) < 1e-24);
  // 1 million : moins de 0,2 %
  assert.ok(probabiliteCollision(1e6, 48) < 0.002);
});

test('rotation logrotate (page 4) : même résultat que logrotate 3.21, rotate 3, cinq rotations', () => {
  const f = simulerRotation('appli.log', 5, { rotate: 3, compress: true, delaycompress: true, dateext: false });
  assert.deepEqual(f.map((x) => x.nom), ['appli.log', 'appli.log.1', 'appli.log.2.gz', 'appli.log.3.gz']);
  assert.equal(f[3].jour, 3); // zcat appli.log.3.gz → « jour 3 »
  // Sans delaycompress, la plus récente est compressée aussi
  assert.equal(simulerRotation('a.log', 2, { rotate: 3, compress: true, delaycompress: false, dateext: false })[1].nom, 'a.log.1.gz');
  // dateext : l'archive porte la date de la rotation (le lendemain de son contenu)
  const d = simulerRotation('appli.log', 7, { rotate: 14, compress: true, delaycompress: true, dateext: true });
  assert.equal(d.length, 8);
  assert.equal(d[1].nom, 'appli.log-20261208');
  assert.equal(d[7].nom, 'appli.log-20261202.gz');
  // rotate 14 : au-delà de 14 jours, les plus anciens disparaissent
  assert.equal(simulerRotation('a.log', 30, { rotate: 14, compress: true, delaycompress: true, dateext: true }).length, 15);
});

test('piège de find -mtime (page 4), vérifié avec GNU find', () => {
  // Archives datées de 1 à 7 jours : find -mtime +7 ne trouve rien
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].filter((n) => findMtimePlus(n, 7)), []);
  assert.equal(findMtimePlus(8, 7), true);
  assert.equal(findMtimePlus(7.9, 7), false);
  assert.equal(findMtimePlus(7, 6), true);
  // Exercice : rotate 7 et -mtime +30 ne se rencontrent jamais
  assert.equal(findMtimePlus(7, 30), false);
});

test('changement d\'heure du 25 octobre 2026 (page 4), vérifié avec date', () => {
  assert.equal(heureParis('2026-10-25T00:30:00Z'), '25/10/2026 02:30:00');
  assert.equal(heureParis('2026-10-25T01:30:00Z'), '25/10/2026 02:30:00');
  assert.equal(decalageParisH('2026-10-25T00:30:00Z'), 2);
  assert.equal(decalageParisH('2026-10-25T01:30:00Z'), 1);
  assert.equal(heureParis('2026-12-07T10:30:00Z'), '07/12/2026 11:30:00');
});

test('simulateur de rotation (page 4) : âge des archives au moment du find', () => {
  // Modèle du composant : juste après la rotation du jour j, l'archive du jour d a j − d jours révolus
  const trouves = (rotate: number, jours: number, n: number) =>
    simulerRotation('a.log', jours, { rotate, compress: true, delaycompress: true, dateext: false })
      .slice(1)
      .filter((f) => findMtimePlus(jours - f.jour, n)).length;
  // rotate 7 : ni +7 ni +30 ne trouvent jamais rien, quel que soit le nombre de jours
  for (const jours of [7, 20, 60]) {
    assert.equal(trouves(7, jours, 7), 0);
    assert.equal(trouves(7, jours, 30), 0);
  }
  // Rétention locale plus longue que la période d'archivage (rotate 30) : le find trouve
  assert.equal(trouves(30, 60, 7), 22);
  // Les archives présentes n'ont jamais plus de « rotate » jours
  for (const r of [3, 7, 14]) {
    const f = simulerRotation('a.log', 40, { rotate: r, compress: true, delaycompress: true, dateext: false });
    assert.ok(Math.max(...f.slice(1).map((x) => 40 - x.jour)) <= ageMaxArchive(r));
  }
  // rotate 7 sur 20 jours : 13 jours de journaux supprimés
  assert.equal(20 - simulerRotation('a.log', 20, { rotate: 7, compress: true, delaycompress: true, dateext: false }).slice(1).length, 13);
});

test('valeurs diverses citées (pages 2 et 3)', () => {
  // journalctl -o json : __REALTIME_TIMESTAMP en microsecondes depuis 1970
  assert.equal(new Date(1796643956996559 / 1000).toISOString(), '2026-12-07T11:45:56.996Z');
  // ECS : event.duration en nanosecondes
  assert.equal(1_250_000 / 1e6, 1.25);
  // HMAC tronqué à 32 caractères hexadécimaux = 128 bits ; 12 caractères = 48 bits
  assert.equal(32 * 4, 128);
  assert.equal(12 * 4, 48);
  // journalctl -p warning retient les codes 0 à 4
  assert.deepEqual(SEVERITES.filter((s) => selecteurRetient(4, s.code)).map((s) => s.code), [0, 1, 2, 3, 4]);
});

test('exercices chiffrés des pages 1, 4 et 6', () => {
  // Page 1 : local5.warning
  assert.equal(FACILITIES[21].motCle, 'local5');
  assert.equal(pri(21, 4), 172);
  assert.deepEqual(decomposerPri(172), { facility: 21, severite: 4 });
  // Page 6 : rotate 7 et find -mtime +30 ne trouvent jamais rien
  for (const jours of [8, 31, 90]) {
    const f = simulerRotation('boutique.log', jours, { rotate: 7, compress: true, delaycompress: false, dateext: false });
    assert.equal(f.slice(1).filter((x) => findMtimePlus(jours - x.jour, 30)).length, 0);
  }
  // Page 4 : sans delaycompress, toutes les archives sont compressées
  const s = simulerRotation('a.log', 10, { rotate: 7, compress: true, delaycompress: false, dateext: false });
  assert.ok(s.slice(1).every((x) => x.compresse));
});
