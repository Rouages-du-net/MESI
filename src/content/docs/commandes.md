---
title: "Commandes de diagnostic"
description: "Treize situations courantes sur un serveur Linux : les commandes, ce qu’il faut regarder et le piège à éviter."
editUrl: https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information/edit/main/parties/annexe-b-commandes.md
---

<!-- Page importée du livre par scripts/importer-annexes.mjs : à corriger dans le livre (parties/annexe-b-commandes.md). -->

Une section par question, pour un serveur Linux avec systemd (Debian, Ubuntu, Red Hat et dérivés). Chaque section donne les commandes, **ce qu'il faut regarder** et **le piège** à éviter.

Ces commandes **observent sans rien modifier**. Plusieurs demandent les droits d'administration (`sudo`) pour tout montrer. Remplacez `appli` par le nom de votre service et `www.exemple.fr` par votre adresse. Pour réparer, suivez les chapitres indiqués : le [chapitre 6](/02-operations-de-maintenance/06-maintenance-corrective/01-deux-temps/) explique comment dépanner sans aggraver.

## Par où commencer ?

```bash
# à noter : c'est le début de votre chronologie
date -u
# depuis quand, et sous quelle charge ?
uptime
# services en échec
systemctl --failed
# disques pleins
df -h ; df -i
# mémoire
free -h
journalctl -p err --since "1 hour ago" --no-pager | tail -n 30
```

**À regarder** : une durée de fonctionnement très courte signale un redémarrage que personne n'a annoncé.

**Le piège** : redémarrer d'abord, chercher ensuite. Le redémarrage efface une partie des indices. Copiez ces sorties dans le ticket avant d'agir ([chapitre 17](/05-gestion-incidents/17-cycle-de-vie-incident/01-vocabulaire/)).

## Qu'est-ce qui a changé ?

```bash
# redémarrages et arrêts
last -x reboot shutdown | head
# paquets (Debian, Ubuntu)
zgrep -h " install \| upgrade " /var/log/dpkg.log* | sort | tail -n 20
# paquets (Red Hat et dérivés)
dnf history | head
# configuration modifiée depuis 2 jours
find /etc -xdev -type f -mtime -2 -printf "%TF %TR %p\n" | sort
```

**À regarder** : ce qui a changé juste avant le premier symptôme, et non avant l'alerte.

**Le piège** : ne regarder que le serveur. Le changement est souvent ailleurs : déploiement de l'application, pare-feu, DNS, fournisseur. Consultez aussi le calendrier des changements ([chapitre 7](/02-operations-de-maintenance/07-changements-et-configurations/01-changer-sans-casser/)).

## Le service ne répond plus

```bash
# actif, arrêté, en échec ?
systemctl status appli --no-pager
# ce qu'il a dit avant de s'arrêter
journalctl -u appli -n 100 --no-pager
# combien de relances automatiques ?
systemctl show appli -p NRestarts
# quelqu'un écoute-t-il sur le port ?
ss -tlnp "sport = :443"
curl -sS -o /dev/null -w "%{http_code} en %{time_total} s\n" https://www.exemple.fr/
# configuration valide ? (selon le logiciel ; avec sudo)
nginx -t
```

**À regarder** : d'abord le service, puis le port, puis la réponse. Le premier qui manque indique où chercher.

**Le piège** : se contenter de `systemctl status`. Après plusieurs relances ratées, ses dernières lignes disent seulement « *Start request repeated too quickly* ». La vraie cause est plus haut dans le journal. Et un service « *active (running)* » peut très bien ne plus répondre ([chapitre 13](/04-supervision-journalisation/13-superviser/01-superviser-et-observer/)).

## Le disque est plein

```bash
# quel système de fichiers ?
df -h
# plus d'inodes, malgré l'espace libre ?
df -i
# le dossier le plus gros, puis on descend
du -xh --max-depth=1 /var | sort -h | tail
find /var -xdev -type f -size +500M -exec ls -lh {} +
# fichiers supprimés, mais encore ouverts
lsof -nP +L1
# place prise par les journaux de systemd
journalctl --disk-usage
```

**À regarder** : si `df` annonce bien plus d'espace occupé que `du`, cherchez un fichier supprimé qu'un programme tient encore ouvert. La place revient quand ce programme le ferme, le plus souvent à son redémarrage.

