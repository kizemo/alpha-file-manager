# Journal des modifications


## [4.0.6] - December 2026

**Summary:** A maintenance release. The application itself behaves exactly as it did in 4.0.5 - no new feature, no fix and no behaviour change is included. What changed is the publishing side: a GitHub release can no longer be left sitting unpublished, the notes attached to it are written in English, and every release is checked for version consistency before anything goes out. The Windows Package Manager (winget) manifest has been refreshed as well and is still under review upstream.

### What changed

**Fixed** **A published release could stay a draft on GitHub** - The publishing script created the GitHub release without an explicit title and without clearing the draft flag, so the download page could already point at a new version while GitHub had not actually published it. Publishing now always sets the title, publishes immediately, and reads back the draft state, the name and the publish time; if any of the three is wrong the run fails instead of reporting success.

**Changed** **The notes on the download channels are written in English** - The release notes attached to the GitHub release were carried over in Chinese. They are now written in English, like the rest of the English documentation, so an English reader no longer meets a whole page in a language they did not ask for.

**Changed** **Version consistency is checked before anything is published** - The version in the package manifest, the entry in the update history and the version in the winget manifest now have to agree, and the update history has to carry an entry for the version being shipped. A release that fails any of those checks stops before it reaches the download page.

**Changed** **The winget manifest is refreshed along with the release** - The manifest that describes this app to the Windows Package Manager had fallen behind the published version. It has been refreshed and re-checked against the published installer - address, size and checksum - and it passes winget's own manifest validation. The submission is still waiting for review in the upstream repository, so `winget install kizemo.AlphaFileManager` does not work yet; download from the website or from GitHub Releases in the meantime.

## [4.0.5] - December 2026

**Summary:** The English release notes no longer carry stray Chinese text. Two things had slipped into the English changelog: the whole entry for 3.10.1 was still written in Chinese, and two earlier entries used Chinese file names as their examples. The 3.10.1 entry has been written out in English, and the two examples now describe the file names in words instead of showing them.

### What changed

**Fixed** **The English changelog reads in English throughout** - The entry for 3.10.1 had been left in Chinese inside the English changelog, so an English reader met a whole section in a language they had not asked for; two earlier entries also used Chinese file names as their examples. The 3.10.1 entry now reads in English and carries the same set of extension changes as before, and the two examples now describe the file names in words rather than showing them.

## [4.0.4] - December 2026

**Summary:** The "set target" entry in the personal profile panel's right-click menu can be clicked again - the panel is a hover panel, but its right-click menu is drawn outside it, so moving the pointer towards the menu counted as leaving the panel and the panel closed, taking the menu with it. The panel now holds on while its own menu is open. The Locations page now shows the personal folders with the same meaning-carrying icons as the sidebar (home, pictures, videos, music), and each of them can be customised from its own right-click menu.

### What changed
**Added** **The personal folders on the Locations page now carry the same icons as the sidebar** - The icons on the Locations page were worked out from the path and the file extension, and the personal folders are real folders on disk, so every one of them ended up with the same generic folder icon: pictures, videos and music were impossible to tell apart. Each personal folder now brings the icon it has in the sidebar and on the start page, and a folder you gave an icon of your own keeps that icon.

**Added** **Personal folders on the Locations page can be customised** - Right-clicking a personal folder on the Locations page now opens the same editing dialog the sidebar's personal profile panel uses: the name, the folder it points at and the icon can all be changed there, and the change is the one the whole app sees. A personal folder can also be removed from there.


**Fixed** **"Set target" in the personal profile menu can be clicked again** - The personal profile panel is a hover panel, and the right-click menu that belongs to it is drawn as a separate piece of the desktop rather than inside the panel. Moving the pointer from the panel towards the menu counted as leaving the panel, so the panel closed and the menu went down with it before the menu entry could be reached. The panel now holds on for as long as its own menu is open, and closes as soon as the menu is done.

## [4.0.3] - December 2026

**Summary:** The in-app update button now does something when it is pressed. The update channel's own web page was not on the list of addresses the app is allowed to open, and the refusal was swallowed, so "view release" and "see all releases" looked like dead buttons. Failures in the download path are reported instead of vanishing, and the app log now records what the updater is doing.

### What changed

**Fixed** **The update buttons now respond** - The update channel lives on the app's own web site, but that address was missing from the list of links the app is allowed to open, so every button that led there was refused. The refusal was not reported anywhere, which is why pressing the button looked like nothing had happened. The address is now allowed, and a refusal that still happens is shown to the user instead of passing unnoticed.

**Fixed** **A failed update download is now reported** - The step that starts listening for download progress sat outside the error handling, so a failure there ended the attempt without a word. Every step of the download is now covered, the progress listener and the placeholder progress bar are always cleaned up, and the reason is shown on screen.

**Changed** **The app log now records the download** - The command that fetches the installer wrote nothing to the log, so a failed download left no trace at all. It now logs the request, the outcome and the reason for a refusal, which is what makes an update problem diagnosable after the fact.

## [3.22.0] - November 2026

**Résumé :** La recherche globale porte maintenant exactement sur les disques en ligne que vous avez cochés. Chaque entrée de l’index en ligne indique désormais le disque dont elle provient, et les résultats sont filtrés selon les disques cochés au moment de la recherche - décocher un disque agit immédiatement, même si une reconstruction s’est interrompue à mi-parcours. Après cette mise à jour, l’index en ligne est reconstruit une fois, car le format enregistré contient maintenant le disque auquel chaque entrée appartient.

### What changed

**Corrigé** **Seuls les disques cochés sont cherchés** - L’index de recherche en ligne n’indiquait pas de quel disque venait chaque entrée ; en répondant à une recherche, l’application ne pouvait donc pas savoir si ce disque était toujours coché. Si une reconstruction échouait à mi-parcours, les entrées d’un disque décoché pouvaient encore apparaître dans les résultats. Chaque entrée porte maintenant son disque, et les résultats sont filtrés selon votre sélection actuelle pendant la recherche - décocher un disque le fait disparaître immédiatement, sans attendre la reconstruction suivante. L’index de vos propres lecteurs n’est pas touché : vos disques n’ont pas besoin d’être réanalysés.

**Corrigé** **Une reconstruction en ligne ratée est relancée une fois, et non à chaque changement de page** - Après l’échec d’une reconstruction, la visite suivante de *Paramètres* -> *Recherche* la relançait déjà. Comme *Recherche* et *Distant* partagent cette routine, un seul échec pouvait la déclencher deux fois. Elle ne s’exécute plus qu’une fois ; si cette tentative échoue elle aussi, le bouton de reconstruction de *Paramètres* -> *Recherche* permet de le faire à la main.

**Modifié** **L’index en ligne est reconstruit une fois après cette mise à jour** - Le format enregistré de l’index de recherche en ligne contient maintenant le disque auquel chaque entrée appartient : l’index que vous avez déjà ne peut donc pas être lu par la nouvelle version. L’application le reconstruit pour vous la première fois que vous ouvrez les paramètres de recherche ou distants. Cela parcourt une fois les disques que vous avez cochés et consomme des appels à l’API du disque en ligne ; les disques non cochés ne sont pas parcourus et l’index de vos propres lecteurs n’est pas modifié.

## [3.21.1] - November 2026

**Résumé :** La suite du tour des disques en ligne. Dans *Paramètres* -> *Rechercher*, le témoin « indexation en cours » appartient maintenant au disque sur lequel vous avez vraiment appuyé, au lieu de s'allumer sur tous à la fois, et il s'efface dès que cette reconstruction est finie. Une reconstruction qui a échoué pendant que la page était fermée est relancée toute seule à l'ouverture suivante.

### What changed

**Corrigé** **L'état d'indexation ne déborde plus sur les autres disques** - Quand vous reconstruiez l'index cloud d'un disque en ligne, la mention *Indexation des disques cloud* s'affichait sur tous les disques de la liste, et elle restait même après avoir décoché un disque. Désormais chaque ligne indique si *ce* disque participe bien à la reconstruction en cours ; les autres lignes gardent leur bouton habituel. Les disques que vous avez laissés hors de la recherche globale n'affichent plus du tout de bouton de reconstruction, il n'y a donc rien à mal interpréter. Les reconstructions continuent de se faire une à la fois.

**Corrigé** **Une reconstruction cloud ratée est relancée à votre retour** - L'index cloud se reconstruit d'un bloc pour l'ensemble de la sélection, si bien qu'une reconstruction interrompue à mi-chemin pouvait le désynchroniser de vos cases. Quand cela arrive, la visite suivante dans *Paramètres* -> *Rechercher* relance la reconstruction toute seule, et les disques décochés cessent de remonter dans les résultats sans que vous ayez à appuyer sur quoi que ce soit.

## [3.21.0] - November 2026

**Résumé :** Le tour des disques en ligne est plus net. Les boutons *Ajouter un disque cloud* montrent maintenant quel fournisseur vous avez choisi, *Paramètres* -> *Rechercher* liste vos disques en ligne regroupés par fournisseur, pour que vous décidiez ce qui participe à la recherche globale, et retirer un disque en ligne ne fait plus clignoter une fenêtre de console noire. OneDrive est mis de côté pour l'instant - il a quitté l'interface pour le moment et peut être remis en marche plus tard sans avoir à tout reconstruire.

### What changed

**Ajouté** **Les boutons *Ajouter un disque cloud* montrent maintenant celui que vous avez choisi** - Choisir *Baidu Netdisk*, *Quark Netdisk* ou *Aliyun Drive* marque le bouton correspondant, si bien que vous voyez d'un coup d'œil quel fournisseur vous êtes sur le point d'ajouter. Le bouton que vous avez choisi reste marqué jusqu'à ce que vous en choisissiez un autre ou que vous fermiez le panneau.

**Ajouté** **Les disques en ligne sont maintenant regroupés par fournisseur dans *Paramètres* -> *Rechercher*** - La partie *Recherche dans le cloud* des réglages de *Rechercher* regroupe maintenant vos disques en ligne par fournisseur - *Baidu Netdisk*, *Aliyun Drive*, *Quark Netdisk* et tout type de disque en ligne ajouté plus tard. Sous chaque fournisseur, vous cochez les connexions qui doivent participer à la recherche globale, et l'index de recherche est reconstruit pour vous. Un fournisseur auquel vous n'êtes pas encore connecté figure quand même dans la liste, pour que vous voyiez quels types de disques en ligne l'application connaît.

**Corrigé** **Retirer un disque en ligne ne fait plus clignoter une fenêtre de console noire** - En retirant un disque en ligne, une fenêtre de console noire s'ouvrait brièvement sur votre bureau. L'outil qui restreint les identifiants enregistrés à votre propre compte Windows s'exécute maintenant sans ouvrir de fenêtre : retirer un disque en ligne est de nouveau silencieux.

**Modifié** **OneDrive est mis de côté pour l'instant** - L'option OneDrive a quitté pour l'instant la liste *Ajouter un disque cloud*. Tout ce dont OneDrive a besoin est toujours en place derrière un simple interrupteur, de sorte qu'il puisse revenir plus tard sans avoir à être reconstruit, et les connexions que vous avez déjà restent intactes.

## [3.20.1] - November 2026

**Résumé :** Créer un dossier dans OneDrive fonctionne enfin. L’application envoyait la nouvelle demande dans une forme que le disque refusait : chaque tentative était rejetée en HTTP 400 et rien n’était créé. La demande est désormais envoyée comme le disque l’attend.

### What changed

**Corrigé** **La création d’un dossier dans OneDrive échouait en HTTP 400** - L’application indiquait le nouveau dossier avec un type que Microsoft n’accepte pas pour cette demande ; le disque refusait chaque tentative et le dossier n’était jamais créé. Le dossier est maintenant créé, et si autre chose échoue l’application affiche l’erreur signalée par le disque lui-même.

## [3.20.0] - November 2026

**Résumé :** OneDrive n’est plus en lecture seule. La connexion ajoutée en 3.18.0 écrit désormais sur le disque : envoyer un fichier, créer un dossier, renommer et supprimer, comme les autres disques réseau. La connexion demande maintenant un accès en lecture et en écriture, et *Tester la connexion* reconnaît enfin la session avec laquelle vous vous êtes déjà connecté.

### What changed

**Ajouté: OneDrive peut maintenant écrire sur le disque** L’envoi d’un fichier, la création d’un dossier, le renommage et la suppression agissent réellement sur le disque ; ce qui est supprimé va à la corbeille et n’est pas effacé définitivement. Un nouveau dossier ne remplace jamais un dossier du même nom : l’application refuse ce nom.
**Ajouté: Les gros fichiers peuvent aussi être envoyés** Jusqu’à 250 Mo en une fois ; au-delà, par blocs de 5 Mo, avec la quantité déjà envoyée affichée.
**Ajouté: *Tester la connexion* utilise la session existante** Il annonçait l’absence d’identifiants alors même que le formulaire indiquait *autorisé*. La session enregistrée est désormais utilisée, un jeton expiré est renouvelé automatiquement, et l’absence d’identifiants n’est signalée que s’il n’y a vraiment aucune session.
**Ajouté: Les anciennes sessions continuent de fonctionner** Les sessions créées avant cette version se renouvellent, lisent, téléchargent et indexent comme avant. Pour écrire, il faut se reconnecter une fois : Microsoft n’accorde l’accès élargi qu’au moment de l’autorisation.
**Corrigé : La colonne *Espace disponible* de la liste des *Emplacements* est maintenant alignée sur les autres colonnes.** Le texte de cette colonne se collait en haut de sa case, alors que les autres colonnes l’affichaient au milieu : les lignes avaient donc une hauteur irrégulière. La colonne centre maintenant son texte verticalement comme les autres.

## [3.18.0] - November 2026

**Résumé :** OneDrive peut maintenant être connecté comme quatrième disque en ligne : dans les *Paramètres*, il apparaît sous le titre *Ajouter un disque cloud*, à côté de *Baidu Drive*, *Quark Drive* et *Aliyun Drive*. La connexion se fait dans le navigateur du système avec votre compte Microsoft, il n'y a aucun jeton à copier à la main, et la session est conservée dans le magasin chiffré d'identifiants de l'application. Cette version est en lecture seule : vous pouvez parcourir les dossiers, lire et télécharger des fichiers et ajouter la connexion à la recherche globale, mais pas encore téléverser de fichiers, créer des dossiers, renommer ni supprimer.

### What changed

**Ajouté: OneDrive devient le quatrième disque en ligne** Dans les *Paramètres*, sous le titre *Ajouter un disque cloud*, il y a maintenant quatre boutons : *Baidu Drive*, *Quark Drive*, *Aliyun Drive* et *OneDrive*. En choisissant *OneDrive*, le formulaire de connexion s'ouvre et il vous demande l'identifiant client de votre propre application Azure, celle que vous avez enregistrée dans Microsoft Entra pour OneDrive. L'application ne fournit aucun client_id par défaut : c'est vous qui le saisissez.
**Ajouté: OneDrive se connecte dans votre propre navigateur** Lorsque vous lancez la connexion, la page de connexion Microsoft s'ouvre dans le navigateur par défaut du système, et vous vous connectez avec votre compte Microsoft. Le résultat est reçu par l'application sur une adresse de bouclage locale de cette machine - *http://localhost* avec un port aléatoire -, si bien qu'il n'y a ni jeton ni code à copier à la main, ni rien à coller dans le formulaire. La connexion utilise PKCE, Microsoft ne reçoit que les droits de lecture des fichiers et l'accès hors ligne (*Files.Read* et *offline_access*), et aucun secret client n'est utilisé à aucun moment.
**Ajouté: La session OneDrive reste dans le magasin chiffré d'identifiants de l'application** Une fois l'autorisation terminée, la session est écrite dans le magasin d'identifiants de l'application, chiffrée avec Windows DPAPI, et elle reste sur cette machine. Le jeton lui-même n'est jamais renvoyé à l'interface : le formulaire se contente de vous dire si l'autorisation est là et quand la session expire.
**Ajouté: La connexion OneDrive peut être testée avant d'en faire usage** Le bouton de test de la connexion demande à OneDrive si ce compte répond. S'il ne répond pas, vous le savez ici, au lieu de le découvrir à l'ouverture d'un dossier.
**Ajouté: Les fichiers d'OneDrive sont retrouvés par la recherche globale** Comme pour vos autres disques en ligne, vous pouvez cocher *Inclure dans la recherche globale* sur la connexion OneDrive ; les fichiers de ce lecteur sont indexés puis apparaissent dans les résultats à côté de vos fichiers locaux. L'index n'est reconstruit que lorsque vous le demandez - *Paramètres* -> *Recherche globale* -> *Reconstruire l'index cloud* -.
**Ajouté: Ce qu'OneDrive sait faire dans cette version, et ce qu'il ne sait pas faire** Lister des dossiers, lire un fichier et le télécharger dans un dossier local, cela fonctionne. Téléverser un fichier, créer un dossier, renommer et supprimer ne sont pas là dans cette version, et les images d'OneDrive n'ont pas encore de miniature : elles gardent l'icône habituelle du fichier.

## [3.17.0] - November 2026

**Résumé :** Les fichiers de vos disques en ligne peuvent maintenant être retrouvés avec la recherche globale de l'application - c'est vous qui décidez, pour chaque connexion, si elle y participe, afin que rien ne parte sur le réseau dans votre dos. Un disque en ligne ajouté porte désormais son propre nom prérempli, et un favori peut recevoir un nom à lui dans le menu, sans que le vrai fichier ou le vrai dossier derrière soit touché.

### What changed

**Ajouté: Les fichiers des disques en ligne sont maintenant retrouvés par la recherche globale** La recherche globale parcourait jusqu'ici vos seuls lecteurs locaux, si bien qu'un fichier sur Baidu Netdisk, Quark Netdisk ou Aliyun Drive ne pouvait jamais être candidat. Lorsque vous ajoutez un disque en ligne, vous pouvez maintenant cocher *Inclure dans la recherche globale*, et les fichiers de ce lecteur sont indexés puis apparaissent dans les résultats à côté de vos fichiers locaux. Le choix se fait par connexion, et la case est vide au départ : faire entrer un lecteur dans l'index suppose d'aller sur le réseau et de consommer le quota d'API de ce lecteur, et l'application ne doit pas décider cela à votre place. L'index n'est reconstruit que lorsque vous le demandez - *Paramètres* -> *Recherche globale* -> *Reconstruire l'index cloud* -, l'application ne parcourt donc jamais un disque en ligne de son propre chef. Si un lecteur ne peut pas être lu à ce moment-là, cela est signalé et les autres connexions sont indexées comme d'habitude.
**Ajouté: Un disque en ligne ajouté porte maintenant son propre nom** Lorsque vous ajoutiez un disque en ligne, le champ nom restait vide, si bien que chaque lecteur devait être nommé à la main. Le nom du fournisseur est maintenant rempli pour vous - *Baidu Netdisk*, *Quark Netdisk* ou *Aliyun Drive* -, et vous pouvez le changer si vous préférez appeler ce lecteur autrement. Renommer une connexion existante n'est pas touché : le nom que vous avez donné est conservé.
**Ajouté: Un favori peut maintenant avoir un nom à lui** Les favoris étaient affichés sous le nom du fichier ou du dossier qui est derrière, ce n'est pas toujours le nom que vous voulez voir dans le menu. Vous pouvez maintenant donner à un favori un nom d'affichage qui vous ressemble, au moment de l'ajouter ou ensuite via *Modifier le nom d'affichage* dans le menu de la carte. Seul le nom du menu change : le fichier et le dossier derrière gardent leurs vrais noms, et le favori ouvre toujours le même endroit.

## [3.16.1] - November 2026

