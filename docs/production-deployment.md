# SPACIUM en HTTPS pour une démonstration PFA

Le code source local est la référence de cette livraison. La branche de travail est `feature/final-product-polish-chat`. Le commit de base `7503e4b` seul ne contient ni le chat final ni cette configuration. Aucun déploiement public n’est inclus dans la préparation locale.

## Budget et prérequis

Le plafond est de **0 USD par mois**. Vérifier les quotas restants dans le compte et le coût estimé à chaque création. Refuser tout abonnement, essai utilisé pour financer une ressource, passage en Pay As You Go, service payant ou montant non nul. Si la capacité manque, attendre ou utiliser une VM déjà financée par l’établissement avec son accord.

- [Quotas Oracle Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) consultés pour cette livraison. Dans la région principale, viser une VM Ubuntu ARM64 VM.Standard.A1.Flex, 2 OCPU, 8 Go de RAM, un disque de démarrage persistant de 80 Go et une IPv4 publique incluse. Un mois de 31 jours représente 1 488 heures OCPU et 5 952 Go-heures. Limites publiées de 1 500 et 9 000, stockage total de 200 Go et cinq sauvegardes de volumes, toutes ressources du compte confondues. N’utiliser que les éléments marqués Always Free et vérifier aussi les frais de réseau, de sauvegarde, d’image et d’adresse. Aucun équilibreur, NAT payant, domaine acheté ou base managée nécessaire.
- [Conditions Oracle](https://www.oracle.com/cloud/free/faq/). La vérification d’identité demande généralement une carte avec autorisation bancaire temporaire. L’utilisateur la réalise directement auprès du fournisseur. Un compte inactif ou une VM peu utilisée peut être suspendu ou récupéré. Aucune disponibilité garantie. Le stockage PostgreSQL autonome n’a pas de date d’expiration programmée, mais dépend du volume. Conserver des sauvegardes chiffrées hors VM.
- [Railway Free](https://docs.railway.com/pricing/free-trial) limite chaque service à 0,5 Go de mémoire, avec un seul volume de 0,5 Go et arrêt au plafond de consommation. [Render Free](https://render.com/docs/free) ne propose pas de disque persistant pour le service web et la base gratuite expire après 30 jours. Ces offres ne conviennent pas à cette architecture.
- Réserver un sous-domaine existant ou un nom [DuckDNS gratuit](https://www.duckdns.org/) puis le pointer sur l’IPv4 publique. Retirer tout AAAA incorrect. Mettre à jour le DNS si l’IP change. Aucun jeton DNS dans le projet. Autoriser TCP 80 et 443 dans les règles du cloud et du système. Limiter SSH 22 à l’IP de l’administrateur, par clé. Ne jamais ouvrir 5432, 8080 ou 9090. Vérifier les règles Docker de filtrage réseau.
- Installer [Docker Engine et le plugin Compose](https://docs.docker.com/engine/install/ubuntu/) avec BuildKit, Python 3.10+ et un compte opérateur de confiance. L’accès Docker confère des privilèges élevés. Le test local a été fait sur Docker Desktop Linux, pas sur ARM. Vérifier les manifestes linux/arm64 des images épinglées et refaire les tests sur la VM. En cas d’incompatibilité, arrêter la mise en service.

## Créer le serveur sans dépasser 0 USD

1. Sur [Oracle Cloud Free Tier](https://www.oracle.com/cloud/free/), choisir la création d’un compte gratuit. Saisir le pays et les coordonnées réelles, confirmer le courriel, choisir la région principale et terminer la vérification d’identité sur le site d’Oracle. Choisir la région avec soin, les ressources Always Free sont liées à cette région. Configurer la double authentification du compte cloud. La vérification peut bloquer temporairement un montant sur la carte. Si ce contrôle ne convient pas, utiliser la solution de repli ci-dessous. Ne transmettre à personne le numéro de carte ni le code de vérification.
2. Vérifier que le compte reste Free Tier, sans passage à un forfait payant. Consulter les limites et l’usage du compte. Ne pas compter sur les crédits temporaires. Si un composant n’est pas inclus gratuitement ou si le prix reste incertain, s’arrêter.
3. Sur le poste Windows, utiliser une clé SSH dédiée. Si le nom est libre, exécuter dans PowerShell `ssh-keygen -t ed25519 -f "$HOME/.ssh/spacium_pfa"`, choisir une phrase secrète et ne copier que le contenu du fichier **.pub** vers la console Oracle. Ne jamais écraser une clé existante.
4. Dans **Compute → Instances → Create instance**, suivre le [guide Oracle](https://docs.oracle.com/en-us/iaas/Content/Compute/Tasks/launchinginstance.htm). Choisir Ubuntu Server **24.04 LTS ARM64**, image standard sans licence payante, A1.Flex 2 OCPU et 8 Go, disque persistant 80 Go, sans supplément de performance. C’est le minimum recommandé ici pour compiler et servir sur la même VM. Choisir un sous-réseau public, une passerelle Internet avec route 0.0.0.0/0 et une adresse publique incluse. Ne pas créer de passerelle NAT ou de load balancer payant. Coller la clé publique, contrôler le coût et le marquage Always Free avant validation. Vérifier que le disque de Docker persiste au redémarrage et conserver le volume de démarrage en cas de remplacement.
5. Configurer les règles entrantes de la liste de sécurité ou du groupe de sécurité. Autoriser les connexions TCP établies, SSH depuis la seule adresse d’administration /32 et TCP 80/443 depuis Internet. Vérifier aussi le pare-feu Ubuntu sans réinitialiser les règles du fournisseur. Préserver SSH et tester une deuxième session avant de fermer la première. Autoriser la résolution DNS et les sorties HTTPS nécessaires aux dépôts, à Docker et à ACME. Vérifier l’absence de règles déjà ouvertes inutilement. Le déploiement ne nécessite aucun port entrant pour PostgreSQL ou Java.
6. Dans DuckDNS, se connecter, choisir un sous-domaine libre et renseigner l’IPv4 de la VM dans le champ du domaine. Vérifier depuis le poste avec `Resolve-DnsName NOM.duckdns.org -Type A`. Un sous-domaine fourni gratuitement par l’école convient aussi. Le nom doit pointer directement vers Caddy. Le domaine doit être joignable pour émettre un certificat public. Ne pas installer le certificat interne de répétition sur le serveur.
7. Ajouter ce bloc dans `~/.ssh/config` sur le poste client, en remplaçant l’adresse. Confirmer l’empreinte de la clé hôte depuis un canal de confiance et tester avec `ssh spacium-demo`.

```text
Host spacium-demo
    HostName IP_PUBLIQUE
    User ubuntu
    IdentityFile ~/.ssh/spacium_pfa
    IdentitiesOnly yes
```

**Si A1 est indisponible**, essayer un autre domaine de disponibilité dans la même région ou attendre. Alternative à coût additionnel nul si l’établissement l’offre gratuitement : demander au service informatique une VM pédagogique Ubuntu 24.04 de 2 vCPU et 8 Go, 80 Go persistants, accès SSH et sous-domaine, ouverte sur 80/443. Faire préciser par écrit la durée et l’absence de frais. Les mêmes commandes fonctionnent sur ARM64 ou AMD64. Sans cette possibilité ni capacité Always Free, garder la répétition locale. Ne pas publier le PC de développement, utiliser de tunnel temporaire pour les données privées ou souscrire à un forfait.

## Installer Docker sur Ubuntu 24.04

Sur une VM neuve uniquement, sans installation Docker ou dépôt concurrent. Si Docker est déjà configuré, vérifier les versions au lieu de réinstaller. Les commandes suivent [la procédure officielle Ubuntu](https://docs.docker.com/engine/install/ubuntu/).

```bash
sudo apt update
sudo apt install -y ca-certificates curl python3
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "$VERSION_CODENAME")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo docker compose version
sudo docker buildx version
```

Les commandes suivantes supposent un opérateur autorisé à utiliser Docker. Sur une VM dédiée, l’administrateur peut accorder ce privilège équivalent à root à son seul compte opérateur avec `sudo usermod -aG docker "$USER"`. Se reconnecter puis vérifier `docker info`. Ne jamais rendre le socket accessible à tous. Les manifestes des cinq images épinglées proposent linux/arm64. Une validation d’exécution sur le serveur reste requise.

## Préparer le code sans publier le dépôt

Sur la machine de développement, depuis la racine du dépôt, vérifier les modifications, exécuter les tests et créer une archive neuve avec `python deploy/bundle.py --name spacium-pfa01`. Si elle existe déjà, l’utiliser après contrôle de son empreinte. Le script refuse tout écrasement. Choisir un nouveau nom pour la livraison suivante. Vérifier la liste avec `tar -tzf .local/spacium-pfa01.tar.gz`. Le script sélectionne les fichiers de construction, les modèles CC0 et les exemples nécessaires aux tests. Il exclut les fichiers de session, les bases, les secrets, les journaux, les captures et les imports privés. Ne jamais transférer le répertoire de travail entier.

Configurer un alias SSH `spacium-demo` dans le profil local avec HostName, User et IdentityFile. Vérifier l’empreinte du serveur auprès de son opérateur. Garder la clé privée sur le poste. Les commandes suivantes supposent un répertoire distant inédit par version.

```sh
ssh spacium-demo 'mkdir -p ~/releases && mkdir ~/releases/pfa01'
scp .local/spacium-pfa01.tar.gz spacium-demo:releases/pfa01/source.tar.gz
ssh spacium-demo
cd ~/releases/pfa01
sha256sum source.tar.gz
# Comparer au SHA-256 affiché localement avant de poursuivre.
tar -xzf source.tar.gz
```

Après validation et autorisation explicite d’un futur commit, une autre possibilité est de récupérer son SHA sur GitHub dans un répertoire neuf et de vérifier `git rev-parse HEAD`. Contrôler que V10, TeamChat, la limite de 15 secondes dans http.ts et les fichiers de production existent. Ne pas déployer main par défaut.

## Première installation sur un serveur neuf

Choisir le nom DNS réel à la place de `demo.example.org`. Ne jamais utiliser une configuration locale existante ou la base du développeur. Créer les secrets **une seule fois**, hors du dépôt, sur un terminal privé. Conserver le mot de passe de démonstration imprimé dans un gestionnaire de mots de passe. Seul son condensat bcrypt est fourni à Caddy. Réserver ce premier accès aux participants autorisés. Chacun utilise ensuite son propre compte SPACIUM. Le verrou est volontaire pour limiter les inscriptions et le stockage abusifs.

```sh
umask 077
mkdir -p "$HOME/.config/spacium"
export CFG="$HOME/.config/spacium/production.env"
python3 deploy/create-config.py demo.example.org pfa01 "$CFG"
chmod 600 "$CFG"
dc() { docker compose --env-file "$CFG" -p spacium-production -f compose.production.yml "$@"; }
python3 deploy/first-start.py "$CFG" --check
python3 deploy/first-start.py "$CFG"
```

Le fichier deploy/production.env.example décrit les variables et n’est pas exécutable tel quel. Le générateur s’arrête si le fichier privé existe déjà. Le contrôle préalable lit la configuration sans afficher les secrets. Il refuse les ports inattendus et tout projet ou volume préexistant. Il ne vérifie ni la facturation ni le DNS. L’installation s’arrête au premier échec. En cas d’interruption, inspecter `dc ps -a` et les journaux puis reprendre uniquement l’étape manquante. Ne jamais réinitialiser une base occupée.

La séquence manuelle équivalente ci-dessous sert de référence. Ne pas l’exécuter une seconde fois après le script.

```sh
dc config -q
dc build api web
dc up -d --wait db
dc run --rm provision
dc run --rm migrate
dc run --rm verify
dc up -d --no-build --wait api web
dc ps
```

Arrêter à la première erreur. Pour une répétition privée, choisir `localhost` dans le générateur et un nom de projet Docker distinct. Les ports locaux par défaut sont 18080 et 18443. Utiliser directement https://localhost:18443 avec le certificat interne de Caddy seulement sur la machine de test. Le navigateur public doit valider le certificat automatiquement, sans exception TLS. Sur le domaine public, [Caddy](https://caddyserver.com/docs/automatic-https) renouvelle ses certificats sur le volume certificates et redirige HTTP vers HTTPS. Aucun Vite de développement n’est exécuté.

## Configuration et isolation

| Variable | Usage |
|---|---|
| PUBLIC_HOST | Nom DNS sans schéma ni chemin |
| RELEASE | Étiquette unique commune aux images api et web |
| DEMO_HASH | Bcrypt du mot de passe HTTP Basic pour l’utilisateur demo, entre apostrophes dans le fichier |
| OPERATOR_SECRET | Initialisation PostgreSQL et provisionnement seulement |
| MIGRATOR_SECRET | Provisionnement et Flyway ponctuel seulement |
| RUNTIME_SECRET | Mot de passe de spacium_runtime pour l’API et la vérification |
| BIND_IP, HTTP_PORT, HTTPS_PORT | Générés à 0.0.0.0, 80 et 443 pour un vrai domaine |

Le fichier est privé. Ne pas afficher `docker compose config` sans `-q`, ni partager les inspections de conteneurs. Les secrets d’environnement restent visibles à l’administrateur Docker. Ne pas activer de journalisation des corps, en-têtes ou requêtes SQL. En cas de rotation, coordonner changement de rôle PostgreSQL, fichier et recréation des services. Changer le fichier seul ne change pas le mot de passe d’un volume déjà initialisé.

Le projet Compose utilise PostgreSQL 17 dans pgdata et une base neuve spacium_public. L’opérateur installe les rôles, le processus ponctuel Migrate utilise le Flyway intégré au JAR et applique V1 à V10 dans l’ordre numérique. Les migrations historiques incluent l’organisation de démonstration héritée sans attribution automatique de propriétaire. Ne pas réexécuter provision sur une base occupée. L’API Java 21 non-root se connecte uniquement en spacium_runtime. Le profil production désactive Flyway au démarrage et utilise 6 connexions au maximum, une mémoire Java de 128 à 1 024 Mio et une limite de 2 Gio. Les volumes de la base et des modèles doivent résider sur un disque persistant. Les ports de la base et de l’API ne sont pas publiés. Les réseaux database et proxy sont internes.

Les routes React, les fichiers statiques et /api partagent une origine. Le routeur renvoie index.html pour les liens profonds. Seul Caddy accède à Internet. Il supprime l’autorisation de démonstration avant le proxy et remplace X-Spacium-Client par l’adresse de son pair direct. Spring ignore les en-têtes de transmission. Ne pas ajouter un autre proxy sans revoir cette frontière. Le profil production impose les cookies Secure, HttpOnly et SameSite=Lax, les sessions JDBC et le jeton CSRF existants. Les comptes et sessions sont globaux. FORCE RLS protège les données locataires, y compris les messages. Le contrôle SQL exige l’absence de droits administratifs, de propriété des tables et de lecture inter-organisations sans contexte.

Les limites par adresse et par minute sont de 6 inscriptions, 20 connexions, 60 envois de messages et 30 requêtes par route d’optimisation. Elles sont locales au processus et réinitialisées au redémarrage. Un réseau d’établissement peut partager une adresse. Le chat conserve le rafraîchissement de 8 secondes et la limite de lecture de 15 secondes. La session expire après 30 minutes sans requête. Les rafraîchissements automatiques peuvent maintenir une session active. Fermer explicitement la session sur un poste partagé et fermer le navigateur pour purger l’accès Basic. Pas de MFA, de récupération de mot de passe ou de validation de courriel. Utiliser des mots de passe uniques de 12 caractères minimum et 72 octets au maximum. Ne pas réutiliser les identifiants locaux sur Internet.

Le stockage de l’API est /var/lib/spacium sur furniture, avec un quota par organisation de 512 Mio et une limite de fichier de 25 Mio. Les originaux, miniatures et variantes ne sont jamais servis comme fichiers statiques. Les ressources intégrées sont dans /app/assets/bundled. Le navigateur reçoit les modèles via les contrôles de l’API.

## Contrôles et exploitation

```sh
# Dans chaque nouvelle session, redéfinir CFG et la fonction dc de la première installation.
dc ps
dc logs --tail 80 api web
dc exec -T api curl -fsS -o /dev/null -w '%{http_code}' http://127.0.0.1:8080/internal/ready
dc run --rm verify
docker stats --no-stream
df -h
curl -I http://demo.example.org
curl -I https://demo.example.org/chat
curl -u demo -I https://demo.example.org/chat
dc restart api
```

Attendre un 204 interne, une redirection HTTP, un 401 avant le mot de passe de démonstration puis un 200. Ne pas publier l’endpoint interne. Vérifier les contrôles Docker après redémarrage. Le statut unhealthy n’entraîne pas automatiquement un redémarrage. Prévoir des contrôles réguliers d’espace, TLS, journaux, disponibilité et sauvegardes. Aucun SLA ni basculement automatique.

Depuis deux réseaux, utiliser des comptes de test distincts. Vérifier inscription, connexion, refus sans CSRF, déconnexion, expiration, changement d’organisation, rôle Viewer et révocation. Ajouter un Viewer au groupe, échanger des messages dans les deux sens, vérifier historique, pagination et rechargement après redémarrage. Tester un tiers non membre. Vérifier aussi les liens directs /chat, /projects, /studio/ID et /optimization-lab, les trois démos, les bibliothèques, les imports PDF/DXF/CSV/XLSX/GLB, déplacement et sauvegarde Studio, optimisation, propositions, comparaisons et impression Lab. Contrôler la console et les thèmes sur mobile. Conserver les captures sans données personnelles.

## Sauvegarder, restaurer et mettre à jour

Avant une migration sur une base existante, prévenir les utilisateurs, faire enregistrer les modifications et réserver une fenêtre de maintenance. Depuis la racine de la version active sur la VM, sur un stockage privé chiffré, exécuter ce contrôle au minimum avant chaque livraison et régulièrement selon les besoins.

```sh
B="$HOME/backups/spacium/$(date -u +%Y%m%dT%H%M%SZ)"
python3 deploy/backup.py "$CFG" "$B"
(cd "$B" && sha256sum -c SHA256SUMS)
dc ps
```

Le script suspend l’API, sauvegarde la base sans les sessions actives et les fichiers du volume, vérifie les archives et redémarre l’API. Une nouvelle connexion sera nécessaire après restauration. Conserver une copie chiffrée hors VM ainsi que la configuration et l’archive de version dans des emplacements privés distincts. Ne pas envoyer un dump sur GitHub. Tester la restauration dans un **nouveau** projet Docker avec des volumes vierges. Ne pas exécuter sur la base d’origine.

```sh
# Utiliser une étiquette de projet entièrement neuve à chaque exercice.
dr() { docker compose --env-file "$CFG" -p spacium-restore-01 -f compose.production.yml "$@"; }
(cd "$B" && sha256sum -c SHA256SUMS)
dr up -d --wait db
dr run --rm provision
dr exec -T db pg_restore --exit-on-error --single-transaction -U spacium_operator -d spacium_public < "$B/db.dump"
dr run --rm -T --no-deps --entrypoint tar api -C /var/lib/spacium -xzf - < "$B/furniture.tar.gz"
dr run --rm migrate
dr run --rm verify
dr up -d --no-build --wait api
dr ps
```

Comparer les données, les empreintes des modèles et les droits avant bascule. Une restauration avec un autre projet exige de cibler ce nom pour toutes les commandes, y compris `--project` de backup.py. N’ouvrir le nouveau web qu’après arrêt de l’ancien proxy et vérification des certificats. Ne jamais exécuter down -v, clean Flyway ou une restauration destructive.

Pour redéployer, conserver l’archive et l’étiquette précédentes. Décompresser la nouvelle archive dans un dossier neuf. Garder le même projet Compose et les mêmes secrets. Utiliser un nouveau RELEASE, construire les images et vérifier le résultat. Pour éviter une reprise des écritures entre la sauvegarde et la migration, arrêter le proxy web avant la sauvegarde et le laisser arrêté jusqu’à la validation de l’API. Prévoir une fenêtre de maintenance.

```sh
# Depuis le nouveau dossier, garder la configuration privée déjà utilisée.
export RELEASE=pfa02
dc build api web
dc stop web
B="$HOME/backups/spacium/$(date -u +%Y%m%dT%H%M%SZ)"
python3 deploy/backup.py "$CFG" "$B"
(cd "$B" && sha256sum -c SHA256SUMS)
# Après validation de la sauvegarde et de sa copie hors VM
dc stop api
dc run --rm migrate
dc run --rm verify
dc up -d --no-build --wait api web
dc ps
```

En cas d’échec, interrompre la séquence. Ne pas rétablir les écritures sans vérifier le schéma. Après succès, mettre à jour uniquement RELEASE dans le fichier privé pour les prochaines connexions. Pour revenir à une version compatible avec le schéma, reprendre le dossier et le RELEASE précédents puis relancer `dc up -d --no-build --wait api web`. Si le schéma est incompatible, restaurer sur de nouveaux volumes. Conserver les anciennes données et réconcilier toute écriture plus récente avant bascule.

En cas de 502, examiner la santé de l’API et les journaux Flyway. En cas de 401, distinguer l’accès demo et la session SPACIUM. Un 403 peut signaler un jeton CSRF périmé ou un accès refusé. Un 429 impose une attente. Pour un problème TLS contrôler DNS, ports et horloge. Si les modèles sont absents, contrôler le nom du projet Compose, le volume et les droits UID 10001. Ne pas contourner RLS pour diagnostiquer un problème d’accès.