**Le piège** : « *No space left on device* » alors que `df -h` montre de la place. Il ne reste plus d'**inodes** : des milliers de petits fichiers les ont tous pris, et seul `df -i` le montre. Autre piège : `du` peut durer longtemps et charger un disque déjà lent ([chapitre 6](/02-operations-de-maintenance/06-maintenance-corrective/01-deux-temps/)).

## Le serveur est lent

```bash
# charge à comparer au nombre de cœurs
nproc ; uptime
# colonnes r, b, si, so, wa
vmstat 1 5
# moyenne depuis le lancement
ps -eo pid,user,pcpu,etime,comm --sort=-pcpu | head
# situation de l'instant
top -b -n 2 -d 1 | grep -A 10 PID | tail -n 10
# disques : r_await, w_await (paquet sysstat)
iostat -dxz 1 3
# part du temps passée à attendre
cat /proc/pressure/{cpu,memory,io}
```

**À regarder** : ce que les programmes attendent. Dans `vmstat`, `r` supérieur au nombre de cœurs : le processeur. `wa` ou `b` élevés : le disque. `si` et `so` non nuls en continu : la mémoire manque.

**Le piège** : la première ligne de `vmstat` et le premier tableau d'`iostat` sont des moyennes depuis le démarrage : ignorez-les. De même, une charge élevée ne prouve pas que le processeur sature, car Linux y compte aussi les programmes bloqués sur le disque ([chapitre 13](/04-supervision-journalisation/13-superviser/01-superviser-et-observer/)).

## La mémoire est pleine

```bash
free -h
ps -eo pid,user,rss,pmem,etime,comm --sort=-rss | head
journalctl -k --since "24 hours ago" --no-pager | grep -iE "out of memory|oom-kill|killed process"
```

**À regarder** : la colonne `available`, pas `free`. Linux utilise la mémoire libre comme cache et la rend au besoin : peu de `free` est normal.

**Le piège** : un service qui s'arrête « sans raison ». Quand la mémoire manque, le noyau tue un programme, qui n'a pas le temps d'écrire dans son journal. La trace est dans celui du noyau ([chapitre 17](/05-gestion-incidents/17-cycle-de-vie-incident/01-vocabulaire/)).

## Le réseau ou le nom ne répond pas

```bash
# la machine a-t-elle une adresse ?
ip -br addr
# par où passe-t-on pour joindre cette adresse ?
ip route get 192.0.2.10
# le nom, vu par les programmes de ce serveur
getent hosts www.exemple.fr
# le nom, vu par le DNS (paquet bind9-dnsutils ou bind-utils)
dig +short www.exemple.fr
# le port répond-il ?
nc -zv -w 3 www.exemple.fr 443
curl -sS -o /dev/null -w "nom %{time_namelookup} connexion %{time_connect} tls %{time_appconnect} total %{time_total}\n" https://www.exemple.fr/
```

**À regarder** : la différence entre deux échecs. « *Connection refused* » : la machine répond, mais rien n'écoute sur ce port, ou un pare-feu refuse. Un **délai dépassé** : le paquet se perd, à cause d'un pare-feu silencieux, d'une route ou d'une machine éteinte. Dans `curl`, les temps s'additionnent : chaque valeur comprend les précédentes.

**Le piège** : conclure d'un `ping` sans réponse que le serveur est arrêté. Beaucoup de réseaux bloquent `ping`. Et si `getent` et `dig` ne donnent pas la même adresse, regardez `/etc/hosts` ([chapitre 22](/06-disponibilite-resilience/22-redondance-et-bascule/01-niveaux-de-redondance/)).

## Le certificat a-t-il expiré ?

```bash
openssl s_client -connect www.exemple.fr:443 -servername www.exemple.fr </dev/null 2>/dev/null \
  | openssl x509 -noout -subject -enddate -ext subjectAltName
openssl s_client -connect www.exemple.fr:443 -servername www.exemple.fr </dev/null 2>/dev/null \
  | openssl x509 -noout -checkend 2592000 && echo "valable encore 30 jours"
```

**À regarder** : la date de fin (`notAfter`) et la liste des noms couverts.

**Le piège** : vérifier le fichier sur le disque. Le certificat a pu être renouvelé sans que le service soit rechargé : ces commandes interrogent ce que le serveur **présente vraiment**. L'option `-servername` compte aussi : sans elle, un serveur qui héberge plusieurs sites peut présenter le certificat d'un autre ([chapitre 5](/02-operations-de-maintenance/05-maintenance-preventive/01-agir-avant/)).