**Résumé :** Aliyun Drive peut désormais être connecté depuis l'application même : une fenêtre de connexion s'ouvre dans l'application, vous scannez le code QR avec votre téléphone, et le disque devient un volet que vous pouvez parcourir et lire. Il n'est plus en lecture seule : vous pouvez créer des dossiers, envoyer des fichiers, les supprimer et les renommer sur le disque, comme avec vos autres disques en ligne. Les images du disque affichent une miniature, dans la vue en vignettes comme dans la vue en liste, et un clic sur un fichier ne sélectionne que ce fichier-là, même si le dossier contient plusieurs fichiers portant le même nom, et un disque qui ne peut pas être lu le dit maintenant au lieu de ne rien faire en silence.

### What changed

**Ajouté : Aliyun Drive peut être ajouté comme troisième fournisseur de disque en ligne.** Dans l'onglet *Netdisks* de *Remote* dans les paramètres, *Add netdisk* propose maintenant *Aliyun Drive* à côté de *Baidu Netdisk* et *Quark Netdisk*. Une fenêtre de connexion s'ouvre dans l'application, scanner le code QR avec votre téléphone suffit, et la session est conservée dans le coffre chiffré de l'application : aucun jeton à copier à la main. Une fois enregistrée, la connexion se comporte comme toute autre connexion distante : le disque est listé avec ses vrais noms de fichiers, et un fichier peut être lu dans un dossier local.
**Ajouté : Aliyun Drive sait désormais écrire sur votre disque.** En plus de lister un dossier et de lire un fichier, le fournisseur crée des dossiers, envoie des fichiers, les supprime et les renomme. Le déplacement vers un autre dossier et le partage ne sont toujours pas proposés : l'application ne propose ni l'un ni l'autre pour aucun disque en ligne. Le coffre-fort est reconnu mais pas déverrouillé.
**Corrigé : Aliyun Drive ne reste plus bloqué vingt secondes avant d'annoncer une connexion interrompue.** La passerelle devant Aliyun Drive n'envoie le corps d'une réponse que si la requête demande un contenu compressé en gzip. Sans cet en-tête de requête, elle répondait avec les seuls en-têtes, retenait le corps pendant une vingtaine de secondes puis coupait la connexion, ce qui vous arrivait comme *la connexion à Aliyun Drive a été interrompue*. Le client HTTP négocie maintenant gzip comme il se doit, lister un dossier prend des millisecondes au lieu d'expirer.
**Corrigé : Une panne distante est désormais signalée avec des mots qui correspondent au disque concerné.** Le message de repli affiché quand un disque en ligne est injoignable nommait un fournisseur fixe. Il nomme maintenant le fournisseur qui a réellement échoué, si bien qu'un problème d'Aliyun Drive ne parle plus d'un autre disque.
**Corrigé : Un téléphone branché apparaît dans l'arborescence, et son fil d'Ariane permet d'y entrer.** Le chemin d'un téléphone dans l'espace de noms de la shell Windows ne peut pas être découpé par l'interface : il contient des séparateurs qui ne sont pas des séparateurs de dossiers, si bien que les niveaux à l'intérieur du téléphone étaient aplatis en une entrée vague *Appareil*. La hiérarchie est maintenant prise auprès de la shell elle-même, niveau par niveau : l'arborescence montre les racines d'appareils qui n'ont même pas de lettre de lecteur, et la barre d'adresse descend à travers les vrais noms de chaque niveau.
**Corrigé : Le code QR de connexion est maintenant lu par les lecteurs d'écran.** L'image n'avait aucune description, elle était donc considérée comme décorative et les lecteurs d'écran la passaient sous silence. Elle porte maintenant une description et elle est annoncée comme n'importe quel élément nommé.
**Ajouté : Les images d'un disque en ligne Aliyun Drive affichent maintenant une miniature.** Les miniatures étaient autrefois produites en lisant l'image depuis le disque, et un fichier situé sur un disque en ligne n'a pas de chemin de disque, si bien qu'aucune image d'un disque en ligne n'a jamais pu s'afficher en aperçu. L'application demande désormais l'image au disque en ligne lui-même, la télécharge elle-même et construit la miniature à partir des octets qu'elle reçoit - exactement comme pour une image locale -, si bien qu'un lien qui expire ou qui refuse un chargement direct ne peut plus casser l'aperçu. Les miniatures distantes sont rangées dans un dossier de cache qui leur est propre, de sorte qu'elles ne sont jamais confondues avec les locales. Aliyun Drive est aujourd'hui le disque en ligne qui peut servir des images de cette façon ; Baidu Netdisk et Quark Netdisk gardent leur icône de fichier habituelle.
**Corrigé : Les images distantes affichent maintenant une miniature dans la vue en vignettes (grille) aussi.** Seule la vue en liste montrait les images distantes ; la vue en grille restait vide alors même que l'application avait déjà récupéré l'image. La taille demandée par la grille oscillait entre quelques valeurs très proches, et chaque oscillation comptait comme une image différente, si bien qu'aucune n'était jamais réutilisée ; la taille est maintenant arrondie à des pas fixes. Un aperçu qui avait échoué une fois était lui aussi considéré comme une réponse définitive et n'était jamais retenté, et une série interrompue laissait derrière elle ses marques « en cours », si bien que la série suivante ne démarrait même pas. Les trois sont corrigés : la vue en grille montre les images distantes, un aperçu échoué est retenté quelques fois, et changer de dossier ne bloque plus la série suivante.
**Corrigé : Un disque en ligne qui ne peut pas être lu le dit maintenant au lieu de ne rien faire.** Quand le disque ne pouvait pas être lu, l'application revenait discrètement au dossier par défaut, si bien que cliquer sur une connexion distante avait l'air de ne rien produire - ni contenu, ni message. L'erreur reste désormais là où elle s'est produite : le volet garde la connexion ouverte et affiche la raison à côté d'elle.
**Corrigé : Un clic sur un fichier d'un disque en ligne ne sélectionne plus deux fichiers.** Un dossier de disque en ligne peut contenir plusieurs fichiers de même nom, mais ils recevaient tous le même chemin, car un chemin se construit à partir du dossier parent plus le nom du fichier. L'application comparait ce chemin pour décider de ce qui était sélectionné, si bien qu'un clic sur l'un des deux les allumait tous les deux. Chaque entrée distante porte maintenant une identité propre, fournie par le disque, et la sélection compare cette identité : exactement le fichier sur lequel vous avez cliqué est celui qui est sélectionné. Renommer, supprimer ou copier plusieurs fichiers d'un dossier de disque en ligne à la fois continue de fonctionner sur le nom du fichier, si bien que deux fichiers partageant le nom ne sont pas encore distingués par ces actions.
**Modifié :** **Le titre des disques en ligne dans le panneau flottant des connexions distantes ne porte plus de rangée de boutons d'ajout.** En survolant *Distant* dans la barre latérale, le titre des disques en ligne affichait trois boutons à côté - *Ajouter un disque en ligne*, *Quark Netdisk* et *Aliyun Drive*. Ils ont disparu : ce panneau sert à ouvrir les connexions que vous avez déjà, et les nouvelles connexions s'ajoutent dans les *Paramètres*, sous *Distant*, où les trois disques en ligne sont regroupés. La section *Connexion distante* garde son propre bouton d'ajout.
## [3.15.0] - November 2026

**Résumé :** Un téléphone ou une clé USB que vous branchez sur l'ordinateur apparaît maintenant dans *Emplacements*, et l'ouvrir depuis l'Explorateur de fichiers Windows vous conduit dans l'appareil au lieu de vous laisser sur une page vide.

### What changed

**Corrigé : Un téléphone branché ou une clé USB apparaît maintenant dans *Emplacements*.** *Emplacements* ne listait jusque-là que les lecteurs que Windows signale comme des volumes de disque ordinaires. Un téléphone branché en MTP n'est pas un de ces volumes, il n'apparaissait donc jamais, et une clé USB pouvait elle aussi être écartée tant que Windows n'avait pas encore indiqué sa taille. La liste des appareils est désormais recueillie à travers le shell de Windows lui-même, si bien qu'un téléphone branché apparaît sous son propre nom et que les lecteurs qui n'annoncent aucune taille ne sont plus écartés. Les téléphones branchés et les clés USB sont regroupés dans une section *Appareils* à part.

**Corrigé : Ouvrir un téléphone depuis l'Explorateur de fichiers Windows ouvre maintenant le téléphone.** Quand Alpha File Manager est défini comme gestionnaire de fichiers par défaut, un double-clic sur un téléphone dans Windows confiait le chemin à l'Explorateur Windows, et l'application avait déjà jeté ce chemin, si bien qu'on retombait sur la page *Emplacements*. Le chemin est désormais conservé et ouvert dans l'application, et les dossiers à l'intérieur du téléphone se parcourent comme n'importe quel dossier.

**Ajouté : Un appareil peut être renvoyé à l'Explorateur de fichiers Windows.** Si un appareil ne peut pas être ouvert dans l'application, le message qui le signale propose désormais de l'ouvrir dans l'Explorateur de fichiers Windows, vous n'êtes donc jamais bloqué.

**Corrigé : Un appareil illisible ne vide plus toute la page *Emplacements*.** Les lecteurs et les appareils branchés sont désormais récupérés côte à côte, si bien qu'un appareil qui ne répond pas n'empêche plus les lecteurs de s'afficher.

## [3.14.1] - November 2026

**Résumé :** Focus Sync peut de nouveau placer le dossier que vous consultez dans les boîtes de dialogue « Ouvrir » et « Enregistrer sous » des autres programmes, et le fichier d'installation embarque désormais l'assistant qui correspond à cette version au lieu d'un ancien.

### What changed

**Corrigé : Focus Sync remplit de nouveau les boîtes de dialogue d'ouverture et d'enregistrement des autres programmes.** La vérification qui décide si un dossier peut être transmis à un autre programme était devenue trop stricte : toute tentative était refusée et le dossier que vous consultiez n'atteignait jamais la boîte de dialogue. Les dossiers qui existent réellement sur le disque passent à nouveau, et le dossier est transmis dès que vous y entrez, si bien que la prochaine boîte de dialogue d'ouverture ou d'enregistrement démarre déjà au bon endroit.

**Corrigé : Focus Sync ne remplit plus le journal avec la même ligne sans fin.** L'assistant répondait à son propre contrôle de santé en écrivant une nouvelle ligne dans le journal chaque fois qu'on le sollicitait, ce qui faisait grossir le journal tout seul et repoussait hors de vue les messages qui comptent. Le contrôle de santé reste désormais silencieux, et seuls les événements réels sont consignés.

**Corrigé : le fichier d'installation embarque maintenant l'assistant actuel au lieu d'un ancien.** L'installateur fournissait encore l'assistant d'une compilation antérieure, si bien que l'installation remettait sur la machine le comportement précédent. Le fichier d'installation contient désormais l'assistant qui correspond à cette version, et l'installateur remplace la copie présente dans votre dossier de données utilisateur.

**Corrigé : Focus Sync garde ses diagnostics lisibles et cesse de transmettre des dossiers qui ne sont pas sur le disque.** Le contrôle de santé s'exécutait toutes les quinze secondes et repoussait le journal sur le côté, si bien que les entrées dont vous aviez besoin sortaient du champ de vision. Le contrôle de santé ne participe plus aux diagnostics, et les dossiers qui n'existent que dans un endroit virtuel - une connexion de disque réseau, par exemple - ne sont plus transmis à l'assistant comme s'il s'agissait de dossiers ordinaires.

**Corrigé : Le même dossier n'est plus placé deux fois dans une boîte de dialogue.** L'assistant pouvait régler le dossier de la boîte de dialogue deux fois : une fois quand l'application lui indiquait quel dossier vous consultiez, et une autre fois quand la boîte de dialogue s'ouvrait d'elle-même. Le dossier n'est désormais réglé qu'une seule fois. Si vous changez de dossier ou si vous déplacez vous-même la boîte de dialogue, la synchronisation continue comme avant.

## [3.14.0] - November 2026

**Résumé :** Quark Netdisk peut maintenant être connecté à côté de Baidu Netdisk : ajoutez-le depuis l’onglet des disques réseau dans *Paramètres* sous *Distant*, connectez-vous une fois dans la fenêtre intégrée, puis parcourez, téléchargez et copiez exactement comme avec Baidu Netdisk.

### What changed

**Ajouté : Quark Netdisk peut être ajouté comme second fournisseur de disque réseau.** Dans l’onglet *Disques réseau* de *Paramètres* sous *Distant*, la section *Ajouter un disque réseau* propose *Baidu Netdisk* et *Quark Netdisk*. Choisissez l’un d’eux et la fenêtre de connexion s’ouvre immédiatement à l’intérieur de l’application. Une fois la connexion réussie, une boîte de dialogue demande le nom de la connexion, le dossier local et le répertoire de départ, indique que vous êtes connecté, et l’enregistrement ajoute la connexion. La connexion enregistrée se comporte comme toute autre connexion distante : lister le dossier racine, entrer dans des sous-dossiers, télécharger un fichier sur votre ordinateur, copier un fichier distant dans un dossier local et le retrouver après un redémarrage. Une connexion Quark et une connexion Baidu peuvent coexister sans se gêner, et lorsque la session enregistrée a expiré, l’application indique qu’il faut se reconnecter au lieu d’échouer en silence.

**Modifié : la page des réglages distants commence désormais par les onglets.** L’introduction qui se trouvait au-dessus des onglets *Disques réseau* et *Connexions distantes* a été déplacée dans les onglets eux-mêmes : l’onglet des disques réseau explique ce qu’est une connexion de disque réseau et l’onglet des connexions distantes explique les autres types de connexion.

**Corrigé : la copie d’un fichier depuis un dossier de disque réseau fonctionne de nouveau.** Un clic droit sur un fichier d’un dossier de disque réseau propose à nouveau *Copier*, et le collage dans un dossier local y dépose le fichier au lieu de ne rien faire.

## [3.13.7] - November 2026

**Résumé :** l'application vous signale désormais lorsqu'un raccourci clavier est déjà détenu par Windows ou par un autre programme - une commande qui ne se déclenchait plus sans raison n'est plus un mystère.

### What changed

**Ajouté : les raccourcis clavier déjà détenus par un autre programme sont désormais signalés.** Une combinaison comme `Ctrl+Shift+P` peut être enregistrée au niveau du système par un autre programme avant même qu'Alpha File Manager ne la voie. La frappe est alors avalée par le système d'exploitation, la commande ne s'exécute tout simplement pas, et rien à l'écran n'explique pourquoi. La liste des raccourcis dans *Paramètres* compare désormais chaque affectation au système d'exploitation et signale celles qui sont déjà prises ; l'éditeur de raccourcis affiche le même avertissement pendant que vous enregistrez une nouvelle combinaison. Les affectations par défaut restent inchangées et un avertissement n'empêche jamais l'enregistrement - il indique que la touche ne fonctionnera que tant que l'autre programme ne tournera pas.

## [3.13.6] - November 2026

**Summary:** The address bar no longer goes blank without a word, and an extension the app would refuse can no longer reach you inside a package.

### What changed

- **Fixed** **The address bar no longer goes blank without saying why** - When the backend returned a directory listing without an entry list, the address bar called `.filter()` on it and threw. That call chain is fire-and-forget, so the failure was swallowed: no error code, no message, just an empty suggestion list while you type a path. Such a payload is now treated as a failed listing, and the address bar falls back to listing the current folder, so suggestions keep coming.
- **Fixed** **Focus Sync can no longer install silently dead** - The app refuses an extension that breaks its sandbox rules, and it refuses it before the extension ever runs: no window, no notification, the feature simply is not there. The check meant to catch this was skipped, because it looked for its scanner inside the source tree - a packaged install does not have one. The check now runs where the code actually is, and every build is verified before it is packaged, so an extension the app would refuse never reaches a user.

## [3.13.5] - November 2026

**Summary:** The focus-sync helper no longer starts on its own at logon - it now belongs to Alpha File Manager and lives exactly as long as the app does. An upgrade also stops the old logon task for good, even when the old helper is running at that moment.

### What changed

- **Fixed** **The focus-sync helper no longer keeps running after Alpha is closed** - The helper used to be started by a logon task and stayed resident, holding its port and watching windows even while Alpha was not open. Alpha now starts it and stops it again, so the helper is alive exactly while the app is.
- **Fixed** **An upgrade no longer leaves the old logon task behind** - The task was removed only after the new helper had been deployed, so a failed deployment left it registered and it could bring the old helper back a minute later. The task is now removed before the helper files are touched, and the installer waits for the old process to exit before replacing its files.

## [3.13.4] - November 2026

**Summary:** Signing in to Baidu Netdisk now happens inside the app, and four defects found while verifying the previous build are fixed: a stale session could be taken for a fresh sign-in, *Test connection* claimed a password had been refused when nothing had been checked, a deleted file only left the listing after pressing *Refresh*, and creating a folder on Baidu Netdisk was rejected by the server because the request carried no form body.

### What changed

- **New** **Baidu Netdisk can be signed in inside the app** - *Use the embedded window to sign in* opens the real Baidu login page in a built-in browser window; scanning the QR code there is enough, the session is picked up automatically and no cookie has to be copied by hand.
- **Fixed** **A stale session is no longer taken for a fresh sign-in** - Each attempt starts from a clean cookie jar, a sign-in that hands back the same session as the one before is refused, and a session the server already treats as signed out is rejected instead of being stored.
- **Fixed** **Saving without a signed-in session is refused** - The form points at *Sign in inside the app* instead of saving an entry that answers every request as signed out, and a sign-in that ends badly (window closed, timed out, session unreadable) now raises a toast instead of leaving one grey line of text.
- **Fixed** ***Test connection* no longer claims the password was refused** - With no stored credential the check reports a missing credential, and the backend's own message appears under the outcome, so a timeout, an expired session and a refused credential no longer read alike.
- **Fixed** **Deleting a remote entry updates the listing immediately** - The entries are removed from the listing before the refresh runs, so the change is visible without pressing *Refresh*.
- **Fixed** **Creating a folder on Baidu Netdisk no longer fails with a protocol error** - The request put every parameter in the query string and sent an empty body, which the server answered with a parameter error; the request now sends a proper form body and a new remote folder is created on the drive itself.
- **Fixed** **A failed remote *New folder* no longer leaves the dialog stuck** - The *Create* button is re-enabled when the operation fails and the dialog stays open for another attempt.
- **Added** **Remote operations now leave traces in the log** - *List*, *Delete* and *Create folder* each log a begin/done pair with the connection, the path, the entry count and the elapsed time.

## [3.13.0] - November 2026

**Summary:** Baidu Netdisk is now a remote connection you can browse like any other server, and the places you reach a remote server from have been rebuilt around that. *Settings* splits net disks and remote connections into two tabs, the dashboard lists the connections you have saved, and the *Locations* page groups everything - volumes first, then net disks, then remote connections.

### What changed

- **New** **Baidu Netdisk can be browsed as a remote connection** - A *Baidu Netdisk* entry joins the remote family next to FTP and SFTP: add it from the cloud icon in the sidebar, give it the cookie of a signed-in session, and the file list opens the disk's own directory tree - listing, creating a folder, renaming, deleting and downloading all go through to the drive rather than to a local folder. The protocol has no host or port of its own - the host is fixed to `pan.baidu.com` over HTTPS and the agent is always a direct connection - so only the cookie is asked for.
- **New** **Settings separates net disks from remote connections** - The *Remote* page in *Settings* is split into two tabs, *Net disk* and *Remote connection*. A connection is filed under the second tab unless its protocol is a net disk, and *Trusted hosts* is shown only where it applies. The *Add connection* page was split the same way and opens on the net disk tab.
- **New** **The dashboard lists the connections you have saved** - The dashboard's *Net disk & remote connections* card now lists the servers you have configured by name instead of sending you to the settings page. Clicking one opens it in the navigator, and the empty state still offers the way to add one.
- **New** **The *Locations* page groups what you can reach** - *Locations* used to be a flat list of volumes. It now has three groups: volumes first, then net disks, then remote connections. A group with nothing in it is not shown at all - no heading, no empty row - so a machine with no net disk configured shows just its volumes.
- **Changed** **The sidebar's cloud icon is the one way in** - The permanent *+* under the cloud icon is gone; the cloud icon's own panel now lists the net disk and remote connection groups and is where *Add connection* lives.
- **Fixed** **The navigator no longer stalls while a global search is running** - The disk I/O of a search submission held the state write lock, so the window's message pump could stop and the navigator would briefly report *not responding*. The I/O now runs off the lock and the status and cancel commands are asynchronous.

