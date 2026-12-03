#!/bin/bash
# Publica o app em https://magox.tech/abutres/ na VPS. Rodar como root:
#   ssh root@VPS 'bash -s' < deploy/publicar.sh   (depois de enviar /root/abutres.tar.gz e /root/abutres.conf)
set -euo pipefail
STAMP=$(date +%Y%m%d-%H%M%S)
SITE=/etc/nginx/sites-available/uniao-demo
echo "== Backup do Nginx"
mkdir -p /root/backup-abutres
tar -czf /root/backup-abutres/nginx-antes-$STAMP.tgz -C /etc nginx
echo "== Arquivos do app em /var/www/abutres"
rm -rf /var/www/abutres.novo && mkdir -p /var/www/abutres.novo
tar -xzf /root/abutres.tar.gz -C /var/www/abutres.novo
rm -rf /var/www/abutres.novo/deploy
chown -R root:root /var/www/abutres.novo && find /var/www/abutres.novo -type d -exec chmod 755 {} + && find /var/www/abutres.novo -type f -exec chmod 644 {} +
rm -rf /var/www/abutres.antigo; [ -d /var/www/abutres ] && mv /var/www/abutres /var/www/abutres.antigo
mv /var/www/abutres.novo /var/www/abutres
echo "== Bloco /abutres/ no site magox.tech"
install -m 644 /root/abutres.conf /etc/nginx/snippets/abutres.conf
grep -q "snippets/abutres.conf" $SITE || sed -i '/server_name magox.tech www.magox.tech;/a\  include snippets/abutres.conf;' $SITE
if nginx -t; then systemctl reload nginx; echo "OK: Nginx recarregado"
else echo "ERRO no Nginx, voltando o backup"; tar -xzf /root/backup-abutres/nginx-antes-$STAMP.tgz -C /etc; nginx -t && systemctl reload nginx; exit 1; fi