## Qui s'est connecté ?

```bash
# en ce moment
who
# dernières connexions
last -n 20
# dernières tentatives ratées
sudo lastb -n 20
# commandes lancées avec sudo
journalctl _COMM=sudo --since today --no-pager
journalctl -u ssh -u sshd --since today --no-pager | grep -E "Accepted|Failed"
```

**À regarder** : une connexion réussie depuis une adresse ou à une heure inhabituelles. Des échecs en grand nombre sont courants sur un serveur exposé à Internet.

**Le piège** : se fier à ces seules traces après une intrusion. Un attaquant devenu administrateur peut les effacer : comparez avec les journaux **centralisés**. Et si vous soupçonnez une intrusion, prévenez la sécurité avant de continuer, pour préserver les preuves ([chapitres 17](/05-gestion-incidents/17-cycle-de-vie-incident/01-vocabulaire/) et [28](/07-conformite-accessibilite/28-tracabilite-et-audit/01-la-piste-d-audit/)).

## La tâche planifiée n'a pas tourné

```bash
# dernier et prochain passages
systemctl list-timers --all
systemctl show copie.service -p Result,ExecMainStatus,ExecMainStartTimestamp
journalctl -u copie.service -n 50 --no-pager
# tâches cron
crontab -l ; sudo ls /etc/cron.d /etc/cron.daily
journalctl -u cron -u crond --since yesterday --no-pager | tail
```

**À regarder** : `Result=success` et une date de début récente. Il faut les deux.

**Le piège** : `list-timers` dit que la tâche a été **lancée**, pas qu'elle a **réussi**. Cron est encore plus discret : il note le lancement, mais pas l'échec. Surveillez plutôt la date du dernier succès ([chapitre 11](/03-sauvegarde-continuite/11-tests-de-restauration/01-pourquoi-les-restaurations-echouent/)).

## L'horloge est-elle juste ?

```bash
# heure, fuseau, synchronisation
timedatectl
# écart mesuré (si chrony est installé)
chronyc tracking
```

**À regarder** : « *System clock synchronized: yes* », puis l'écart de la ligne « *System time* ».

**Le piège** : « *NTP service: active* » dit que le programme tourne, pas que l'heure est juste. Une horloge décalée fausse les journaux et peut faire refuser des certificats ou des connexions ([chapitre 14](/04-supervision-journalisation/14-journalisation/01-evenements-et-syslog/)).

## La base de données est bloquée (PostgreSQL)

```sql
-- Qui travaille, qui attend, et qui bloque qui ?
SELECT pid, usename, state, wait_event_type AS attend, pg_blocking_pids(pid) AS bloque_par,
       now() - query_start AS depuis, left(query, 50) AS requete
FROM pg_stat_activity
WHERE state <> 'idle' AND pid <> pg_backend_pid()
ORDER BY query_start;

-- Reste-t-il des connexions ?
SELECT count(*) AS connexions, current_setting('max_connections') AS maximum
FROM pg_stat_activity WHERE backend_type = 'client backend';
```

**À regarder** : une ligne dont `bloque_par` n'est pas vide attend un verrou. Remontez jusqu'à la session qui n'est bloquée par personne : c'est elle qu'il faut comprendre.

**Le piège** : accuser la requête qui attend. Le coupable est souvent une session « *idle in transaction* », qui a ouvert une transaction et ne fait plus rien ([chapitre 20](/05-gestion-incidents/20-retours-experience/01-culture-sans-reproche/)).

## Le matériel est-il en cause ?

```bash
# erreurs vues par le noyau
journalctl -k -p err --since "7 days ago" --no-pager | tail
# santé du disque (paquet smartmontools)
sudo smartctl -H -A /dev/sda
# RAID logiciel : [UU] sain, [U_] dégradé
cat /proc/mdstat
```

**À regarder** : des erreurs d'entrée-sortie répétées sur un même disque.

**Le piège** : croire sur parole un disque qui se déclare en bonne santé. Un disque peut tomber en panne sans prévenir. Sur une machine virtuelle, ces commandes n'apprennent rien : le matériel est chez l'hébergeur ([chapitres 5](/02-operations-de-maintenance/05-maintenance-preventive/01-agir-avant/) et [22](/06-disponibilite-resilience/22-redondance-et-bascule/01-niveaux-de-redondance/)).