## [3.12.2] - November 2026

**Summary:** *Reveal* on a shortcut now opens the folder its target actually lives in, and the three system dialogs that used to interrupt it are gone. The visual-effects defaults in *Settings* now match the specification sheet.

### What changed

- **Fixed** **Revealing a shortcut opens the target's folder** — *Open file location* on a `.lnk` used to do nothing whenever the shortcut pointed at a file rather than a folder: the target was only resolved for folder targets, and when resolving failed the `.lnk` itself was handed to Explorer. The target's path is now read with a two-step lookup that no longer blocks, so the shortcut's real folder opens and the target is selected inside it.
- **Fixed** **The three system dialogs that interrupted it are gone** — *The operation has been aborted*, *The renderer process crashed (window main)* and *Windows can't find the `\` file* no longer show up. The shortcut work now runs off the main thread with a timeout, the shell resolve call that could block forever was dropped, and a shortcut whose target no longer exists quietly falls back to opening the folder the `.lnk` itself sits in instead of being handed to the shell.
- **Changed** **The visual effects defaults now match the specification** — In *Settings > UI appearance > Visual effects* the overlay blur is 0px (was 64px on inner pages and 32px on the home page), the overlay opacity is 0% (was 5%) and the overlay noise is 0% (was 5%). Everything else - overlay media contrast 100%, overlay media brightness 100%, overlay noise scale 0.5, overlay blend mode *Normal*, blend with *Interface*, the three switches, and the style settings' brightness 100% / contrast 100% / dialog backdrop blur 8px - already matched and is unchanged. *Reset visual effects to defaults* on that page returns to these values, and so does a fresh install on first launch. **Existing installations are not migrated automatically** - press *Reset visual effects to defaults* on that page, or set the three values by hand, to pick them up.
## [3.12.1] - November 2026

**Summary:** Two loose ends from 3.12.0 are closed: a shortcut now wears its target's icon whichever icon scheme the file list uses, and the address bar you type into finally writes paths the Windows way. The Focus Sync background component bundled into this build follows the save dialog again.

### What changed

- **Fixed** **A shortcut keeps its target's icon whatever the icon settings are** — 3.12.0 made a `.lnk` show the icon of what it points at, but only while *System icons* were switched on; with the file list drawn from the icon theme instead, every shortcut fell back to the same generic arrow again. Shortcuts now go through the shell whichever scheme the list uses, so what you see is the target's own icon. A shortcut whose target cannot be found still falls back to the generic shortcut icon.
- **Fixed** **The address bar you type into writes paths the Windows way** — The 3.12.0 change covered the file list, the breadcrumb, *Copy path*, the properties panel and the rest, but the address bar editor and the suggestions beneath it still showed `/`. Both now show the native separator - `\` on Windows - while the application keeps a single internal spelling, so what you type, what gets matched and what ends up on the clipboard stay consistent, and the caret stays where you left it while you edit.
- **Fixed** **Focus Sync follows the save dialog again** — The published 3.12.0 installer still carried the older background component, which lost track of the folder when a *Save as* dialog opened and when a folder was shown under a localized name such as *Downloads*, so nothing was written back. This build carries 0.5.18: it resolves localized folder names, no longer trusts a directory change that reports success without having changed anything, and checks the path before writing it.
## [3.12.0] - November 2026

**Summary:** Paths are written the way Windows writes them, the right-click menu can paste a shortcut, and a shortcut shows the icon of the program it points at.

### What changed

- **New** **Paste a shortcut from the right-click menu** — Copy a file or a folder, then right-click a folder and pick *Paste shortcut*: whatever is on the clipboard lands there as a `.lnk` shortcut pointing at it instead of a copy of the file itself. The clipboard is left as it is, so the same content can be pasted into as many folders as you like. The entry appears only when the clipboard actually holds files - a picture on the clipboard cannot become a shortcut - and only where there is a folder to paste into.
- **New** **A shortcut shows the icon of what it points at** — A `.lnk` in the file list used to carry one generic arrow for every shortcut, whatever it pointed at. It now shows the icon of its target, so a shortcut to an executable wears that program's own icon. A shortcut whose target cannot be found - a broken link, or one pointing at a place that no longer exists - falls back to the generic shortcut icon instead of showing nothing at all.
- **Changed** **Paths are written the way Windows writes them** — Every path the application shows you, and every path it hands to the clipboard, now uses the native separator: `\` on Windows, `/` on macOS and Linux. This covers the address bar, the breadcrumb, *Copy path* on a file or a folder, the properties panel, the global search results, tab titles and the drive cards on the dashboard. Remote and virtual locations keep their own spelling, because there the separator is part of the address rather than a separator between folders.
## [3.11.0] - November 2026

**Summary:** Les images peuvent désormais être pivotées et retournées depuis le menu contextuel, la modification étant enregistrée immédiatement ; une icône épinglée à la barre des tâches survit à une mise à jour ; et le menu contextuel des résultats de recherche globale est de retour, « Ouvrir le dossier contenant » compris.

### What changed

**Nouveau :** Pivoter et retourner une image depuis son menu contextuel. Lorsqu’un seul fichier image est sélectionné, le menu contextuel propose *Pivoter à gauche*, *Pivoter à droite*, *Retourner horizontalement* et *Retourner verticalement*. Le choix édite l’image et la réécrit immédiatement dans le même fichier : aucune boîte de dialogue, aucun *Enregistrer sous*, aucune seconde confirmation. La rotation et le retournement sont réciproquement inverses, l’aspect d’origine peut donc toujours être retrouvé en appliquant l’opération inverse. Les quatre entrées n’apparaissent que pour une seule image : ni pour un dossier, ni pour plusieurs fichiers à la fois, ni pour le SVG, qui ne contient pas d’image matricielle à modifier.

**Corrigé :** Une icône épinglée à la barre des tâches ne disparaît plus après une mise à jour. L’installation d’une nouvelle version lançait l’ancien désinstallateur comme si l’on voulait supprimer le programme, et celui-ci retirait aussi l’ancrage dans la barre des tâches. Lors d’une installation par-dessus une version existante, l’ancien désinstallateur transmet désormais le programme au lieu de faire le ménage : l’ancrage, le raccourci du menu Démarrer et l’entrée de démarrage automatique restent en place. Une désinstallation volontaire les retire toujours.

**Corrigé :** Les résultats de recherche globale ont à nouveau leur menu contextuel. La liste des résultats avait été réécrite sous forme de liste légère, et le menu a disparu avec elle : un clic droit sur un résultat ne faisait rien, et « Ouvrir le dossier contenant » — l’entrée qui ouvre le dossier du fichier et le sélectionne — avait disparu également. Le menu est de retour, il porte l’élément sur lequel on a réellement fait un clic droit, et il sait qu’il regarde des résultats de recherche : « Ouvrir dans le dossier contenant » ouvre le dossier dans le volet de navigation voisin et y sélectionne le fichier, tandis que « Ouvrir le dossier contenant » confie l’emplacement à l’Explorateur Windows. Les entrées sans effet possible dans le panneau sont omises plutôt qu’affichées sans action.

**Amélioré :** modifier une grande image ne fige plus la fenêtre. Le traitement se fait en arrière-plan, une notification affiche la progression jusqu’à l’enregistrement de l’image, et un fichier endommagé signale le problème au lieu d’emporter l’application.

## [3.8.0] - October 2026

**Summary:** L aspect *papier d'archive* a connu une seconde série de travaux. Les deux thèmes *Warm Paper* sont plus clairs et moins saturés dans la zone principale, toutes les icônes sont tracées en filet beige clair, les icônes de dossier portent un accent vert sourd, les onglets inactifs sont assombris et bordés d'un liseré beige grisâtre, l'en-tête de liste repose sur un fond plus sombre bordé d'un trait en haut et en bas, et les dossiers comme les fichiers ne partagent plus le même fond. Dans *Vivid*, les boutons de la barre d'outils sont colorés selon leur fonction, les onglets se dimensionnent selon leur titre, et l'icône de l'application a été redessinée dans la palette papier chaud. L'extension *Suivre les chemins* fonctionne de nouveau après une mise à jour.

### What changed

**Amélioré: les thèmes *Warm Paper* ont été réajustés une seconde fois.** La zone principale est plus claire et moins saturée qu'avant. Toutes les icônes sont tracées dans le même filet beige clair, les icônes de dossier portent un accent vert sourd, les onglets inactifs sont assombris et portent un liseré beige grisâtre, l'en-tête de liste repose sur un fond plus sombre avec un trait au-dessus et au-dessous, et le rail d'icônes à gauche est un encre sombre avec des icônes claires.

**Amélioré: les boutons de la barre d'outils sont colorés selon leur fonction.** Dans *Vivid*, chaque bouton en haut à droite prend une couleur qui lui est propre - vue divisée, arborescence, détails, comparer, plus, extensions, recherche, nouveau, filtre - et les boutons à gauche de la barre d'adresse (retour, avant, niveau supérieur, accueil) en reçoivent une chacun. Chaque couleur a été calculée sur la barre de titre de son thème, si bien qu'aucune icône ne descend sous le 3 : 1 que doivent tenir les graphiques sans texte.

**Amélioré: un onglet ne prend que la largeur dont son titre a besoin.** Tous les onglets avaient la même largeur : un nom court laissait un vide et un nom long était à l'étroit. Un onglet grandit maintenant avec son titre jusqu'à un maximum, et un titre encore trop long est coupé par des points de suspension.

**Amélioré: une ligne de dossier et une ligne de fichier ne reposent plus sur le même fond.** Dans la vue liste, une ligne de dossier reçoit sa propre teinte, un peu plus chaude, tandis que les fichiers restent sur la surface nue : une longue liste se lit alors à la forme, sans lire chaque ligne.

**Changement: l'icône de l'application a été redessinée dans la palette papier chaud.** Pour le rail sombre de l'interface, c'est un dossier clair avec un alpha d'encre sombre posé dessus ; pour le programme d'installation et la barre des tâches, c'est un dossier d'encre sombre avec un alpha clair.

**Corrigé: l'extension *Suivre les chemins* fonctionne de nouveau après une installation ou une mise à jour.** L'étape de désinstallation de l'installateur désactivait la tâche planifiée de l'extension, et l'étape d'installation se contentait de la démarrer - ce qui ne peut pas aboutir pour une tâche désactivée. L'installateur active désormais la tâche avant de la démarrer, si bien que l'extension revient d'elle-même après une mise à jour. Si elle ne répond toujours pas, redémarrez une fois l'application.

**Corrigé: le script d'installation de l'extension n'écrit plus un titre de travers.** Le tiret du titre était stocké comme caractère littéral puis relu avec la page de code du système : sous Windows dans une autre langue, le titre de la liste des extensions apparaissait comme un charabia. Le script est désormais en ASCII pur, construit le tiret à l'exécution et répare un titre déjà écrit de travers.

## [3.7.0] - October 2026

**Summary:** Les thèmes de marque ont désormais de la profondeur. *Warm Paper* ne se lit plus comme une seule feuille plate de crème : le rail d’icônes à gauche, les onglets des répertoires ouverts, l’onglet actif, l’arborescence des dossiers, le panneau de détails à droite et la colonne de navigation de la page des paramètres reposent chacun sur leur propre teinte, et l’arborescence des dossiers alterne ligne par ligne. *Énergie vive* peint maintenant les icônes de la barre d’outils dans des couleurs différentes au lieu d’un seul gris, et la vue en liste montre sur chaque entrée la même bordure gauche colorée que la vue en vignettes avait déjà. *Suivre le système* a été conservé sous la forme d’un thème froid fixe nommé *Pin froid*, l’opacité par défaut des superpositions est désormais de 5 %, et l’ensemble a été refait pour que le clair comme le sombre tiennent la route.

### What changed

**Amélioré : les thèmes ont de la profondeur au lieu d’une seule couleur plate.** La fenêtre était jusqu’ici un unique champ crème où seul le texte permettait de distinguer les choses. Maintenant chaque région a sa propre teinte, si bien que l’œil les distingue sans lire : le rail d’icônes à gauche est la surface la plus sombre, les onglets des répertoires que vous avez ouverts passent par une deuxième puis une troisième teinte, l’onglet dans lequel vous êtes se détache au-dessus d’eux, l’arborescence des dossiers alterne entre deux teintes ligne par ligne, le panneau de détails à droite se tient un cran en retrait, et la colonne de navigation de la page des paramètres a une teinte qui lui est propre. Les barres de défilement de l’arborescence des dossiers sont peintes dans la famille de couleurs de *Warm Paper* plutôt que dans le gris du système.

**Amélioré : les icônes de la barre d’outils de *Énergie vive* ont des couleurs différentes.** Les icônes de la barre d’outils de l’explorateur de fichiers étaient toutes dessinées dans la même nuance de gris, ce qui les faisait lire comme une rangée floue. Dans *Énergie vive*, elles prennent maintenant des couleurs différentes selon ce qu’elles font, si bien que vous trouvez le bouton voulu d’un coup d’œil. Les deux thèmes *Warm Paper* gardent leur gris calme, car c’est précisément leur raison d’être.

**Amélioré : la vue en liste montre une bordure gauche colorée.** Dans la vue en vignettes, chaque entrée avait déjà une bande colorée le long de son bord gauche. La vue en liste ne l’avait que comme marque pour les entrées marquées pour la copie ou le déplacement. Maintenant le type de l’entrée - un dossier, une image, une vidéo, un fichier audio, un document, une archive - se lit dans la couleur de cette bordure, dans les deux vues, si bien que les deux se lisent de la même façon.

**Changement : *Suivre le système* est désormais un thème froid fixe nommé *Pin froid*.** Suivre le système d’exploitation faisait que l’application paraissait différente sur chaque machine, ce n’est pas à cela que sert un thème de marque. Le sélecteur ne le propose plus ; à sa place se trouve *Pin froid*, un thème bleu-vert calme qui reste identique partout et tient sa place dans le sélecteur à côté des thèmes chauds. Une installation neuve s’ouvre sur *Papier chaud · Clair*. Si votre thème enregistré était *Suivre le système*, l’application vous bascule sur *Pin froid* au prochain démarrage et ne touche à aucun autre réglage.

**Changement : l’opacité par défaut des superpositions est de 5 %.** Les effets visuels des réglages pouvaient être poussés aussi fort qu’on le voulait, mais la valeur par défaut était trop forte pour lire confortablement le texte par-dessus. Ils démarrent maintenant à 5 %, ce qui garde l’effet visible sans gêner.
## [3.6.7] - October 2026

**Summary:** Le sélecteur de thèmes est plus court et l’apparence par défaut a changé. Les six thèmes de style macOS Finder et l’option intégrée *Clair*, encore inachevée, ont disparu, et l’application s’ouvre désormais sur *Papier chaud (clair)*, l’un des nouveaux thèmes de marque. *Sombre* et *Suivre le système* restent inchangés.

### What changed

**Changement : moins de thèmes et un nouveau thème par défaut.** Le sélecteur proposait jusqu’ici douze apparences intégrées. Les six thèmes de style macOS Finder (macOS Native, Refined Modern et Translucent Glass, chacun en version claire et sombre) sont supprimés, tout comme l’option intégrée *Clair*, encore signalée comme en développement. Il reste *Sombre*, *Suivre le système* et les trois thèmes de marque : *Papier chaud (clair)*, *Papier chaud (sombre)* et *Vivid*. *Papier chaud (clair)* est désormais le thème par défaut : une installation neuve s’ouvre dessus et Ctrl+T alterne entre lui et *Sombre*. Si votre thème enregistré était l’un de ceux qui ont été supprimés, l’application vous bascule sur *Papier chaud (clair)* au prochain démarrage et ne touche à aucun autre réglage.

## [3.6.6] - October 2026

**Summary:** Une mise à jour n’échoue plus lorsque l’application est encore en cours d’exécution. L’installation d’une nouvelle version par-dessus une ancienne pouvait s’interrompre avec « Uninstall was not successfully », même après avoir cliqué sur OK dans l’invite demandant de fermer l’application en cours : l’ancien désinstallateur demandait à l’application de se fermer mais n’attendait jamais qu’elle le fasse vraiment, puis interrogeait le système d’exploitation pour savoir si le programme installé était encore utilisé - la réponse était toujours oui, et il abandonnait. Le programme d’installation ferme maintenant l’application lui-même et attend que le fichier du programme soit réellement libéré avant d’appeler l’ancien désinstallateur, si bien que la question n’est même plus posée.

### What changed

**Corrigé : Le chemin de mise à jour exécute le désinstallateur publié avec la version précédente, et ce désinstallateur ne peut plus être modifié : il est déjà sur les machines que l’on va mettre à jour. Il demandait à l’application en cours de se fermer, revenait immédiatement, puis environ deux secondes plus tard interrogeait le système d’exploitation pour savoir si le programme installé était encore utilisé. La réponse était toujours oui : il affichait alors « L’application est en cours d’exécution, cliquez sur OK pour l’arrêter » ; même après le clic sur OK, l’arrêt pouvait échouer, le désinstallateur abandonnait avec une erreur, et le programme d’installation signalait une désinstallation échouée. Maintenant, le programme d’installation ferme l’application lui-même et attend que le fichier du programme puisse être ouvert en exclusivité - preuve qu’aucun processus ne le retient encore - avant d’appeler l’ancien désinstallateur. L’attente a lieu dans les deux sens : une fois avant l’installation et une fois avant la désinstallation. Résultat : la question n’est jamais posée et la mise à jour se poursuit toute seule.**

**Ajout : trois thèmes de marque.** Le sélecteur de thème propose désormais trois apparences supplémentaires. *Papier chaud (clair)* couvre toute la fenêtre d’un fond crème, les cartes sont presque sans angles, les séparations fines comme un cheveu et les petits titres en serif. *Papier chaud (sombre)* est la même idée en sombre : un noir légèrement chaud plutôt que le gris froid habituel. *Vivid* est la version voyante : des cartes plus arrondies, un rail d’icônes bleu acier sombre à gauche, une bande colorée au bord gauche de chaque carte et un violet électrique en couleur d’accent. Aucun des trois ne change la mise en page : le rail d’icônes garde exactement sa largeur, les panneaux leur largeur, et aucun contrôle ne bouge. Le bleu acier de la marque, absent des six thèmes intégrés, apparaît désormais dans la barre d’état et dans le panneau de détails.

## [3.6.5] - October 2026

**Summary:** Deux choses visibles. Tous les fonds par défaut sont maintenant fournis avec l'installateur et se changent instantanément - l'image de couverture de la page d'accueil est redessinée dès que vous en choisissez une, au lieu d'attendre un téléchargement qui n'aboutit peut-être jamais. Et le sélecteur de thème propose désormais six apparences inspirées du Finder de macOS, en clair et en sombre, à côté de celles qui existaient déjà.

### What changed

**Corrigé : l'image de couverture de la page d'accueil change dès que vous choisissez un fond.** Un clic sur la couverture ouvrait le gestionnaire d'images de fond, mais le choix d'une image n'avait aucun effet visible : le tableau restait inchangé. La raison : tous les fonds par défaut étaient encore récupérés depuis le réseau au moment du clic, si bien que le changement prenait longtemps ou n'arrivait jamais. Ils sont désormais tous dans l'installateur (21 images, environ 24 Mo), la liste s'ouvre sans une seule requête réseau, et la couverture est redessinée en une fraction de seconde - environ 240 ms sur la machine de test.

**Ajouté : six thèmes inspirés du Finder de macOS.** Le sélecteur de thème comporte maintenant trois apparences nouvelles, chacune en version claire et sombre, que l'on peut alterner à tout moment avec les précédentes. *macOS Native* est la plus sobre : fenêtre blanche, barre latérale gris clair, le bleu du système, des séparations d'un cheveu. *Refined Modern* conserve l'accent presque noir que l'application a toujours eu et modifie les couches : coins plus arrondis, ombres plus douces, plus d'air. *Translucent Glass* laisse transparaître l'image située derrière la fenêtre à travers les menus et les fenêtres contextuelles. Les trois thèmes déjà présents - Clair, Sombre et Suivre le système - restent exactement ce qu'ils étaient.

## [3.6.4] - October 2026

**Summary:** Trois choses, dont une invisible. L'application consomme nettement moins de mémoire qu'avant : sur la même machine, le même compte et le même disque, l'espace de travail au démarrage à froid passe de 961,2 Mo à 742,8 Mo (-22,7 %) et le cache sur le disque de 805,58 Mo à 66,21 Mo (-91,8 %). Un plantage du processus de rendu WebView2 ne laisse plus une fenêtre blanche : un chien de garde recharge la page tout seul et ne demande un redémarrage que si la page ne revient pas. Et la recherche globale ne renvoie plus rien pour les requêtes courtes : "pdf", "doc" ou "095" ne trouvaient souvent rien du tout.

### What changed

**Amélioré : l'application consomme nettement moins de mémoire.** Le cache des miniatures de l'interface n'est plus reconstruit à chaque changement de vue (le processus de rendu rend 68 Mo - l'essentiel de la réduction vient de là), la fenêtre cachée Quick View n'est plus démarrée par anticipation (un processus de rendu WebView2 de moins), et un ensemble de changements structurels (index de recherche, surveillance des dossiers, liste virtualisée) prend le relais. Le cache accumulé des miniatures et de l'index de recherche a lui aussi été purgé : 739 Mo de moins sur le disque, reconstruits à la demande.

**Ajouté : un plantage de WebView2 se répare tout seul.** Quand le processus de rendu mourait, la fenêtre restait blanche et la seule issue était de relancer le programme. Un chien de garde le surveille désormais : si le processus de rendu disparaît, ou si l'interface n'envoie plus son signal de vie pendant plus de 20 secondes, la page est rechargée. Si elle revient, il ne se passe rien. Si elle ne revient pas, une boîte de dialogue du système propose de redémarrer le programme - une seule fois par incident.

**Corrigé : les requêtes courtes ne trouvaient rien dans la recherche globale.** Chercher "pdf", "doc" ou "095" renvoyait le plus souvent une liste vide. Le calcul du score revenait tôt sur « le nom contient la requête », si bien que la comparaison par jetons n'avait jamais lieu : une correspondance aussi évidente que "doc" dans "report.docx" n'obtenait que 0,845, alors que le seuil pour une requête de trois caractères est de 0,9 - elle était donc écartée, et la recherche par extension revenait presque toujours vide. Les deux chemins conservent désormais le meilleur des deux scores : une correspondance qui n'est pas en début de nom franchit le seuil. Le seuil lui-même n'a pas changé ; la recherche approximative sur des requêtes courtes reste aussi stricte qu'avant.

## [3.6.3] - October 2026

**Summary:** Three things that were quietly getting in the way. Deleting a file for good now does what you expect when you press Enter — the confirmation used to open with the keyboard focus on *Cancel*, so Enter closed it again and left the file where it was - the only way to confirm was to reach for the mouse. And the list view now separates folders, pictures, videos and other files into groups, the way the thumbnail view already did, so the thing you are looking for is one heading away instead of somewhere in the middle of a long list. Renaming no longer opens a dialog either: the name turns into a field right where it stands, and the arrow keys keep taking you from one file to the next with the field still ready, so a whole pile of files can be renamed in a row.

### What changed

**Fixed: Enter now confirms the permanent delete.** Choosing *Delete from drive* (or pressing Shift+Delete) opens a confirmation with two buttons, *Cancel* and *Delete*. Pressing Enter right after it opened did nothing at all: the keyboard focus landed on the *Cancel* button, so Enter activated Cancel and the dialog closed again without deleting anything. It now confirms the deletion. The rule is deliberately narrow: if the focus is already on a button, Enter keeps its normal meaning, so tabbing to *Cancel* and pressing Enter still cancels, and a second press never deletes anything twice.

**Added: the list view groups entries by type.** The list view showed every entry in one long, unbroken list, which is exactly where the thumbnail view draws a line between folders, pictures, videos and everything else. The list view now draws the same line, and each group gets a heading of its own. The sorting you chose still applies inside each group, the tree layout is untouched, and what the keyboard selects — including a Shift range — follows the order you actually see, so a range stays a range instead of jumping across the headings.

**Added: renaming happens in place.** Pressing F2 — or picking *Rename* in the right-click menu for a single entry — used to open a dialog with the name in it. The name is now edited right where it stands, in the list or in the thumbnail view. Enter keeps the new name, Escape puts the old one back. And the part that matters when a lot of files need renaming: once a name has been changed, the arrow keys still move to the next and the previous entry with the field ready, so a whole run of files can be renamed in a row without going back to the mouse. Bulk renaming, and renaming in the tree layout, keep using the dialog.

## [3.6.2] - October 2026

**Summary:** Copying files to and from a remote server (SFTP, FTP or FTPS) now tells you what is actually happening. Uploading used to fail with nothing but a number in the way — no reason, and no way to tell whether the server had refused the file or the application had quietly skipped it. Pasting files into the remote pane reported *Destination path does not exist*, which was never a statement about the server at all: the remote path was being handed to the local copy engine, which asked the local file system and of course found nothing there. The remote transfer channel now has its own path, shows a progress bar while it works, and asks before it replaces anything.

### What changed

**Fixed: a failed upload now says why it failed.** When the remote already held a file with the same name, the old policy was to skip it silently — the file was left alone and the reason never reached the interface. The result dialog used to show counts and nothing else. It now reports what happened to every file: which ones were transferred, which ones were skipped, which ones failed, and why. A file you chose to skip is no longer listed twice.

**Fixed: pasting into the remote pane no longer reports a path that does not exist.** Pasting into a remote panel sent a `sfm://remote/...` path to the local copy engine, which asked the local file system whether that path exists and was told no, every time. Pasting into a remote panel now goes through the remote transfer channel, and the same rules apply there as for a transfer started from the toolbar.

