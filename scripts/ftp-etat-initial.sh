#!/usr/bin/env bash
# Prépare le premier envoi FTP : dépose un fichier d'état vide sur le serveur s'il n'y en a pas.
#
# FTP-Deploy-Action commence par télécharger .ftp-deploy-sync-state.json. S'il n'existe pas (premier
# envoi), o2switch coupe la connexion de données et l'action s'arrête : « Client is closed because
# read ECONNRESET (data socket) ». Avec un état vide, elle envoie tout, puis le remplace par le vrai.
# Un état déjà présent n'est jamais modifié ; aucune suppression sur le serveur.
#
# Variables : FTP_SERVER, FTP_USERNAME, FTP_PASSWORD, FTP_SERVER_DIR (facultatif), FTP_PORT (21).
set -euo pipefail

ETAT=.ftp-deploy-sync-state.json
# Dossier distant : celui de deploy.yml (« ./ » ou vide = racine du compte FTP)
DIR="${FTP_SERVER_DIR:-./}"
DIR="${DIR#./}"
if [ -n "$DIR" ]; then DIR="${DIR%/}/"; fi
# Chemin absolu : %2F, sinon curl le lit relatif au dossier de connexion
case "$DIR" in /*) DIR="%2F${DIR#/}" ;; esac
URL="ftp://${FTP_SERVER}:${FTP_PORT:-21}/${DIR}${ETAT}"

# Identifiants passés à curl par son entrée standard (--config -) : ni sur la ligne de commande,
# ni dans un fichier.
echappe() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'; }
OPTIONS=(--ssl-reqd --silent --show-error --connect-timeout 30 --max-time 120)
ftp() {
  printf 'user = "%s:%s"\n' "$(echappe "$FTP_USERNAME")" "$(echappe "$FTP_PASSWORD")" |
    curl --config - "${OPTIONS[@]}" "$@" "$URL"
}

code=0
ftp -o /dev/null || code=$?
if [ "$code" = 60 ]; then
  # FTP-Deploy-Action ne vérifie pas non plus le certificat (réglage « security: loose » par défaut)
  echo "::warning::Le certificat TLS du serveur FTP n'a pas pu être vérifié : connexion chiffrée, mais serveur non authentifié."
  OPTIONS+=(--insecure)
  code=0
  ftp -o /dev/null || code=$?
fi

case "$code" in
  0) echo "✓ État présent sur le serveur : rien à faire." ;;
  78) # fichier absent
    VIDE="$(mktemp)"
    printf '{"description":"État initial","version":"1.0.0","generatedTime":0,"data":[]}\n' > "$VIDE"
    ftp -T "$VIDE"
    echo "✓ Premier envoi : état vide déposé sur le serveur."
    ;;
  *) # panne réseau, identifiants… : ne rien écrire
    echo "::error::Lecture de l'état impossible (curl : code $code)."
    exit 1
    ;;
esac