**Added: a remote transfer now asks before it overwrites anything.** If the remote already has a file with the same name, a dialog lists them and lets you decide one by one — overwrite, or skip. Tick *use the same choice for all files with the same name* and one decision settles the whole batch, which is what you want when you are moving a folder of files across. The files you chose to overwrite are the only ones the application is allowed to replace; nothing else on the server is touched.

**Added: remote transfers show a progress bar.** Uploading or downloading a large tree used to be a wait with nothing to look at. The progress dialog says what is being transferred, how many items are done out of how many, and the totals are worked out before the transfer starts — so the bar moves forward instead of jumping to the end and back to the start again. Downloading a remote file is available from the right-click menu of the remote entry.

## [3.6.1] - October 2026

**Summary:** Dragging a file out to another program now works whether this window is maximized or not. Until now the system-level drag only began once the pointer left this window, and a maximized window covers the whole screen, so the pointer was still "inside" the window while it sat over a chat program in front of it — the file was never handed to the system at all. The application now asks Windows what is actually under the pointer and switches to the system-level drag as soon as the pointer rests on another program. The same pass makes the window you are dragging towards come to the front while the drag runs, and hands the foreground back to it afterwards.

### What changed

**Fixed: a file could not be dragged into another program while this window was maximized.** The system-level drag used to start only when the pointer left the application window. With the window maximized that never happens: the window covers the screen, so a pointer sitting on a chat program in front of it is still within this window's coordinates, and nothing was ever dragged out — the drag simply ended when the button came up. The application now asks Windows what is under the pointer, and as soon as the pointer rests on a different program the file is handed over to the system's own drag-and-drop, which is what lets it land in a chat window. The answer has to hold for a moment before the drag begins, so that merely passing over a window on the way somewhere else does not start a drag by accident. Dragging inside this window is unaffected: a file dropped on a folder here is still moved the way it always was.

**Fixed: the program you are dragging towards now comes to the front, and keeps the focus afterwards.** Windows does not raise the window under the pointer during a system-level drag, and when the drag ends it activates the window the drag came from — which put this application on top of the program you had just dropped the file into. On the new route the application raises the target while the drag is in progress and hands the foreground back to it when the drag ends, so the drop can be seen and the program you dropped into stays in front.

## [3.6.0] - October 2026

**Summary:** A file that Windows refuses to delete can now be dealt with from the right-click menu. Two entries were added. The first one asks Windows which program is holding the file open and shows you its name and process id, so you can tell an editor from a backup tool from a stuck service — and end one of them if that is what you want. The second one deletes the file anyway: it clears the read-only flag, then marks the file so that it disappears the moment the program holding it lets go, and if even that is refused, asks Windows to delete it at the next restart. If none of the three works, it says so plainly instead of pretending the file is gone. Neither entry needs anything extra installed — the Windows APIs that do the work were already part of the application's own dependencies.

### What changed

**Added: the right-click menu can now tell you what is holding a file open.** Delete a file and Windows says the operation cannot be completed because the file is open in another program, and leaves you there. The new *Unlock file* entry asks Windows which programs have the file open and lists them with their process ids. You can end one of them from the same dialog, and the application checks again afterwards whether the file can be deleted now. It never deletes anything itself: it clears what is in the way — the read-only flag and the programs holding the file — and then tells you the file is free.

**Added: the right-click menu can now delete a file that will not delete.** Some files refuse to be deleted no matter what you try: they are read-only, or a program holds them open without allowing the deletion. The new *Delete anyway* entry tries three things in order, cheapest first. It clears the read-only flag. If the file is still held, it marks the file for deletion, which makes it disappear as soon as the program holding it closes — no restart needed. If that is refused as well, it registers the file with Windows to be deleted at the next restart, which needs administrator rights. Every step reports what actually happened: a file that could not be deleted is reported as such, not as a success.

**Improved: the two new entries only appear where they can work.** They are shown on Windows, for a single item at a time, and never for a remote location — a file lock on a remote server is not something this machine can clear — nor for a virtual location or the root of a drive.

## [3.2.11] - October 2026

**Summary:** Alpha File Manager can browse remote servers for real. SFTP, FTP and FTPS connections open a remote folder tree you can walk, the two panes can be told to browse together, files and folders can be uploaded and downloaded, and remote files can be deleted. On top of that, seven rounds of local work landed: a new tab opens on your drives, the drives page shows how full each drive is, columns that have nothing to say were dropped, the remote tree follows the pane you are working in, the delete options became a real menu, and the pane that receives a transfer now shows the result straight away.

### What changed

**Changed: a new tab opens on your drives.** Clicking + used to open your home folder, which is rarely where you want to be. It now opens the locations page -- your drive list -- which is also where you start from when you only want to go somewhere else. The setting still chooses between your drives, your home folder and a folder you pick; only the default moved. Anything you have already chosen yourself is left alone.

**Added: the drives page shows how full each drive is.** In the grid view every drive card is filled from the left in proportion to how much of it is used. The fill comes in three strengths rather than one continuous colour: a faint wash while there is room to spare, a stronger one past 60% used, and a light red, no louder than it needs to be, once less than 20% of the drive is left -- the point at which you start running out. Exactly 20% left is not counted as low. A drive whose size cannot be read is left plain instead of being drawn as an empty one, because "cannot tell" and "empty" are not the same thing.

**Added: a free space column in the list view.** The list view has a Free space column sitting to the right of Size, showing how much room is left on each drive. It is on by default, can be hidden and dragged into place like the other columns, and reads `--` for anything that is not a drive -- "this does not apply" and "there is no room left" are different things, and only one of them should look urgent.

**Changed: the locations page no longer shows a modified time column.** The locations page lists **drives**, and a drive has neither a modified time nor a creation time -- both columns are nothing but dashes, taking up room without saying anything. They are now left out of that page, and "Created" stays out of it even if you turn it on yourself. This is **only for that page**: the global column preferences are untouched, so a normal folder still shows the date columns.

**Changed: the free space column only appears on the locations page.** The free space column added in the previous round shows a dash for every row in **any other folder** -- there are no drive entries there -- so it takes up room without saying anything. It now appears only on the locations page, which really does list drives. Ordinary folders keep their date columns, and the two rules are complementary.

**Fixed: the size column rendered its title twice.** The header read "Size ⓘSize" -- the title was rendered twice, with the icon that explains how size is worked out in between. The cause was a mis-paired `v-if` / `v-else` in the template: the `v-else` on the last button paired with the `<span v-if>` above it rather than with the branch holding the icon, so the size column rendered both the button with the icon and the one without it. The three branches are now mutually exclusive: the title appears once, and the icon and the sort arrows are unchanged.

**Added: remote files can be deleted.** A remote file had no delete entry at all -- the row of quick-action icons was empty for it and there was no "Delete" in the right-click menu, so it could only be looked at. There is now a trash button in that row and a "Delete" entry in the right-click menu. There is no recycle bin on a remote server, so a remote entry gets one "Delete" rather than a "Move to recycle bin" that could not work. It asks once first, and says plainly that there is no recycle bin and the file cannot be recovered. A directory has to be empty first -- neither protocol deletes recursively, and the server refuses a directory that still has things in it; the message then says to empty the directory first. If your account is not allowed to delete, the menu entry is **still there** -- it is never hidden -- and the server's refusal is reported as it is. Whether the delete can happen depends on whether your account is the owner, in the group, or "other" on the server; the front end cannot work that out, and guessing wrong would grey out an entry that would have worked.

**Fixed: the pane you transfer to did not show what you just transferred.** After downloading a remote file to the local pane, or uploading a file or a folder to the remote pane, the pane that **received** the files kept showing what it had before -- the new file only turned up after you refreshed by hand. The receiving pane now reads its directory again as soon as the transfer finishes, so the file is there straight away. It is the pane that refreshes **itself**, and only when the directory it is showing is the one that received the files: if you moved that pane somewhere else in the meantime, it is left alone rather than being re-read into the wrong place. A transfer that was skipped because the target already had a file of that name changed nothing, so nothing is re-read for it.

**Fixed: the tree showed an expanded root with nothing under it.** Switching between a local and a remote pane rebuilds the tree's rows from scratch, and a rebuilt row starts out empty. The record of which directories had already been read, however, was never cleared to match -- so the second time you arrived at the remote tree, the tree believed it had already read that folder and never read it again. The row was expanded, the children were never filled in, and it looked like the remote directory could not be read at all. The record is now cleared whenever a row is rebuilt empty.

**Fixed: the tree did not scroll to the directory you were in.** Choosing a directory is supposed to bring it into view: the row is highlighted, and the tree scrolls to it. The scrolling half never ran. The element that was supposed to be scrolled was the one carrying the right-click menu trigger, and the menu library rebuilds that element in a way that discards the reference to it -- so the code that was meant to move it had nothing to move, and returned quietly instead of failing. The scrolling container is now a separate element the menu library leaves alone, the current directory is read before its position is worked out, and the tree scrolls by the smallest amount that brings the row into view. A row that is already in view is left alone, so a tree you have expanded by hand is not scrolled out from under you.

**Fixed: the tree could sprout extra roots of its own.** When the directory you were in sat more than one level below the tree's root, the folders in between were never read, so the directory you were in could not be found among the tree's rows and was added as a root of its own. The chain of folders between the root and your directory is now read in order, so the tree keeps a single root and your directory stays where it belongs.

**Fixed: the tree kept the local drive list after you moved to a remote pane.** The tree's roots and its highlighted row were being read from two different places. The roots came from the path saved for the tab, which is the local folder you started from; the highlighted row came from the path the pane is actually showing. Once you navigated the remote pane, the two disagreed: the tree still showed `Win (C:)`, `Program (D:)` and the rest, all folded, while the pane was somewhere else entirely. Both now come from the same place, so a remote pane gets a remote tree.

**Fixed: the non-focused pane could steal the tree's selection.** With the window split in two, both panes reported their current directory, and the tree took whichever report arrived last. The remote pane is slower to connect and to read, so its report arrived after the local pane's and replaced the selection with a remote path, while the roots stayed local. Nothing in the remote tree was reachable, so it expanded nothing. Only the pane you are actually working in can change the tree's selection now.

**Fixed: the tree scrolled before the row it was aiming at existed.** The scroll ran as soon as the selected path changed, but at that moment the tree was still the old one -- the remote row had not been drawn yet, so there was nothing to scroll to and the code returned without doing anything, silently. When you came back later and the row was there, nothing scrolled to it. The tree now watches where the selected row sits among the visible rows, and scrolls when that row appears or moves. Scrolling the tree by hand does not move the row, so your own scrolling is not undone.

**Fixed: two features disappeared depending on where you had been.** The list of saved remote connections was only read when the sidebar's remote panel or the settings page happened to open first. Open the navigator straight away and that list was still empty, which took two things with it: the **Permissions** entry in the right-click menu decides whether to show itself by asking which protocol the connection uses, and the tree root labels a remote connection by its name -- with no connection to look up, the menu entry vanished and the root fell back to showing the 32-character connection id instead of the connection's name. Neither reported an error; they just quietly stopped working until you visited a screen that happened to load the list. Connections are now read as part of startup, before the window is shown.

**Fixed: the two delete options could not be clicked.** After you select a file or a folder, the trash icon in the top right used to float out two lines of text -- "Move to recycle bin" and "Delete from drive" -- but they were only a *tooltip*, not a menu: they vanished as soon as the pointer moved away, and there was nothing to click. They are now a real dropdown, with one entry per operation and the keyboard shortcut shown next to each. The Del and Shift+Del shortcuts are unchanged.

**Changed: permissions are picked from a list.** Setting permissions asked you to type the octal digits yourself, where one wrong digit either widens or narrows someone else's access to the file. The field is now a list of the usual modes, each shown with its `rwxr-xr-x` form so you can tell 640 from 644 without leaving the list. Whichever mode the file already has is always in the list, even when it is not one of the usual ones -- opening the dialog and pressing Apply without changing anything leaves the mode exactly as it was. The owner / group / others breakdown below updates as you pick, as before.

**Changed: the remote tree is rooted at the folder you configured.** When you focus a remote pane, the tree now starts at that connection's configured directory rather than at the connection itself, so you see the project you set up rather than having to walk down through the parent folders. The root follows the connection's setting, so it does not move as you navigate -- which is what keeps the tree from rebuilding under you.

**Fixed: the root was labelled with the connection's identifier.** The name shown for a root row was decided once, when the row was built. The tree's root can be worked out immediately, but the label has to wait for the connection list, which loads asynchronously -- and the two do not change the tree's roots, so the row was never rebuilt and the name stayed on the path's last component. For a remote root that last component is the 32-character identifier. Root names are now recalculated once the labels arrive, and are also refreshed if you rename the connection.

**Fixed: three phantom roots appeared above the real one.** Selecting a directory expands the whole chain of ancestors, and that code does not know where the tree's roots are. With the root now being the configured folder, that chain included folders *above* it, and each one that was not already in the tree was added as a root of its own. A path that sits above a root is now left out -- the tree starts at its root, and what is above it is not part of the tree.

**Fixed: going up a level did not move the other pane.** The two panes were lined up by directory name, which works while you are going *down* into a folder that happens to share a name. Going *up* is the case where the names differ: the parent of a local `wp-content` is `E:\website_sbt`, the parent of a remote `wp_root\wp-content` is `…\wp_root`, and no amount of name matching reconciles those. Every time a synchronization has actually succeeded, the pair is now remembered, along with its parent; moving up then follows what was established rather than what is spelled alike. The correspondence is built from what really happened, not from configuration -- a pair is only remembered once the two panes have genuinely agreed on it.

**Fixed: the folder tree did not follow the panes, at all.** The watch that was supposed to mirror the focused pane's path into the folder tree had been referring to a value declared fifty-odd lines further down, with the watch set to run immediately. Vue evaluates such a getter straight away, which meant an error before initialisation was raised and then *swallowed* -- the page kept working, but the watch never recorded a single dependency and so never fired again. The tree has therefore not followed the panes since it was written, for local paths as much as remote ones. It is now declared after what it depends on, and it watches the path rather than the pane's identity, which does not change when the pane navigates on its own.

**Fixed: opening a connection dragged both panes off their configured directories.** Both panes mount and load on their own, in an order that is not fixed. Because synchronized browsing is a saved setting and was on, whichever pane finished first reported "I opened where I was told to" -- and synchronized browsing read that as a deliberate move, sending the other pane to the last segment of its own path. Neither pane ended up where the connection said it should be, and the local one landed on a directory that does not exist. Each pane's first report is now treated as settling rather than as a move, and synchronization only begins once both have settled.

**Fixed: a missing folder on the other side produced an error.** The two panes line up by name, and a matching name is common rather than guaranteed -- a WordPress image ships a stub `wp-content` inside its document root that nothing local corresponds to. The target is now checked before the other pane moves; if it is not there, that pane simply stays put and says nothing.

**Fixed: the remote folder tree never opened.** The ancestor chain walked straight past the connection root and on into paths the tree does not have, so nothing the tree was asked to expand actually existed. The chain now stops at the connection.

**Fixed: synchronized browsing never did anything.** The toggle was wired to a guard meant for the settings menu, one that latches off once you have opened that menu on a folder that has its own settings. Clicking the button did nothing and wrote nothing to disk. It now writes the setting directly.

**Synchronized browsing is now triggered by entering a directory, in either pane.** It used to fire on *selection* in the left pane only. Double-clicking into a folder cleared the selection before it could be read, and the right pane ignored you entirely. Whichever pane you move is the one that drives; the other follows.

**The button moved next to the left/right swap button,** where you asked for it. Both appear only while split view is on.

**The folder tree switches to the remote tree when focus is in a remote directory.** It already knew how to read over SSH -- the only thing missing was a root. The tree is now rooted at the connection, labelled with the connection name rather than its identifier.

**Fixed: opening a connection ignored the path you gave it.** Every connection has an "initial path" field, and it was saved, validated and shown back to you correctly -- but nothing ever read it. Opening a connection built its path from the connection id alone, so the remote pane always landed on the remote root and you had to walk down to your folder by hand every single time. It now opens on the configured path. An initial path of `/` behaves exactly as before.

**A "synchronized browsing" button in the navigator toolbar.** Linked browsing already worked -- select a single folder in the left pane and the right pane follows -- but the only way to reach it was a setting buried at the bottom of the navigator options menu, which is not somewhere you would look after connecting to a remote machine. There is now a button next to the split-view toggle, and it only appears while split view is on, because with a single pane there is nothing to synchronise with.

**Fixed: synchronized browsing dragged the remote pane back to the local machine.** When one pane showed a local folder and the other a remote one, following along handed the remote pane a local path, so the remote pane quietly turned into a local directory. The two panes now line up by folder name when they are on opposite sides, so entering `wp-content` on the local side opens `wp-content` on the remote side. Two local panes, or two remote panes, keep behaving exactly as they did.

**SFTP, FTP and FTPS all read remote directories for real.** Three protocols, one code path per protocol, each building a fresh connection per operation. The remote root of a saved connection is now a real folder listing rather than the local home directory.

**Host keys and certificates are pinned, and the first sighting asks.** The first time you reach a machine you get a prompt showing its fingerprint before anything is trusted -- never silent trust-on-first-use. SSH public keys and X.509 certificates are stored as separate records for the same host and port, so trusting one never implies the other. For FTPS the fingerprint is the certificate's SHA-256 in the same colon-hexadecimal form OpenSSL prints, so you can compare it against what your administrator gave you.

**A certificate that changes is reported as a change, not as a network failure.** A refused certificate reaches you as "you have not trusted this certificate yet" or "this certificate changed", naming the fingerprint you had trusted before, instead of a generic TLS handshake error that sends you off to debug the network.

**Settings gained a "Trusted hosts" section.** Every remembered host is listed with its kind and fingerprint, and each one can be revoked from there. Revoking an FTPS certificate leaves any SSH record for the same machine untouched.

**Fixed: FTPS could crash the app on first use.** Building the TLS client configuration needed a process-level crypto provider. This repository enables two rustls providers at once, which leaves rustls unable to pick one on its own, so the very first FTPS connection panicked before it could report anything. It now installs the provider it uses everywhere it needs one. Connections tested through the "Test connection" button were affected by the same thing.

### Known limits

**Copying into a remote location is not implemented.** The file operation engine still works entirely against the local filesystem, so a remote path handed to it is reported as missing even when it is there and can be browsed. Uploading and downloading are separate entries of their own and they work; what is missing is the everyday vocabulary around them -- copy, cut and paste across the boundary, renaming a remote entry, and creating a new file or folder there. There is no code path for those yet, and the entries that would use one are not offered in a remote location rather than being offered and then failing.

**FTPS file contents are not encrypted yet.** The control channel is protected by certificate pinning, but the data channel uses the server's default, which for explicit FTPS means plaintext file contents in transit. RFC 2228's `PBSZ` / `PROT P` is not sent. This is a recorded trade-off, not an oversight; when it is added it will refuse loudly rather than falling back to plaintext.

**FTPS has never been run against a real server.** It is covered end to end by a stub server that signs a real certificate and upgrades the connection on `AUTH TLS`, which catches the protocol sequencing but not any wording a real server happens to use. SFTP has been run against a real server; FTP and FTPS have not.

### How this release was verified

**The last round was checked on an installed build.** Everything in the 3.2.11 round was measured on a packaged release build rather than a development build: the new tab opening on the drives page, the drive cards showing their fill, the columns that were dropped and the ones kept, the remote file delete and the delete dropdown, and the pane that refreshes itself after a transfer. The last of those was measured against a real SFTP server -- uploading a file, uploading a folder, downloading a file -- and watching the receiving pane pick each one up. The tree work was checked on a packaged build as well: switching to a remote pane replaces the drive list with the remote tree, expands it down to the directory you are in, and scrolls that row into view.

**The earlier rounds were covered by unit tests and fault injection.** The remote browsing work (3.2.5), the connection's initial path and the synchronized-browsing button (3.2.6), the tree following the panes (3.2.7), the races when a connection opens (3.2.8), going up a level (3.2.9) and the remote tree's root (3.2.10) were each written with tests that fail when the behavior breaks, and each one was then checked by deliberately breaking it. They were not each verified one by one on an installed build, and this release does not claim that they were.

**One defect is still open.** Switching to another tab and back could leave the remote tree with nothing but its root. It could not be reproduced on an instrumented build: with a read counter on each row, the whole chain came back intact (`vol1` 16 folders, `@team` 5, `study_platform` 27, `wp_root` 28, `wp-content` 1). Coming back from the remote tab changes which pane is active, and the tree follows the pane you are actually in -- so what was on screen was the local tree, which is the right answer, not a broken remote one. That is one round without a failure, not a fix, and it is not claimed as one.

## [3.2.4] - October 2026

**Summary:** The first stable build of the 3.2 line. The address bar behaves the way Windows Explorer does, split view can swap its two panes, and the thumbnail size control survives a narrow window. This replaces 3.2.1-beta, which was the last published test build.

### The address bar now works the way you expect

Click the address bar and it turns into an edit box with the current path already selected — paste a new path and press Enter to go there. Previously the caret sat at the end, so pasting appended to the old path and produced a mashed-together string. Press End if you would rather extend the existing path, exactly as in Explorer.

Three defects are fixed together, and any one of them on its own is enough to make pasting a path unreliable:

- **A path was only treated as a folder if it ended with a slash.** Paste `D:\photos\2026` without the trailing slash and you got a single search result back instead of the folder. A bare word such as `photos` is still treated as a search term, so name-based lookup keeps working.
- **Enter no longer depends on the list catching up.** Right after you paste, the suggestion list needs a moment to refresh; pressing Enter during that window used to do nothing at all. It now acts on what is in the input box, immediately.
- **Arrow keys still win.** If you arrow down to a particular file and press Enter, that file is what opens — the typed path does not override your choice.

### The suggestion list reads as a small tree

The first row is the directory you are pointing at: flush left, in a heavier weight, and selected when the list opens, so pressing Enter goes straight into it. Subfolders and files sit one indent in, level with each other, connected by a vertical line with a short dash into each icon and closed off at the last row. Subfolders are listed before files, each sorted by name.

### Swap the two panes in split view

With two panes open, a swap button appears to the right of the search box in each pane's toolbar. Click it and the panes trade folders: whatever the left one was showing, the right one shows now, and vice versa. Each pane keeps its own width and its own place in the tab order — only the folder changes. The button is not there with a single pane, because there would be nothing to swap.

If both panes already show the same folder, nothing happens, and that is deliberate: swapping two identical folders is a no-op, and making the panes flicker through a change you cannot see is worse than doing nothing.

### The thumbnail size control survives a narrow window

On a narrow window the toolbar buttons collapse into a single "..." menu holding back, forward, up, locations, refresh, the list/grid toggle and the two create commands. The thumbnail size control had only ever been added to the wide-screen row of icons, so once the window narrowed below 600px there was no way to reach it at all — not hidden, simply absent.

It is now in both places, in the same order: after the list/grid button on the wide toolbar, and after the matching list/grid item in the "..." menu. Both open the same dialog.

### What this release is

3.2.4 is the first stable build of the 3.2 line. The MCP server introduced in 3.2.1-beta comes along unchanged, still read-only. Nothing in this release can move, rename or delete your files.

## [3.1.3] - October 2026

**Summary:** Directory search had two defects that made recursion look unimplemented; both are fixed. Search options now sit where you can watch results change, and split view keeps directories on the left.

### Directory search: recursion genuinely was not working

The most important fix here, caused by two independent problems stacked on top of each other:

- **The traversal cap counted the wrong thing.** The recursive walk had a "stop once we have seen enough" limit, but it counted **entries scanned**, not entries matched, and the limit was 20× the result limit (50 × 20 = 1000 by default). In a photo directory with 43,167 entries the walk therefore stopped at entry 1000 — indistinguishable from "current layer only". It now stops on match count, with the scan-volume safety valve widened separately.
- **Short queries were discarded by the score threshold.** After a filename substring matched, a score gate still applied, and three-character queries demanded 0.9: searching `095` against `20251009_0095_27.jpg` scores only 0.82, so it was **thrown away on the spot**. This was independent of directory size — small directories failed the same way. The score now only ranks results; it no longer gates them.

The previous release note claiming "directory search is now recursive" was therefore not true at the time.

### Search options moved above the results

Show files / show directories / exact match / typo tolerance / result limit used to live in a button plus popover inside the filter box — but the point of adjusting options is to **watch the results change**, and hiding them behind a popover means opening and closing a floating layer on every adjustment. They are now permanently visible above the search results, so ticking one box updates the list below in view.

**Typo tolerance now actually does something** rather than being decoration: the recursive scan also computes a similarity score when the substring misses. With it off, a misspelled query still finds nothing; with it on, it matches — both directions are covered by tests.

Directory search and global search now **use the same set of options**, instead of each behaving its own way.

### Split view after search: directories on the left, search on the right

Opening global search previously pushed the search UI to the left and shoved directories to the right. It is now the other way round: **the left pane keeps the directory view and the right pane switches to search**, matching the "open containing directory" layout.

### Default search depth 7 → 9 levels

Existing installations are migrated to 9 as well — changing only the default has no effect on people who already have 7 written in their local settings. A depth you set yourself is never overwritten.

### Also

- **Right-click "Add to favorites" now asks for a category**: pick an existing one or create one on the spot.

## [3.0.1] - October 2026

**Summary:** Fixes a data-loss bug in batch rename, found while testing 3.0.0.

### Batch Rename

- **Fixed: a rename could silently overwrite a file the rules left unchanged.** When a new name collided with another file in the same batch that no rule modified, that file was never moved aside and the rename landed on top of it. On Windows this happens with no error at all, so the original content was destroyed and could not be undone. Such a collision is now blocked in the preview, with the conflicting row highlighted;
- **Fixed: Title Case no longer rewrites your separators.** `27_gri_r0_c0` came out as `27 Gri R 0 C 0`, because underscores and hyphens were treated as word breaks and replaced with spaces. Original separators are preserved now, and digits are no longer treated as word boundaries;
- **Fixed: case-only changes are no longer reported as "unchanged".** Converting a selection to UPPERCASE or lowercase showed `0` items to change. A case-only rename is a real operation and is now counted and applied;
- **Fixed: rule options from the interface now take effect.** Checkboxes such as *Include extension* did nothing, because the field names sent to the backend did not match the ones it expected;
- **Numbering is easier to reach.** Numbering only supplies `{n}` for template rules and never renames on its own, which surprised people. A one-click *Add a template rule* button now sits next to it, pre-filled with `{n}-{name}`;

## [3.0.0] - October 2026

**Summary:** The first official release under the Alpha File Manager brand. Adds batch rename, makes drives identifiable in the narrow sidebar, and ships a substantially hardened dialog focus sync extension.

This release also renames the product from Sigma File Manager to **Alpha File Manager** throughout the interface, installer, and error messages. The underlying project lineage is unchanged; existing settings and layouts carry over.

### Batch Rename

Rename many files in one directory at once, with a live preview before anything touches disk.

- **Entry point**: select two or more items, right-click, and choose `Batch rename`. Single selection keeps using the existing `Rename` action;
- **Rules**: find and replace (optionally case-sensitive, optionally including the extension), case conversion (UPPERCASE, lowercase, Title Case, camelCase, snake_case, kebab-case), template names, numbering, and extension changes. Rules apply in the order shown and can be reordered;
- **Template variables**: `{name}`, `{ext}`, `{parent}`, `{size}`, `{date}`, `{n}`, with `{date:YYYYMMDD}` formatting and local time;
- **Live preview**: every entry shows its current and proposed name as you type. Entries that do not change are dimmed;
- **Conflict safety**: a new name that collides with a file outside the batch is blocked rather than overwritten; two entries that would end up with the same name are blocked and named; swap cycles such as `a -> b` and `b -> a` are resolved automatically through a two-pass rename with no user-visible temporary files;
- **Undo**: the last 10 batches are recorded and can be reverted, including batches that failed partway through. Reverting re-checks for collisions and refuses rather than overwriting later changes;

Numbering supplies the value for `{n}` and does not rename on its own; pair it with a Template rule.

### Drive Labels In The Sidebar

Disks in the narrow sidebar are now distinguishable at a glance.

- **Short label on the icon**: each drive icon carries a short label derived from its mount point — `C`, `D`, or the share name for network paths;
- **Why it matters**: the sidebar column is only 24px wide and every drive icon looks alike, so it was impossible to tell partitions apart;
- **Themed outline**: the label uses a 2px stroke in the sidebar's own background colour with `paint-order: stroke fill`, so the icon lines are knocked out behind the glyph. It stays legible in both light and dark themes;

Folder tree panels also start slightly wider, so directory names are readable without dragging the divider.

### Dialog Focus Sync

The Focus Sync extension (`kizemo.focus-sync`) reaches version 0.5.8 with a set of correctness fixes. It navigates Windows file dialogs — including Save As in other applications — to the folder currently focused in Alpha File Manager.

- **No more duplicate writes**: a dialog is no longer navigated twice about 900ms apart, which previously made the address bar visibly jump;
- **Window activation races**: Windows routes activation through a short-lived `ForegroundStaging` window. The extension now waits for the dialog to be foreground again (up to 500ms) instead of giving up and falling through to a path that never actually navigated;
- **Honest restore reporting**: restoring the filename field is now verified by reading the value back. A failed restore returns false instead of reporting success;
- **Cleaner diagnostics**: the trace ring is no longer saturated by health-check polling, so a lost push is distinguishable from a callback that never fired. Dead window handles are reaped on sight instead of accumulating;
- **Sidecar safety**: running the test suite no longer force-kills a sidecar you are actively using;

### Branding

- The application is now **Alpha File Manager** in the interface, the installer, window titles, and error messages;
- The install, upgrade, and uninstall paths are stable across 2.2.x and 3.0.0 — upgrading in place preserves your settings, layouts, and shortcuts;

## [2.2.0] - July 2026

**Résumé :** Intégration du presse-papiers système aux autres applications, sélection par cadre, vue fractionnée liée, gestion des liens, archives ZIP protégées par mot de passe, propriétés natives sous Windows, enrichissement de l'API des extensions, prise en charge de l'hébreu et améliorations du navigateur.

- [Nouvelles fonctionnalités](#nouvelles-fonctionnalités)
  - [Intégration du presse-papiers système](#intégration-du-presse-papiers-système)
  - [Sélection par cadre](#sélection-par-cadre)
  - [Vue fractionnée liée](#vue-fractionnée-liée)
  - [Gestion des liens](#gestion-des-liens)
  - [Fenêtre Propriétés native](#fenêtre-propriétés-native)
  - [Redimensionnement et réorganisation des colonnes de la vue liste](#redimensionnement-et-réorganisation-des-colonnes-de-la-vue-liste)
  - [Adresse racine « Emplacements »](#adresse-racine-emplacements)
- [Extensions](#extensions)
  - [API et vues des extensions](#api-et-vues-des-extensions)
- [Nouveaux paramètres](#nouveaux-paramètres)
- [Nouveaux raccourcis](#nouveaux-raccourcis)
- [Nouvelles langues](#nouvelles-langues)
- [Améliorations UX](#améliorations-ux)
  - [Extraction d'archives](#extraction-darchives)
  - [Tri de la grille](#tri-de-la-grille)
  - [Extensions shell](#extensions-shell)
  - [Mémoire de session](#mémoire-de-session)
  - [Performances du navigateur](#performances-du-navigateur)
  - [Page d'accueil et menus contextuels](#page-daccueil-et-menus-contextuels)
- [Améliorations de l'interface](#améliorations-de-linterface)
- [Corrections de bugs](#corrections-de-bugs)

### Nouvelles fonctionnalités

#### Intégration du presse-papiers système

Vous pouvez désormais copier et coller des fichiers, des dossiers et des images entre Sigma File Manager et d'autres applications à l'aide du presse-papiers système.

- **Transfert de fichiers entre applications** : copiez ou coupez des éléments dans SFM et collez-les dans des applications comme l'Explorateur de fichiers, ou collez des chemins et fichiers copiés depuis d'autres applications dans le navigateur avec `Ctrl+V` ;
- **Collage d'images** : collez des images copiées depuis des navigateurs et d'autres applications directement dans un dossier ;
- **Dialogues de conflit** : lorsque les éléments collés existent déjà, choisissez `Renommer` ou `Fusionner`, et résolvez les conflits individuels avec Remplacer, Ignorer, Conserver les deux ou Appliquer à tous ;
- **Barre d'outils du presse-papiers** : aperçu facultatif, dans la barre d'outils, des images et chemins de fichiers copiés dans d'autres applications ;

Vous pouvez afficher ou masquer la barre d'outils dans `Paramètres > Apparence de l'interface > Presse-papiers`. Le collage avec `Ctrl+V` reste possible lorsqu'elle est masquée.

![system-clipboard](./public/changelog/assets/2.2.0/system-clipboard.webp)

#### Sélection par cadre

Faites glisser le pointeur sur un espace vide du navigateur pour sélectionner plusieurs éléments à l'aide d'un cadre de sélection.

- **Touches de modification** : maintenez `Ctrl` ou `Shift` pour ajouter des éléments à la sélection actuelle ; maintenez `Alt` pour l'inverser ;
- **Sélection facilitée** : augmentez éventuellement l'espacement des listes et des grilles afin de disposer de plus de place pour commencer le glissement ;

Activez cette fonction dans `Paramètres > Général > Vue des fichiers > Activer la sélection par cadre`.

![box-selection](./public/changelog/assets/2.2.0/box-selection.webp)

#### Vue fractionnée liée

Le nouveau mode de vue fractionnée `Liée` simplifie les flux de travail en colonnes : un clic sur un dossier dans le premier volet affiche son contenu dans le second.

Le mode indépendant `Fractionnée` existant reste inchangé. Sélectionnez le mode dans le menu d'options du navigateur, sous `Mode de vue fractionnée`, ou affichez et masquez la vue fractionnée avec `Ctrl+S`.

L'icône du panneau d'informations a également été mise à jour pour la distinguer plus facilement de l'icône de la vue fractionnée.

![linked-split-view](./public/changelog/assets/2.2.0/linked-split-view.webp)

#### Gestion des liens

Créez et inspectez des liens du système de fichiers depuis le navigateur.

- **Créer un lien** : créez des liens symboliques, des raccourcis, des liens physiques et des jonctions depuis le menu contextuel (`Créer un lien`) ;
- **Colonnes de lien** : colonnes de liste optionnelles pour Type, Liens, Cible du lien et État du lien (`Valide`, `Rompu`, `Inconnu`, `Non pris en charge`) ;
- **Comportement à l'ouverture** : les raccourcis de répertoire et les dossiers de liens symboliques donnent accès à leur cible ; les autres cibles de lien s'ouvrent avec l'application par défaut ;

![link-handling](./public/changelog/assets/2.2.0/link-handling.webp)

#### Fenêtre Propriétés native

Sous Windows, ouvrez la boîte de dialogue système native `Propriétés` pour les éléments sélectionnés depuis le menu contextuel, le menu d'actions, `Alt+Enter` ou `Alt` + double-clic.

![native-properties](./public/changelog/assets/2.2.0/native-properties.webp)

#### Redimensionnement et réorganisation des colonnes de la vue liste

Les colonnes de la vue liste peuvent être redimensionnées et réorganisées selon vos besoins.

- **Redimensionner** : faites glisser les bords des colonnes pour modifier les largeurs ;
- **Ordre et visibilité** : gérez l'ordre et la visibilité depuis le menu `Colonnes` de l'en-tête de la liste ;
- **Options de largeur** : `Remplir la largeur disponible` et `Définir les largeurs minimales` ;

![list-column-resize](./public/changelog/assets/2.2.0/list-column-resize.webp)

#### Adresse racine « Emplacements »

L'adresse racine `Emplacements` permet d'accéder rapidement aux lecteurs et aux emplacements virtuels.

- **Barre d'adresse** : remontez d'un niveau depuis la racine d'un lecteur ou ouvrez `Emplacements` depuis la barre d'adresse ou l'éditeur d'adresse ;
- **Favoris et étiquettes** : les emplacements peuvent être ajoutés aux favoris et recevoir des étiquettes comme les autres répertoires ;
- **Vue fractionnée** : particulièrement utile pour changer de lecteur entre les volets sans quitter le navigateur ;

![root-locations-address](./public/changelog/assets/2.2.0/root-locations-address.webp)

### Extensions

#### API et vues des extensions

Les extensions bénéficient de fonctionnalités supplémentaires offertes par l'hôte et de nouveaux composants d'interface.

- **Binaires locaux** : configurez les dépendances des extensions avec une installation automatique ou en sélectionnant manuellement des binaires locaux (`Extensions > Dépendances`) ;
- **Requêtes HTTP** : les extensions peuvent effectuer des requêtes HTTP vers les hôtes autorisés par leur manifeste ;
- **Contrôle de la vue** : les extensions peuvent appliquer les préférences de disposition et de tri du navigateur (avec l'autorisation d'accès à la vue) ;
- **API du presse-papiers** : les extensions peuvent lire et écrire dans le presse-papiers (avec autorisation) ;
- **Vue liste-détail** : nouveau modèle d'interface pour les extensions, avec une liste dotée d'une fonction de recherche et un volet de détail ;

![extension-local-binaries](./public/changelog/assets/2.2.0/extension-local-binaries.webp)

![extension-dependency-config](./public/changelog/assets/2.2.0/extension-dependency-config.webp)

![extension-list-detail](./public/changelog/assets/2.2.0/extension-list-detail.webp)

![extension-http-api](./public/changelog/assets/2.2.0/extension-http-api.webp)

### Nouveaux paramètres

- **Activer la sélection par cadre** : faire glisser le pointeur depuis un espace vide pour sélectionner plusieurs éléments ;
  `Paramètres > Général > Vue des fichiers > Activer la sélection par cadre`
- **Augmenter les espacements de la vue des fichiers** : augmenter l'espacement des listes et des grilles pour faciliter la sélection ;
  `Paramètres > Général > Vue des fichiers > Augmenter les espacements de la vue des fichiers`
- **Garder la fenêtre Aperçu rapide en mémoire** : conserver l'Aperçu rapide en mémoire pour qu'il s'ouvre instantanément (utilise environ 200 Mo) ;
  `Paramètres > Général > Performances > Garder la fenêtre Aperçu rapide en mémoire`
- **Garder la fenêtre Impression en mémoire** : conserver la fenêtre Impression en mémoire pour qu'elle s'ouvre instantanément (utilise environ 200 Mo) ;
  `Paramètres > Général > Performances > Garder la fenêtre Impression en mémoire`
- **Barre d'outils du presse-papiers pour les images externes** : afficher la barre d'outils du presse-papiers pour les images copiées dans d'autres applications ;
  `Paramètres > Apparence de l'interface > Presse-papiers`
- **Barre d'outils du presse-papiers pour les chemins externes** : afficher la barre d'outils du presse-papiers pour les chemins de fichiers copiés dans d'autres applications ;
  `Paramètres > Apparence de l'interface > Presse-papiers`
- **Taille dynamique du panneau d'informations** : laisser la taille du panneau d'informations s'adapter ou désactiver cette fonction en le redimensionnant manuellement ;
  `Paramètres > Apparence de l'interface > Panneau d'informations > Taille dynamique du panneau d'informations`
- **Afficher l'image en taille réelle dans l'aperçu du panneau d'informations** : afficher les images en pleine résolution dans le panneau d'informations ;
  `Paramètres > Apparence de l'interface > Panneau d'informations > Afficher l'image en taille réelle dans l'aperçu du panneau d'informations`
- **Couper le son de l'aperçu vidéo par défaut** : couper le son des aperçus vidéo du panneau d'informations lors de la navigation ;
  `Paramètres > Apparence de l'interface > Panneau d'informations > Couper le son de l'aperçu vidéo par défaut`
- **Lire automatiquement les aperçus vidéo** : lire automatiquement les vidéos dans le panneau d'informations lorsqu'elles sont sélectionnées ;
  `Paramètres > Apparence de l'interface > Panneau d'informations > Lire automatiquement les aperçus vidéo`

### Nouveaux raccourcis

- **Propriétés natives** (`Alt+Enter`) : ouvrir la fenêtre Propriétés native pour les éléments sélectionnés sous Windows ;

### Nouvelles langues

- **Hébreu** (`עברית`) : traduction complète avec prise en charge de la disposition de droite à gauche (`Paramètres > Général > Langue`) ;

### Améliorations UX

#### Extraction d'archives

L'extraction ZIP prend désormais en charge les archives chiffrées et les noms de fichiers utilisant un encodage autre que UTF-8.

- **Archives ZIP protégées par mot de passe** : saisissez le mot de passe de l'archive lorsque l'extraction le demande ;
- **Encodage des noms de fichiers** : choisissez l'encodage dans `Options d'extraction d'archives` ; la détection automatique est privilégiée et les encodages régionaux regroupés servent de solutions de repli ;

![archive-extraction-options](./public/changelog/assets/2.2.0/archive-extraction-options.webp)

![archive-extraction-encoding](./public/changelog/assets/2.2.0/archive-extraction-encoding.webp)

#### Tri de la grille

La disposition en grille dispose désormais de ses propres options de tri dans le menu d'options du navigateur.

- **Trier par** : Nom, Éléments, Taille, Modifié, Créé, Étiquettes, Type, Liens et État du lien ;
- **Direction** : croissante ou décroissante, enregistrée séparément du tri de la vue liste ;

![grid-sorting](./public/changelog/assets/2.2.0/grid-sorting.webp)

#### Extensions shell

Le menu contextuel peut charger les actions d'extensions shell modernes enregistrées par d'autres applications sous `Extensions shell`.

![shell-extensions](./public/changelog/assets/2.2.0/shell-extensions.webp)

#### Mémoire de session

Les positions de défilement et les onglets actifs sont restaurés lorsque vous quittez une page ou un volet et y revenez pendant la même session.

#### Performances du navigateur

La navigation dans les grands dossiers et les médias est plus rapide et utilise moins de mémoire.

- **Premier chargement** : les répertoires se chargent plus rapidement lors de leur première ouverture ;
- **Chargement des icônes** : les icônes personnalisées et système s'affichent plus rapidement ;
- **Défilement dans les listes** : défilement plus fluide dans les grands répertoires ;
- **Aperçus multimédias** : les aperçus d'images, GIF et vidéos sont plus réactifs et utilisent moins de mémoire ;
- **Indexation** : indexation de la recherche globale plus stable ;

#### Page d'accueil et menus contextuels

- **Déconnecter** : déconnectez les partages réseau ou les supports amovibles depuis le menu contextuel lorsque cette fonction est prise en charge ;
- **Fermer tous les doublons** : le menu d'onglets `Fermer tous les doublons` ferme désormais tous les chemins ouverts en double dans l'espace de travail, et pas seulement les doublons de l'onglet actuel ;
- **Annulation de la sélection par clic droit** : un clic droit sur l'arrière-plan vide du navigateur annule la sélection active avant d'ouvrir le menu contextuel de l'arrière-plan ;
- **Actions de l'accueil** : les menus contextuels de la page d'accueil se ferment après l'exécution d'une action, `Ouvrir dans un nouvel onglet` ouvre le navigateur et la barre d'onglets défile automatiquement jusqu'aux nouveaux onglets ;
- **Zone de glissement de la fenêtre** : sur les barres de titre de type Linux, la zone de glissement recouvre les boutons de la barre d'outils afin de faciliter le déplacement de la fenêtre ;

![window-drag-region](./public/changelog/assets/2.2.0/window-drag-region.webp)

### Améliorations de l'interface

- **Indicateur de volet actif** : marqueur plus clair du volet actif dans la barre d'état lorsque la vue fractionnée est activée ;
- **Panneau d'informations redimensionnable** : faites glisser les séparateurs pour modifier la largeur du panneau d'informations et la répartition entre aperçu et détails ;
- **Panneau d'informations compact** : disposition des propriétés plus dense dans le panneau d'informations ;
- **Actions du menu contextuel** : `Modifier la carte` s'affiche sous forme de bouton d'action et tous les boutons d'action sont globalement plus petits ;
- **Style du navigateur** : disposition adaptative améliorée, onglets actifs mieux mis en évidence dans la vue fractionnée et vue des extensions remaniée dans la palette de commandes ;
- **Disposition RTL** : alignement plus propre pour les langues de droite à gauche ;

![resizable-info-panel](./public/changelog/assets/2.2.0/resizable-info-panel.webp)

![compact-info-panel](./public/changelog/assets/2.2.0/compact-info-panel.webp)

### Corrections de bugs

- **Taper pour rechercher** : la recherche rapide s'active désormais avec les dispositions de clavier non latines ;
- **Chargement des répertoires** : les entrées ne changent plus d'ordre à la fin du chargement d'un répertoire ;
- **Icônes personnalisées** : les icônes personnalisées ne s'affichent plus avec un retard perceptible ;
- **Cartes de grille** : les cartes de la disposition en grille ne changent plus de taille pendant le chargement ;
- **Barre de défilement de la grille** : la barre de défilement de la grille ne se cache plus derrière les en-têtes fixes ;
- **Sélection rapide** : la sélection rapide de fichiers n'ouvre plus de fichier par inadvertance ;
- **Raccourci terminal** : `Alt+T` ouvre désormais un terminal pour l'entrée sélectionnée, et non pour le répertoire courant ;
- **Ouverture de fichiers** : les fichiers s'ouvrent désormais depuis le bon répertoire de travail ;
- **Partages SMB** : les fichiers des partages SMB peuvent de nouveau être ouverts ;
- **Chemins WSL** : la gestion des chemins UNC de l'hôte WSL sous Windows a été corrigée, y compris celle de `//wsl.localhost` comme liste virtuelle de distributions ;
- **Gestionnaire de fichiers par défaut** : le réglage reste disponible pour les installations Windows directes ; la version Microsoft Store l'affiche désormais comme indisponible ;
- **AppImage (Linux)** : l'erreur `Could not create default EGL display: EGL_BAD_PARAMETER` a été corrigée ;
- **Installation d'extensions (Linux)** : les échecs d'installation des extensions contenant plusieurs fichiers dans leur répertoire `dist` ont été corrigés ;
- **Détails d'extension** : l'alignement de la page de présentation a été corrigé ;
- **Réveil de l'appareil** : l'application ne reste plus bloquée en cours de chargement après le réveil de l'appareil ;
- **Notifications de mise à jour** : les notifications de mise à jour ne s'affichent plus pour les versions non publiées ;
- **RTL** : les problèmes de disposition de droite à gauche ont été corrigés ;
- **Traductions** : les chaînes de traduction manquantes ou incorrectes ont été corrigées ;

---

## [2.1.0] - May 2026

**Résumé :** Améliorations des performances du navigateur, miniatures générées, thèmes d'extensions, impression, aperçus de fichiers, nouveaux raccourcis, améliorations de l'éditeur d'adresse, refonte du centre d'état et ajustements des onglets et de la navigation.

- [Nouvelles fonctionnalités](#nouvelles-fonctionnalités)
  - [Impression](#impression)
  - [Déposer des fichiers sur les onglets](#déposer-des-fichiers-sur-les-onglets)
  - [Aperçu de fichiers dans le panneau d'informations](#aperçu-de-fichiers-dans-le-panneau-dinformations)
  - [Colonnes de liste du navigateur](#colonnes-de-liste-du-navigateur)
- [Extensions](#extensions)
  - [Thèmes d'application depuis les extensions](#thèmes-dapplication-depuis-les-extensions)
  - [Thèmes d'icônes depuis les extensions](#thèmes-dicônes-depuis-les-extensions)
- [Nouveaux paramètres](#nouveaux-paramètres)
- [Nouveaux raccourcis](#nouveaux-raccourcis)
- [Améliorations UX](#améliorations-ux)
  - [Performances des grands répertoires](#performances-des-grands-répertoires)
  - [Recherche rapide](#recherche-rapide)
  - [Éditeur d'adresse](#éditeur-dadresse)
  - [Centre d'état](#centre-détat)
  - [Navigation et onglets](#navigation-et-onglets)
  - [Gestion des raccourcis](#gestion-des-raccourcis)
- [Améliorations de l'interface](#améliorations-de-linterface)
- [Corrections de bugs](#corrections-de-bugs)

### Nouvelles fonctionnalités

#### Impression

Les fichiers sélectionnés peuvent être imprimés directement depuis le navigateur à l'aide du menu contextuel, du menu d'actions ou de `Ctrl+O`.

- **Formats pris en charge** : images, PDF, formats texte ;
- **Fermeture rapide** : fermez la vue d'impression avec `Escape` ;

![printing](./public/changelog/assets/2.1.0/printing.webp)

#### Déposer des fichiers sur les onglets

Faites glisser des fichiers ou répertoires sur les onglets pour les déplacer ou les copier dans le répertoire d'un autre onglet.

- **Onglets comme cibles de dépôt** : les onglets deviennent des cibles de dépôt lors du glissement de fichiers dans le navigateur ;
- **Activation au survol** : le survol d'un onglet pendant le glissement permet de basculer vers cet onglet avant le dépôt ;
- **Onglets fractionnés** : les groupes d'onglets de répertoire conservent leur comportement de dépôt normal ainsi que la structure des onglets en vue fractionnée ;

![file-drop-to-tabs](./public/changelog/assets/2.1.0/file-drop-to-tabs.webp)

#### Aperçu de fichiers dans le panneau d'informations

Le panneau d'informations peut désormais afficher un aperçu de tous les types de fichiers pris en charge par l'Aperçu rapide, et plus seulement des images et des vidéos.

- **Aperçus média** : les images utilisent des miniatures générées, les vidéos et les fichiers audio disposent de commandes natives et les PDF s'affichent directement dans le panneau ;
- **Aperçus texte** : les fichiers texte affichent un aperçu décodé compact avec une limite de taille raisonnable ;
- **Solutions de repli** : les fichiers et dossiers non pris en charge conservent une simple icône générique ;

![info-panel-file-preview](./public/changelog/assets/2.1.0/info-panel-file-preview.webp)

#### Colonnes de liste du navigateur

La vue liste offre davantage de colonnes facultatives et permet de gérer plus facilement les métadonnées directement dans la liste.

- **Colonne `Créé`** : afficher la date de création et trier les éléments selon celle-ci ;
- **Colonne `Étiquettes`** : afficher les étiquettes directement dans la vue liste et les ajouter, les supprimer ou les modifier depuis cette colonne ;

![navigator-list-columns](./public/changelog/assets/2.1.0/navigator-list-columns.webp)

### Extensions

#### Thèmes d'application depuis les extensions

Les extensions peuvent désormais proposer des thèmes de couleurs complets pour l'application. Les extensions de thème installées apparaissent dans le sélecteur de thèmes.

#### Thèmes d'icônes depuis les extensions

Les extensions peuvent désormais proposer des thèmes d'icônes pour les dossiers et les fichiers du navigateur.

- **Choix séparés** : choisissez séparément les thèmes d'icônes des dossiers et des fichiers dans `Paramètres > Apparence de l'interface > Thème d'icônes` ;
- **Thèmes intégrés et d'extensions** : utilisez les thèmes d'icônes par défaut ou système intégrés, ou tout thème fourni par une extension activée ;
- **Règles d'association** : les thèmes fournis peuvent définir des icônes selon l'extension ou le nom du fichier, le nom du dossier et l'état ouvert ou fermé du dossier ;

### Nouveaux paramètres

- **Texte en gras de l'onglet actif** : mettre le titre de l'onglet actif en gras (`Paramètres > Onglets > Apparence des onglets > Texte en gras de l'onglet actif`) ;

![bold-active-tab-text-setting](./public/changelog/assets/2.1.0/bold-active-tab-text-setting.webp)

### Nouveaux raccourcis

- **Basculer la vue fractionnée** (`Ctrl+S`) : afficher ou masquer la vue fractionnée dans le navigateur ;
- **Restaurer l'onglet fermé** (`Ctrl+Shift+T`) : restaurer le dernier groupe d'onglets fermé ;
- **Créer un fichier / répertoire** (`Ctrl+Shift+M` / `Ctrl+Shift+N`) : créer un nouveau fichier ou répertoire dans le répertoire courant ;
- **Imprimer le fichier sélectionné** (`Ctrl+O`) : imprimer le fichier sélectionné ;
- **Ouvrir le chemin copié** (`Ctrl+Shift+V`) : ouvrir un chemin valide depuis le presse-papiers ;
- **Passer d'une page à l'autre** (`Alt+1` - `Alt+5`) : basculer entre Accueil, Navigateur, Tableau de bord, Paramètres et Extensions ;
- **Parcourir l'historique des répertoires** (`Alt+Left` / `Alt+Right`) : revenir en arrière ou avancer dans l'historique du navigateur ;
- **Aller au répertoire parent** (`Alt+Up`) : aller au répertoire parent ;
- **Boutons latéraux de la souris** (`Mouse Button 4` / `Mouse Button 5`) : naviguer en arrière et en avant avec les boutons latéraux de la souris ;

![create-file-directory-shortcuts](./public/changelog/assets/2.1.0/create-file-directory-shortcuts.webp)

![navigator-shortcuts](./public/changelog/assets/2.1.0/navigator-shortcuts.webp)

### Améliorations UX

#### Performances des grands répertoires

La navigation, la recherche rapide et les dossiers contenant beaucoup de médias sont plus réactifs et utilisent moins de mémoire.

- **Miniatures générées** : les miniatures d'images et de vidéos sont générées dans des dimensions réduites au lieu de charger le fichier multimédia complet dans chaque carte ;
- **Images progressives** : les cartes d'images de la grille peuvent afficher une miniature floue en basse résolution avant que la miniature finale soit prête ;
- **Annulation de la génération** : la génération de miniatures peut être annulée lorsque le dossier ou les entrées visibles changent ;
- **Performances de rendu** : dans les grands répertoires, les entrées sont rendues plus efficacement et l'Aperçu rapide utilise des miniatures générées dans une liste virtuelle ;

![low-res-image-thumbnail-preview](./public/changelog/assets/2.1.0/low-res-image-thumbnail-preview.webp)

#### Recherche rapide

La recherche rapide dispose maintenant de deux modes : passif et actif :

- **Mode passif** : il s'active automatiquement lorsque vous commencez à taper, filtre les entrées sans placer le curseur dans le champ de recherche et n'empêche pas la navigation ;
- **Mode actif** : il s'active avec `Ctrl+F`, place le curseur dans le champ de recherche et empêche la navigation, mais permet de contrôler plus précisément la requête saisie ;

Autres changements :

- **Taper pour filtrer** : la saisie de caractères alphanumériques démarre toujours la recherche rapide (mode passif) dans le volet actif ;
- **Navigation au clavier** : le premier élément correspondant est sélectionné automatiquement ;
- **Fenêtre contextuelle** : la fenêtre contextuelle de recherche rapide est plus compacte et évite de masquer les éléments du répertoire ;

![quick-search](./public/changelog/assets/2.1.0/quick-search.webp)

#### Éditeur d'adresse

L'éditeur d'adresse permet désormais d'ouvrir davantage de types de chemins.

- **Fichiers et répertoires** : ouvrez des fichiers ainsi que des répertoires depuis l'éditeur d'adresse ;
- **Chemins fréquents** : basculez vers un mode conçu pour ouvrir rapidement les chemins fréquemment utilisés ;
- **Suggestions** : accédez aux entrées de répertoire, aux correspondances exactes, aux chemins récents, aux éléments étiquetés, aux dossiers utilisateur et aux lecteurs système ;
- **Actions au clavier** : naviguez en arrière, en avant ou vers le haut, et affichez une entrée dans son répertoire parent depuis l'éditeur ;

![address-editor](./public/changelog/assets/2.1.0/address-editor.webp)

#### Centre d'état

Le centre d'état prend désormais la forme d'un widget compact dans la barre d'outils, avec des groupes d'opérations plus clairs.

- **Compteur actif** : le bouton de la barre d'outils s'étend pour former un badge affichant le nombre d'opérations actives ;
- **Groupes d'opérations** : les opérations actives et terminées sont séparées, les opérations terminées étant regroupées dans une section repliable ;
- **Tout annuler** : les opérations actives peuvent être annulées simultanément depuis l'en-tête de la section ;
- **Fiches d'opération** : les fiches d'opération affichent des libellés de type et d'état plus clairs, tels que `Copier | Succès` ou `Archive | Erreur` ;
- **Récupération du presse-papiers** : lors d'un collage, le presse-papiers est vidé dès qu'une tâche est mise en file d'attente, puis restauré si la tâche échoue ;

![status-center](./public/changelog/assets/2.1.0/status-center.webp)

#### Navigation et onglets

La navigation et le comportement des onglets sont plus prévisibles.

- **Lecteurs de la barre latérale** : un clic sur un lecteur dans la barre latérale de navigation l'ouvre dans l'onglet actuel ;
- **Répertoire courant** : le segment correspondant au répertoire courant est mieux mis en évidence et son menu contextuel s'ouvre par un clic droit sur le dernier segment de l'adresse ;
- **Onglets fermés** : les onglets restaurés reprennent leur position précédente, conservent les chemins renommés et redirigent les chemins supprimés vers l'accueil ;
- **Disposition adaptative** : les boutons de navigation de la barre d'outils se replient plus tôt, les barres d'adresse de la vue fractionnée passent sur une deuxième ligne dans les volets très étroits et les onglets compacts conservent une hauteur uniforme ;

![nav-sidebar-drive-current-tab](./public/changelog/assets/2.1.0/nav-sidebar-drive-current-tab.webp)

![current-directory-address-bar](./public/changelog/assets/2.1.0/current-directory-address-bar.webp)

#### Gestion des raccourcis

L'éditeur de raccourcis gère désormais plus clairement les conflits et la personnalisation.

- **Affectations multiples** : associez plusieurs raccourcis à une même action ;
- **Retrait des raccourcis** : retirez l'affectation d'un raccourci ;
- **Résolution des conflits** : remplacez un raccourci en conflit directement depuis le message signalant le conflit ;
- **Menu de la liste des raccourcis** : gérez les raccourcis depuis un menu contextuel dans la liste des raccourcis ;

![shortcut-editor](./public/changelog/assets/2.1.0/shortcut-editor.webp)

#### Glisser-déposer

Il est désormais possible de changer d'application avec `Alt+Tab` pendant un glissement. Les fichiers peuvent ainsi être glissés hors de Sigma File Manager sans que le pointeur ait à quitter la fenêtre ;

### Améliorations de l'interface

- **Anneau de sélection** : opacité et décalage de l'anneau de sélection, style de l'en-tête des volets et comportement du focus clavier améliorés ;
- **Barre d'onglets** : apparence de la barre d'onglets et lisibilité de l'onglet actif améliorées ;
- **Sélection de thème** : présentation du sélecteur de thème améliorée ;
- **Accès rapide** : style du panneau d'accès rapide affiné ;
- **Écran de démarrage** : ajout d'un écran de démarrage de l'application au lancement ;
- **Visibilité des fenêtres contextuelles** : visibilité améliorée des éléments translucides dans les fenêtres contextuelles ;
- **Info-bulles** : ajout d'info-bulles à davantage de boutons de la barre d'outils ;
- **Traductions** : textes japonais et vietnamiens améliorés et organisation des fichiers de langue simplifiée ;

![selection-ring](./public/changelog/assets/2.1.0/selection-ring.webp)

![tab-bar-styles](./public/changelog/assets/2.1.0/tab-bar-styles.webp)

![narrow-window-layout](./public/changelog/assets/2.1.0/narrow-window-layout.webp)

### Corrections de bugs

- **Lecteurs mappés** : le glisser-déposer sortant fonctionne de nouveau depuis les lecteurs réseau mappés ;
- **Défilement au clavier** : la première ligne n'est plus masquée par l'en-tête fixe ;
- **Gel au démarrage** : les rares gels de plusieurs minutes au démarrage sous Windows, causés par des appels système synchrones lents pendant le lancement et la recherche de mises à jour, ont été corrigés ;
- **Extraction d'archives** : les modes de fichiers Unix sont désormais conservés lors de l'extraction d'archives ;
- **HTTP des extensions** : la gestion des réponses non 2xx considérées comme définitives a été rétablie et les délais avant une nouvelle tentative peuvent désormais être annulés ;
- **Palette de commandes** : le bouton de la palette de commandes dans la barre d'outils fonctionne désormais lorsque son raccourci est personnalisé ;
- **Sélection par plage en grille** : la sélection par plage en vue grille ne sélectionne plus d'entrées hors de la plage visée ;
- **Menus contextuels** : les menus contextuels de l'élément sélectionné et du répertoire courant se ferment désormais après un clic sur une action ;
- **Enregistrement des raccourcis** : les erreurs d'enregistrement des raccourcis après le rechargement de la fenêtre ont été corrigées ;
- **Application des thèmes** : les thèmes sélectionnés s'appliquent désormais dans toutes les fenêtres ;
- **Déplacements sous macOS** : la gestion des déplacements entre volumes sous macOS a été corrigée et les cibles de bundles ont été activées ;
- **Gestionnaire de fichiers par défaut** : les valeurs précédentes du registre Windows sont désormais restaurées de manière plus sûre si l'activation du gestionnaire de fichiers par défaut échoue ;

![keyboard-scroll-floating-header](./public/changelog/assets/2.1.0/keyboard-scroll-floating-header.webp)

---
## [2.0.0-beta.3] - April 2026

**Résumé :** Système d'extensions avec marketplace, partage de fichiers en réseau local, menu d'accès rapide, archives zip, lecteurs WSL, édition des étiquettes, amélioration de l'aperçu rapide et de la recherche, améliorations des effets visuels, et de nombreuses améliorations UX et de stabilité.

- [Nouvelles fonctionnalités](#nouvelles-fonctionnalités)
  - [Système d'extensions](#système-dextensions)
  - [Gestionnaire de fichiers par défaut](#gestionnaire-de-fichiers-par-défaut)
  - [Partage en réseau local](#partage-en-réseau-local)
  - [Menu d'accès rapide](#menu-daccès-rapide)
  - [Archives Zip](#archives-zip)
  - [Détection des lecteurs WSL](#détection-des-lecteurs-wsl)
  - [Édition des étiquettes](#édition-des-étiquettes)
  - [Mises à jour intégrées](#mises-à-jour-intégrées)
  - [Copier le chemin](#copier-le-chemin)
  - [Fermer les onglets en double](#fermer-les-onglets-en-double)
  - [Menus contextuels Accueil & Tableau de bord](#menus-contextuels-accueil--tableau-de-bord)
  - [Mode de fusion des effets visuels](#mode-de-fusion-des-effets-visuels)
- [Nouveaux paramètres](#nouveaux-paramètres)
- [Nouveaux raccourcis](#nouveaux-raccourcis)
- [Nouvelles langues](#nouvelles-langues)
- [Améliorations UX](#améliorations-ux)
  - [Améliorations de l'aperçu rapide](#améliorations-de-laperçu-rapide)
  - [Améliorations de la recherche rapide](#améliorations-de-la-recherche-rapide)
  - [Opérations sur les fichiers](#opérations-sur-les-fichiers)
  - [Effets visuels](#effets-visuels)
- [Améliorations de l'interface](#améliorations-de-linterface)
- [Corrections de bugs](#corrections-de-bugs)

### Nouvelles fonctionnalités

#### Système d'extensions

Système d'extensions complet avec marketplace ouvert.

- **Marketplace** : parcourez, installez et gérez les extensions depuis le marketplace ;
- **Installation locale** : vous pouvez installer des extensions depuis un dossier local ;
- **Palette de commandes** : nouvelle façon d'activer les commandes de l'application et des extensions ;
- **Capacités** : les extensions peuvent enregistrer des raccourcis locaux et globaux, des éléments de menu contextuel, des paramètres, des pages entières et des commandes ;
- **Gestion des versions** : vous pouvez installer différentes versions d'extensions et activer la mise à jour automatique ;
- **Localisation** : les extensions peuvent fournir des traductions pour différentes langues ;
- **Gestion des binaires** : les extensions peuvent utiliser des binaires (ffmpeg, deno, node, yt-dlp, 7z, et tout autre binaire existant) ;
- **Exécution isolée** : les extensions s'exécutent dans des sandboxes ESM isolées avec des permissions granulaires ;

#### Gestionnaire de fichiers par défaut

Vous pouvez maintenant définir SFM comme gestionnaire de fichiers par défaut sur Windows (`Paramètres > Expérimental`). Lorsque ce paramètre est activé, la plupart des actions système sur les fichiers seront redirigées vers SFM :

- Icône de l'application Explorateur de fichiers ;
- Raccourci `Ctrl+E` ;
- Révéler le fichier dans le dossier ;
- Afficher les téléchargements (lorsque vous téléchargez un fichier dans le navigateur) ;
- Commandes du terminal : "start {path}", "code {path}", etc.
- Et plus encore ;

Les vues système natives comme la « Corbeille », le « Panneau de configuration » et autres programmes profondément intégrés sont délégués à l'Explorateur de fichiers natif.

#### Partage en réseau local

Partagez et diffusez des fichiers et des répertoires sur votre réseau local directement depuis l'application.

Accédez au partage en réseau local depuis le bouton de la barre d'outils dans le navigateur ou depuis le menu contextuel sur n'importe quel fichier ou répertoire. Lorsqu'un partage est actif, un code QR et des URL partageables sont affichés. Deux modes sont disponibles :

- **Diffusion** : diffusez des fichiers et des répertoires vers n'importe quel appareil de votre réseau via un navigateur web ;
- **FTP** : partagez des fichiers via FTP pour un accès direct depuis d'autres applications. Vous pouvez télécharger et envoyer des fichiers depuis et vers l'ordinateur depuis un autre appareil ;

#### Menu d'accès rapide

Le bouton « Tableau de bord » dans la barre latérale fonctionne désormais comme un menu d'accès rapide. En survolant ce bouton, un panneau s'ouvre affichant vos Favoris et vos éléments Étiquetés.

Tous les éléments du panneau sont de véritables entrées de répertoire — vous pouvez glisser-déposer des éléments vers et depuis le panneau, ouvrir des menus contextuels avec un clic droit, et effectuer toutes les opérations standard sur les fichiers.

Peut être désactivé dans `Paramètres > Apparence de l'interface > Ouvrir le panneau d'accès rapide au survol`.

#### Archives Zip

Compressez et extrayez des archives zip directement depuis le menu d'actions du navigateur de fichiers :

- **Extraire** : extrayez un fichier `.zip` dans le répertoire courant ou dans un dossier nommé ;
- **Compresser** : compressez les fichiers et répertoires sélectionnés en une archive `.zip` ;

#### Détection des lecteurs WSL

Sur Windows, l'application détecte désormais automatiquement les distributions WSL installées et affiche leurs lecteurs dans le navigateur, vous permettant de parcourir les systèmes de fichiers WSL nativement.

#### Édition des étiquettes

Vous pouvez maintenant modifier les noms et les couleurs des étiquettes. Ouvrez le sélecteur d'étiquettes sur n'importe quel fichier ou répertoire pour renommer les étiquettes, changer leur couleur ou les supprimer.

#### Mises à jour intégrées

Vous pouvez maintenant télécharger et installer les mises à jour directement depuis la notification de mise à jour sans quitter l'application.

#### Copier le chemin

Ajout de l'option « Copier le chemin » dans le menu contextuel des fichiers et répertoires.

#### Fermer les onglets en double

Ajout de la possibilité de fermer les onglets en double depuis la barre d'onglets, supprimant tous les onglets pointant vers le même répertoire.

#### Menus contextuels Accueil & Tableau de bord

Les éléments de la page d'accueil et du tableau de bord disposent désormais de menus contextuels complets, offrant les mêmes fonctionnalités que dans le navigateur.

### Nouveaux paramètres

- **Afficher la bannière média de l'accueil** : afficher ou masquer la bannière média de la page d'accueil (`Paramètres > Apparence de l'interface > Bannière média de la page d'accueil`) ;
- **Délai des info-bulles** : configurer le délai avant l'apparition des info-bulles (`Paramètres > Apparence de l'interface > Info-bulles`) ;
- **Temps relatif** : afficher les horodatages récents en format relatif, par ex. « il y a 5 min » (`Paramètres > Général > Date / heure`) ;
- **Format de date et heure** : configurer le format du mois, le format régional, l'horloge 12 heures, les secondes et les millisecondes (`Paramètres > Général > Date / heure`) ;
- **Flou de l'arrière-plan des dialogues** : définir l'intensité du flou pour l'arrière-plan des dialogues (`Paramètres > Apparence de l'interface > Paramètres de style`) ;
- **Filtres de luminosité et de contraste** : ajuster les filtres de style de luminosité et de contraste pour l'interface de l'application (`Paramètres > Apparence de l'interface > Paramètres de style`) ;
- **Luminosité du média en superposition** : ajuster la luminosité du média en superposition des effets visuels (`Paramètres > Apparence de l'interface > Effets visuels`) ;
- **Mode de fusion des effets visuels** : ajuster le mode de fusion pour les effets visuels, vous permettant de choisir comment le média d'arrière-plan se mélange avec l'interface de l'application (`Paramètres > Apparence de l'interface > Effets visuels`) ;
- **Mettre en pause la vidéo d'arrière-plan** : mettre en pause la bannière d'accueil et la vidéo d'arrière-plan lorsque l'application est inactive ou réduite (`Paramètres > Apparence de l'interface > Effets visuels`) ;
- **Gestionnaire de fichiers par défaut** : définir Sigma File Manager comme explorateur de fichiers par défaut sur Windows (`Paramètres > Expérimental`) ;
- **Lancement au démarrage du système** : lancer automatiquement l'application lorsque vous vous connectez à votre système (`Paramètres > Général > Comportement au démarrage`) ;

### Nouveaux raccourcis

- **Copier le chemin du répertoire courant** (`Ctrl+Shift+C`) : copier le chemin du répertoire courant dans le presse-papiers ;
- **Recharger le répertoire courant** (`F5`) : actualiser la liste des fichiers du navigateur ;
- **Zoom avant / arrière** (`Ctrl+=` / `Ctrl+-`) : augmenter ou diminuer le zoom de l'interface ;
- **Plein écran** (`F11`) : basculer en mode plein écran ;

### Nouvelles langues

- **Hindi** ;
- **Ourdou** ;

### Améliorations UX

#### Améliorations de l'aperçu rapide

- **Navigation dans les médias** : naviguez entre les fichiers du répertoire courant sans fermer l'aperçu rapide ;
- **Aperçu des fichiers texte** : aperçu amélioré des fichiers texte avec détection correcte de l'encodage, édition en ligne et rendu du markdown ;

#### Améliorations de la recherche rapide

- **Toutes les propriétés** : recherchez par n'importe quelle propriété de fichier — nom, taille, nombre d'éléments, modifié, créé, accédé, chemin ou type MIME (par ex. `modified: today`, `mime: image`) ;
- **Plages de taille** : filtrez par taille en utilisant des comparaisons et des plages (par ex. `size: >=2mb`, `size: 1mb..10mb`) ;

#### Opérations sur les fichiers

- **Sécurité de résolution des conflits** : amélioration de la sécurité des fichiers dans la fenêtre de résolution des conflits pour prévenir la perte accidentelle de données ;
- **Collage à usage unique** : les éléments copiés ne peuvent être collés qu'une seule fois, empêchant les collages en double accidentels ;
- **Copier le texte** : permet de copier le texte de l'interface avec `Ctrl+C` lorsqu'aucun fichier n'est sélectionné ;

#### Effets visuels

- **Gestionnaire d'arrière-plan** : ajout d'un gestionnaire d'arrière-plan dans la page des paramètres pour une personnalisation centralisée de l'arrière-plan ;
- **Réinitialisation des effets d'arrière-plan** : ajout d'un bouton de réinitialisation pour les paramètres des effets d'arrière-plan ;

#### Autre

- **Réduction de la taille de l'application** : réduction de la taille du bundle en excluant les arrière-plans intégrés haute résolution et en utilisant des aperçus compressés dans l'éditeur de bannière média ;
- **Recherche globale** : affichage d'un bouton « afficher les paramètres » dans l'état vide et augmentation de la profondeur de recherche par défaut ;
- **Raccourcis Windows** : les fichiers `.lnk` ouvrent désormais leur cible dans le navigateur au lieu de les lancer en externe ;
- **Tableau de bord** : amélioration de la disposition de la section étiquetée ;
- **Menu contextuel de la barre d'adresse** : ajout d'un menu contextuel aux éléments de la barre d'adresse ;
- **Menu contextuel du navigateur** : affichage du menu contextuel lors d'un clic sur une zone vide du navigateur ;
- **Ouvrir dans un nouvel onglet** : ouvrir les répertoires dans un nouvel onglet avec un clic du bouton central de la souris ;
- **Défilement des onglets** : les onglets nouvellement ajoutés défilent automatiquement pour être visibles ;
- **Focus des menus** : les menus ne renvoient plus le focus à leur bouton déclencheur lorsqu'ils sont fermés par un clic extérieur ;
- **Fermer la recherche** : fermer la recherche globale avec `Escape` ;
- **Lancement plus rapide** : légère amélioration de la vitesse de lancement de l'application en préchargeant les paramètres en Rust ;
- **Répertoires utilisateur** : ajout de la possibilité d'ajouter et de supprimer des répertoires utilisateur sur la page d'accueil ;
- **Limites des listes** : diminution des limites pour les entrées fréquentes et d'historique afin d'améliorer les performances ;

### Améliorations de l'interface

- **Icônes de la barre d'outils** : uniformisation des couleurs des icônes de la barre d'outils dans l'application ;
- **Animations des cartes** : ajout d'effets de décalage et d'apparition progressive aux cartes ;
- **Thème clair** : amélioration des couleurs et du contraste du thème clair ;
- **Stabilité au lancement** : amélioration de la stabilité visuelle lors du lancement de l'application pour réduire le scintillement ;
- **Notifications** : amélioration du design des notifications pour une meilleure cohérence ;
- **Défilement automatique des onglets** : défilement automatique de l'onglet sélectionné pour le rendre visible lors de l'ouverture de la page du navigateur ;
- **Libellés du chemin racine** : normalisation des libellés du chemin racine dans les onglets et le panneau d'informations ;
- **Traductions** : amélioration des traductions dans l'application ;

### Corrections de bugs

- Correction du gel de l'interface lors de la copie ou du déplacement de nombreux éléments ; ajout de la progression des opérations de fichiers au centre d'état ;
- Correction du gel de l'interface lors de la suppression de nombreux éléments ; ajout de la progression de la suppression au centre d'état ;
- Correction du menu contextuel en vue grille qui ne s'ouvrait pas pour le répertoire courant lorsqu'un autre élément avait déjà un menu ouvert ;
- Correction du panneau d'informations n'affichant pas toutes les informations pour le répertoire courant ;
- Correction des raccourcis de l'application enregistrés sur la fenêtre d'aperçu rapide au lieu de la fenêtre principale uniquement ;
- Correction des fichiers glissés depuis les navigateurs web qui n'étaient pas traités ;
- Correction des noms de fichiers provenant de dépôts d'URL externes ne conservant pas les segments valides ;
- Correction de la bannière d'accueil qui était déplaçable ;
- Correction du cache des icônes système non indexé par chemin de fichier, causant des icônes incorrectes ;
- Correction des entrées racine Windows inaccessibles apparaissant dans le navigateur ;
- Correction des raccourcis personnalisés non identifiés sur certaines dispositions de clavier ;
- Correction des connexions SSHFS sur Linux ;
- Correction de la barre d'adresse créant des entrées d'historique en double lors d'un clic sur le fil d'Ariane ;
- Correction des résultats de la recherche globale ne répondant pas à la navigation au clavier ;
- Correction des résultats de la recherche globale ne s'ouvrant pas au clic ;
- Correction de l'état de la recherche globale ne se synchronisant pas après l'indexation incrémentale ;
- Correction du glisser-déposer sortant ne fonctionnant pas dans certaines applications ;
- Correction du design incohérent des badges de raccourcis dans l'application ;
- Correction de la visibilité des colonnes du navigateur dans les panneaux étroits ;

---

## [2.0.0-beta.2] - February 2026

**Résumé :** Raccourcis globaux, nouveaux paramètres, nouvelles fonctionnalités, filtrage de fichiers amélioré, barre d'adresse améliorée, améliorations de la bannière d'accueil et corrections de bugs.

### Raccourcis globaux

Vous pouvez désormais utiliser des raccourcis clavier pour interagir avec l'application même lorsqu'elle n'est pas au premier plan.

Raccourcis ajoutés :

- `Win+Shift+E` pour afficher et mettre au premier plan la fenêtre de l'application ;

### Nouveaux paramètres

Ajout d'un paramètre pour choisir ce qui se passe lorsque le dernier onglet est fermé.

![Paramètre fermer le dernier onglet](./public/changelog/assets/beta-2/setting-close-last-tab.png)

### Nouvelles fonctionnalités

Ajout de nouvelles fonctionnalités en avant-première :

- Emplacements réseau : permet de connecter un emplacement réseau (SSHFS (SSH) / NFS / SMB / CIFS) ;
- [Linux] Montage de lecteurs : permet de démonter des emplacements ;

### Filtre de fichiers

Le filtre de fichiers a été amélioré :
- Désormais, lorsque vous changez de répertoire, il se vide et se ferme automatiquement ;
- La fonction « filtrer en tapant » s'active dans le panneau sélectionné, pas le premier ;

### Barre d'adresse

- Design amélioré et logique d'auto-complétion ;
- Les séparateurs de chemin sont désormais des menus déroulants qui permettent une navigation rapide vers n'importe quel répertoire parent ;

![Menus des séparateurs](./public/changelog/assets/beta-2/divider-menus.png)

### Bannière d'accueil / Effets d'arrière-plan

- Design amélioré de l'éditeur de bannière média :
  - Le menu des options de la bannière média s'ouvre désormais vers le bas pour éviter d'obstruer la vue ;
  - Vous pouvez maintenant cliquer à l'extérieur pour fermer l'éditeur de position de l'arrière-plan ;
  - Le champ URL déplacé au-dessus des arrière-plans personnalisés ;
- Les images/vidéos personnalisées peuvent être utilisées dans les effets visuels d'arrière-plan ;
- Suppression de certaines images de bannière média par défaut ;
- Ajout d'une nouvelle image de bannière « Exile by Aleksey Hoffman » ;

### Améliorations UX

- L'application restaure la position précédente de la fenêtre au lancement ;
- L'onglet courant peut désormais être fermé avec le raccourci `Ctrl+W` ou un clic du bouton central de la souris ;
- Augmentation de la taille des icônes de fichiers en vue grille ;

### Corrections de bugs

- Correction du déplacement de fichiers entre onglets les déplaçant parfois au mauvais emplacement ;
- Correction du navigateur affichant parfois de mauvaises icônes système pour les répertoires ;
- Correction de la création de plusieurs instances de l'application et de la barre système ;
- Correction du menu des extensions shell récupérant les données périodiquement, ce qui forçait la liste à défiler vers le haut en permanence ;

## [2.0.0-beta.1] - February 2026

**Résumé :** Améliorations majeures d'utilisabilité et de design incluant la navigation au clavier, de nouveaux raccourcis, l'ouverture dans le terminal, l'actualisation automatique des répertoires, le glisser-déposer, et des améliorations de la recherche et des vues en liste.

### Navigation au clavier

Naviguez dans les fichiers à l'aide du clavier avec un support complet pour les dispositions en grille et en liste et la vue divisée.

- Touches fléchées pour la navigation spatiale en vue grille et la navigation séquentielle en vue liste ;
- Entrée pour ouvrir le répertoire ou fichier sélectionné, Retour arrière pour revenir en arrière ;
- Ctrl+Gauche / Ctrl+Droite pour basculer le focus entre les panneaux de la vue divisée ;
- Ctrl+T pour ouvrir le répertoire courant dans un nouvel onglet ;
- Tous les raccourcis de navigation sont personnalisables dans Paramètres > Raccourcis ;

### Actualisation automatique des répertoires

La vue du navigateur s'actualise automatiquement lorsque des fichiers sont créés, supprimés, renommés ou modifiés dans le répertoire courant.

- Les tailles des fichiers se mettent à jour automatiquement lorsqu'elles sont modifiées par des applications externes ;
- Surveillance efficace du système de fichiers avec anti-rebond pour éviter les actualisations excessives ;
- Mises à jour intelligentes basées sur les différences ne modifiant que les éléments affectés, préservant la position de défilement et la sélection ;

### Glisser-déposer

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/beta-1/drag-and-drop.mp4"></video>

Vous pouvez désormais glisser des fichiers et des dossiers pour les copier/déplacer facilement. Glissez entre les panneaux, depuis ou vers les listes de résultats de recherche, depuis ou vers des applications externes.

### Conflits de copie

Ajout d'une fenêtre modale pour une résolution facile des conflits de copie/déplacement.

### Mise à jour automatique

Ajout de la vérification automatique des mises à jour (peut être contrôlée depuis les paramètres).

### Éditeur de média de la bannière d'accueil

Ajout d'un éditeur pour la personnalisation de la bannière de la page d'accueil. Vous pouvez maintenant télécharger des images et vidéos personnalisées (les fichiers locaux et les URL distantes sont supportés)

### Améliorations de la vue en liste

- Design amélioré et correction de petits désagréments ;
- Ajout de la personnalisation de la visibilité des colonnes : choisissez quelles colonnes afficher ;
- Ajout du tri par colonnes : cliquez sur les en-têtes de colonnes pour trier les entrées ;
- La disposition par défaut du navigateur est passée en vue liste ;

### Améliorations de la recherche globale

- Disposition et design mis à jour avec support du glisser-déposer ;
- La recherche est désormais disponible pendant l'indexation des lecteurs ;

### Ouvrir dans le terminal

Ouvrez des répertoires dans votre terminal préféré directement depuis le menu contextuel.

- Détection automatique des terminaux installés sur Windows, macOS et Linux ;
- Windows Terminal affiche tous les profils shell configurés avec les icônes d'exécutables ;
- Le terminal par défaut de Linux est auto-détecté et affiché en premier ;
- Inclut les modes normal et administrateur/élevé ;
- Raccourci par défaut : Alt+T ;

### Localisation

- Ajout de la langue slovène (grâce à : @anderlli0053) ;

### Améliorations UI / UX

- Ajout d'un sélecteur de police : choisissez la police de l'interface parmi les polices système installées ;
- Ajout d'un menu « Créer nouveau » pour créer rapidement des fichiers ou des répertoires ;
- Affichage d'une vue d'état vide lors de la navigation vers des répertoires vides ;
- La barre d'état affiche le nombre total d'éléments avec le nombre masqué lorsque la liste est filtrée ;
- Les éléments nouvellement créés, copiés et déplacés défilent automatiquement pour être visibles ;
- La barre d'outils du presse-papiers affichée une seule fois sous les panneaux au lieu de dans chaque panneau ;
- Design simplifié de la fenêtre de renommage ;
- Icônes de la barre d'outils responsives qui se replient dans un menu déroulant pour les petites fenêtres ;
- Suppression de l'onglet « Navigation » vide des paramètres ;
- Le renommage d'un répertoire met désormais à jour son chemin dans tous les onglets, espaces de travail, favoris, étiquettes, historique et éléments fréquents ;
- La suppression d'un fichier ou répertoire le retire désormais de toutes les listes stockées et redirige les onglets concernés vers l'accueil ;
- Les chemins inexistants dans les favoris, étiquettes, historique et éléments fréquents sont désormais nettoyés automatiquement au démarrage ;

### Corrections de bugs

- Correction de l'état d'indexation de la recherche globale ne se mettant pas à jour en temps réel ;
- Correction du panneau de la vue divisée ne se mettant pas à jour lorsque son répertoire est supprimé ou renommé depuis l'autre panneau ;
- Correction des onglets se chargeant avec une erreur lorsque leur chemin stocké n'existe plus ;
- Correction des icônes système affichant la même icône pour tous les fichiers du même type au lieu d'icônes uniques par fichier ;
- Correction des raccourcis clavier ne fonctionnant pas dans le second panneau de la vue divisée ;
- Correction des raccourcis clavier cessant de fonctionner après la navigation entre les pages ;
- Correction d'une fuite mémoire avec les écouteurs de touche du filtre non nettoyés au démontage ;
- Linux : ajout du support de la récupération de l'application par défaut dans le menu « ouvrir avec » ;

---

## [2.0.0-alpha.6] - January 2026

**Résumé :** Fenêtre Nouveautés, Aperçu rapide, améliorations du menu contextuel et nouveaux paramètres.

### Fenêtre Nouveautés

Une fenêtre de journal des modifications qui affiche les nouvelles fonctionnalités et améliorations pour chaque version.

- Apparaît automatiquement après les mises à jour (peut être désactivé) ;
- Parcourez toutes les versions ;
- Consultez les descriptions détaillées et les captures d'écran pour chaque fonctionnalité ;

### Aperçu rapide

Prévisualisez les fichiers sans les ouvrir complètement grâce à une fenêtre d'aperçu légère.

- Appuyez sur `Espace` ou l'option « Aperçu rapide » dans le menu contextuel pour visualiser rapidement les fichiers ;
- Fermez instantanément avec `Espace` ou `Escape`.
- Supporte les images, vidéos, audio, fichiers texte, PDF et plus encore ;

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/alpha-6/quick-view.mp4"></video>

### Calcul de la taille des répertoires

- La taille des répertoires est désormais calculée automatiquement ;
- Vous pouvez voir la taille totale de tous les répertoires, y compris tous les sous-répertoires et fichiers, dès que vous ouvrez un répertoire ;

![Ouvrir avec](./public/changelog/assets/alpha-6/size.png)

### Nouvelles options du menu contextuel

#### Ouvrir avec

- Choisissez quelle application utiliser pour ouvrir un fichier ;
- Configurez des préréglages personnalisés pour ouvrir des fichiers dans des applications avec des paramètres ;
- Visualisez toutes les applications compatibles pour n'importe quel type de fichier ;
- Définissez des applications par défaut pour des types de fichiers spécifiques ;

![Ouvrir avec](./public/changelog/assets/alpha-6/open-with.png)

#### Extensions shell

- Accédez aux éléments du menu contextuel shell de Windows ;
- Accédez aux extensions shell tierces (7-Zip, Git, etc.) ;

![Extensions shell](./public/changelog/assets/alpha-6/shell-extensions.png)

### Nouveaux paramètres

#### Détection des lecteurs

- Met l'application au premier plan lorsque des lecteurs amovibles sont connectés (peut être désactivé) ;
- Contrôlez le comportement d'ouverture automatique de l'Explorateur Windows pour les lecteurs amovibles ;

#### Filtrer en tapant

Commencez à taper n'importe où dans le navigateur pour filtrer instantanément les éléments du répertoire courant ;

#### Raccourci de recherche des paramètres

Nouveau raccourci clavier pour un accès rapide à la recherche dans les paramètres ;

#### Données statistiques utilisateur

- Ajout d'une section de paramètres statistiques ;
- Sur la page du tableau de bord, vous pouvez voir, naviguer, effacer l'historique, les favoris et les éléments fréquemment utilisés ;

### Améliorations de la recherche

Recherche globale améliorée avec un système hybride indexé + direct pour des résultats plus fiables et à jour.

- Les recherches prennent désormais systématiquement moins d'une seconde (~1 To de lecteur plein), quel que soit l'emplacement des fichiers sur vos lecteurs ;
- Lorsque vous recherchez dans vos « chemins prioritaires » (ceux que vous ouvrez souvent), vous obtenez des résultats instantanément et les fichiers sont trouvés même s'ils viennent d'être créés et n'ont pas encore été indexés.

#### Les chemins prioritaires incluent :
- Répertoires utilisateur : Téléchargements, Documents, Bureau, Images, Vidéos, Musique ;
- Favoris ;
- Récemment ouverts ;
- Fréquemment utilisés ;
- Étiquetés ;

---

## [2.0.0-alpha.5] - January 2026

**Résumé :** Opérations sur les fichiers, recherche globale et personnalisation des raccourcis.

### Recherche globale

Recherche puissante sur tout le disque qui indexe et recherche des fichiers sur tous vos lecteurs. Comprend la correspondance approximative pour trouver des fichiers même avec des fautes de frappe, la ré-indexation automatique périodique, l'indexation prioritaire des répertoires fréquemment utilisés et l'analyse parallèle optionnelle pour une indexation plus rapide.

![Recherche globale](./public/changelog/assets/alpha-5/search.png)

### Opérations sur les fichiers

Support complet des opérations sur les fichiers avec copie, déplacement et suppression incluant le suivi de la progression. Inclut également le renommage de fichiers et dossiers sur place.

### Éditeur de raccourcis

Personnalisez tous les raccourcis clavier de l'application. Visualisez les associations actuelles, détectez les conflits et réinitialisez les valeurs par défaut.

### Améliorations du navigateur

Ajout de l'option d'afficher les icônes système natives pour les fichiers et répertoires au lieu de glyphes minimalistes. Les onglets de navigation des paramètres restent désormais fixés en haut de la page lors du défilement.

---

## [2.0.0-alpha.4] - January 2026

**Résumé :** Page d'accueil, effets visuels et options de personnalisation utilisateur.

### Page d'accueil

Une belle page d'accueil avec une bannière média animée, une liste de lecteurs et un accès rapide aux répertoires utilisateur courants comme Documents, Téléchargements, Images et plus encore.

### Effets visuels

Section d'effets visuels personnalisables dans les paramètres qui ajoute du flou, de l'opacité et des effets de bruit à l'arrière-plan de l'application. Supporte des paramètres différents pour chaque page.

### Éditeur de répertoires utilisateur

Personnalisez vos cartes de répertoires utilisateur avec des titres, icônes et chemins personnalisés. Personnalisez l'apparence de vos répertoires d'accès rapide sur la page d'accueil.

### Éditeur de position de la bannière

Ajustez finement la position de vos arrière-plans de bannière de la page d'accueil. Ajustez le zoom, le positionnement horizontal et vertical pour un rendu parfait.

### Améliorations des paramètres

- La recherche dans les paramètres fonctionne désormais dans toutes les langues, pas seulement la langue courante ;
- L'application restaure le dernier onglet de paramètres visité au rechargement au lieu d'ouvrir le premier à chaque fois ;

---

## [2.0.0-alpha.3] - December 2025

**Résumé :** Vue du navigateur avec onglets, espaces de travail et un nouveau système de design.

### Vue du navigateur

L'expérience de navigation de fichiers principale avec un système d'onglets moderne supportant les espaces de travail, un nouveau design de barre d'outils de fenêtre avec des contrôles intégrés, et une navigation à double panneau pour une gestion efficace des fichiers.

### Miniatures vidéo

Ajout de miniatures d'aperçu pour les fichiers vidéo dans le navigateur.

### Migration du système de design

Migration de l'application de Vuetify vers Sigma-UI pour un design plus spacieux et moderne avec une qualité de code améliorée.

---

## [2.0.0-alpha.1] - January 2024

**Résumé :** Réécriture complète utilisant des technologies modernes.

### Migration Tauri

Sigma File Manager v2 a été reconstruit de zéro en utilisant Vue 3 Composition API, TypeScript et Tauri v2. La taille d'installation de l'application est passée de 153 Mo à seulement 4 Mo sur Windows. La taille de l'application installée est passée de 419 Mo à 12 Mo.

### Panneaux redimensionnables

Ajout de la fonctionnalité de panneaux redimensionnables qui permet de diviser la vue du navigateur en deux et de travailler avec 2 répertoires côte à côte.

### Fonctionnalités initiales

Navigation de fichiers basique avec listing de répertoires, gestion de fenêtre avec les contrôles réduire, agrandir et fermer, et une structure initiale de page de paramètres.
