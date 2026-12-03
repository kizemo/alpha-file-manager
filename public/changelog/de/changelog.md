# Änderungsprotokoll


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

**Zusammenfassung:** Die globale Suche durchsucht jetzt genau die Netdisks, die Sie angehakt haben. Jeder Eintrag im Cloud-Index vermerkt nun, von welchem Netdisk er stammt, und die Treffer werden gegen die derzeit angehakten Laufwerke gefiltert - ein abgehaktes Netdisk verschwindet also sofort aus den Ergebnissen, auch wenn ein Neuaufbau mittendrin gescheitert ist. Nach dieser Aktualisierung wird der Cloud-Index einmal neu aufgebaut, weil das gespeicherte Format nun mitführt, zu welchem Netdisk ein Eintrag gehört.

### What changed

**Behoben** **Es wird nur noch nach den angehakten Netdisks gesucht** - Der Cloud-Suchindex vermerkte nicht, von welchem Netdisk ein Eintrag stammte; beim Beantworten einer Suche konnte die App daher nicht unterscheiden, ob dieses Netdisk noch angehakt war. Scheiterte ein Neuaufbau teilweise, konnten Einträge eines abgehakten Netdisks weiterhin in den Ergebnissen auftauchen. Jeder Eintrag führt nun sein Netdisk mit, und die Treffer werden während der Suche gegen Ihre aktuelle Auswahl gefiltert - ein abgehaktes Netdisk verschwindet sofort aus der Suche, ohne auf den nächsten Neuaufbau zu warten. Der Index Ihrer eigenen Laufwerke bleibt unberührt, Ihre Festplatten müssen also nicht erneut durchsucht werden.

**Behoben** **Ein gescheiterter Cloud-Neuaufbau wird einmal nachgeholt statt bei jedem Seitenwechsel** - Nach einem gescheiterten Neuaufbau wurde beim nächsten Besuch von *Einstellungen* -> *Suche* bereits erneut aufgebaut. Da *Suche* und *Remote* dieselbe Routine verwenden, konnte ein Fehlschlag sie zweimal ausloesen. Jetzt laeuft sie nur noch einmal; schlaegt auch dieser Versuch fehl, steht in *Einstellungen* -> *Suche* die Schaltflaeche zum Neuaufbau bereit.

**Geändert** **Der Cloud-Index wird nach dieser Aktualisierung einmal neu aufgebaut** - Das gespeicherte Format des Cloud-Suchindex enthaelt nun auch, zu welchem Netdisk ein Eintrag gehoert; der vorhandene Index laesst sich von der neuen Version daher nicht mehr lesen. Die App baut ihn beim ersten Oeffnen der Suche- oder Remote-Einstellungen fuer Sie neu auf. Dabei werden die von Ihnen angehakten Netdisks einmal durchlaufen, was Netdisk-API-Aufrufe kostet; nicht angehakte Netdisks werden nicht durchlaufen, und der Index Ihrer eigenen Laufwerke bleibt unangetastet.

## [3.21.1] - November 2026

**Zusammenfassung:** Ein Nachtrag zur Netdisk-Runde. Unter *Einstellungen* -> *Suche* gehört die Anzeige *Indexierung* jetzt zu dem Laufwerk, dessen Knopf Sie wirklich gedrückt haben, statt auf allen Laufwerken zugleich aufzuleuchten - und sie verschwindet, sobald dieser Neubau durch ist. Schlag ein Neubau fehl, während die Seite geschlossen war, wird er beim nächsten Öffnen automatisch nachgeholt.

### What changed

**Behoben** **Der Indexierungsstatus greift nicht mehr auf andere Laufwerke über** - Wenn Sie den Cloud-Index für ein Netdisk neu aufbauten, stand bei jedem Laufwerk der Liste *Cloud-Laufwerke werden indexiert*, und der Text blieb auch stehen, nachdem Sie den Haken bei einem Laufwerk weggenommen hatten. Jetzt meldet jede Zeile, ob *ihr* Laufwerk an dem laufenden Neubau beteiligt ist; die übrigen Zeilen zeigen weiterhin ganz normal ihren Knopf. Laufwerke, die Sie aus der globalen Suche herausgelassen haben, zeigen gar keinen Neubau-Knopf mehr, damit gibt es nichts fehlzudeuten. Neubaue laufen weiterhin einer nach dem anderen.

**Behoben** **Ein fehlgeschlagener Cloud-Neubau wird nachgeholt, wenn Sie zurückkommen** - Der Cloud-Index wird immer für alle Häkchen auf einmal neu aufgebaut, deshalb konnte ein Neubau, der mitten drin fehlschlug, ihn aus dem Takt mit Ihren Häkchen bringen. In diesem Fall startet der nächste Besuch unter *Einstellungen* -> *Suche* den Neubau von selbst noch einmal, sodass ein abgewähltes Laufwerk aus den Suchergebnissen verschwindet, ohne dass Sie noch einmal drücken müssen.

## [3.21.0] - November 2026

**Zusammenfassung:** Die Netdisk-Runde ist ordentlicher geworden. Die Schaltflächen unter *Netzlaufwerk hinzufügen* zeigen jetzt an, welchen Anbieter Sie gewählt haben, *Einstellungen* -> *Suche* listet Ihre Netdisks nach Anbieter gruppiert, so dass Sie entscheiden können, was an der globalen Suche teilnimmt, und beim Entfernen eines Netdisks blitzt kein schwarzes Konsolenfenster mehr auf. OneDrive ist vorläufig geparkt - es ist erst einmal aus der Oberfläche verschwunden und lässt sich später ohne einen Neubau wieder einschalten.

### What changed

**Hinzugefügt** **Die Schaltflächen unter *Netzlaufwerk hinzufügen* zeigen jetzt an, welchen Sie gewählt haben** - Wählen Sie *Baidu Netdisk*, *Quark Netdisk* oder *Aliyun Drive*, wird die betreffende Schaltfläche markiert, sodass Sie auf einen Blick sehen, welchen Anbieter Sie gerade hinzufügen. Die gewählte Schaltfläche bleibt markiert, bis Sie eine andere wählen oder das Panel schließen.

**Hinzugefügt** **Netdisks stehen jetzt nach Anbieter gruppiert unter *Einstellungen* -> *Suche*** - Der Bereich *Cloud-Suche* in den *Suche*-Einstellungen gruppiert Ihre Netdisks jetzt nach Anbieter - *Baidu Netdisk*, *Aliyun Drive*, *Quark Netdisk* und jede Netdisk-Art, die später hinzukommt. Unter jedem Anbieter haken Sie die Verbindungen ab, die an der globalen Suche teilnehmen sollen, und der Suchindex wird für Sie neu aufgebaut. Ein Anbieter, mit dem Sie noch nicht verbunden sind, steht trotzdem dort, damit Sie sehen, welche Netdisk-Arten die App kennt.

**Behoben** **Beim Entfernen eines Netdisks blitzt kein schwarzes Konsolenfenster mehr auf** - Beim Entfernen eines Netdisks öffnete sich kurz ein schwarzes Konsolenfenster auf Ihrem Desktop. Das Werkzeug, das die gespeicherten Anmeldedaten auf Ihr eigenes Windows-Konto beschränkt, läuft jetzt ohne Fenster, sodass das Entfernen wieder still bleibt.

**Geändert** **OneDrive ist vorläufig geparkt** - Die OneDrive-Option ist vorläufig aus der Liste unter *Netzlaufwerk hinzufügen* verschwunden. Alles, was OneDrive braucht, ist weiterhin vorhanden - hinter einem einzigen Schalter -, sodass es später ohne einen Neubau zurückkommen kann, und Ihre bestehenden Verbindungen bleiben unangetastet.

## [3.20.1] - November 2026

**Zusammenfassung:** Ordner in OneDrive lassen sich jetzt wirklich anlegen. Die App hat die Anfrage in einer Form geschickt, die der Datenträger nicht akzeptiert: jeder Versuch wurde mit HTTP 400 abgelehnt, und es wurde nichts angelegt. Die Anfrage wird jetzt so gesendet, dass der Datenträger sie akzeptiert.

### What changed

**Behoben** **Ordner in OneDrive anzlegen schlug mit HTTP 400 fehl** - Die App hat den neuen Ordner mit einem Typ-Hinweis versehen, den Microsoft bei dieser Anfrage nicht akzeptiert; der Datenträger lehnte jeden Versuch ab und der Ordner wurde nie angelegt. Der Ordner wird jetzt angelegt, und bei anderen Problemen zeigt die App den Fehler an, den der Datenträger selbst gemeldet hat.

## [3.20.0] - November 2026

**Zusammenfassung:** OneDrive ist nicht mehr nur lesend. Die in 3.18.0 hinzugefügte Verbindung kann jetzt auch auf das Laufwerk schreiben - Datei hochladen, Ordner anlegen, umbenennen, löschen, wie bei den anderen Netzlaufwerken. Die Anmeldung fragt nun Lese- und Schreibzugriff an, und *Testen der Verbindung* erkennt endlich die Sitzung, mit der Sie sich bereits angemeldet haben.

### What changed

**Hinzugefügt: OneDrive kann jetzt auf das Laufwerk schreiben** Datei hochladen, Ordner anlegen, umbenennen und löschen wirken sich wirklich auf das Laufwerk aus; Gelöschtes landet im Papierkorb und wird nicht endgültig entfernt. Ein neuer Ordner ersetzt nie einen gleichnamigen - bei gleichem Namen verweigert die App den Namen.
**Hinzugefügt: Auch große Dateien lassen sich hochladen** Bis 250 MB in einem Durchgang, größere Dateien in Blöcken von 5 MB, mit Anzeige des Fortschritts.
**Hinzugefügt: *Testen der Verbindung* nutzt jetzt Ihre vorhandene Anmeldung** Früher hieß es trotz der Anzeige *autorisiert*, es fehle ein Anmeldenachweis. Jetzt wird die gespeicherte Sitzung verwendet, ein abgelaufenes Token wird selbst erneuert, und nur ohne Anmeldung wird ein fehlender Nachweis gemeldet.
**Hinzugefügt: Ältere Sitzungen funktionieren weiter** Sitzungen von vor dieser Version lassen sich weiterhin erneuern, lesen, herunterladen und indizieren. Zum Schreiben ist eine erneute Anmeldung nötig, weil Microsoft den erweiterten Zugriff erst beim Autorisieren gewährt.
**Behoben: Die Spalte *Freier Speicher* in der Liste unter *Standorte* ist jetzt bündig mit den übrigen Spalten.** Der Text in dieser Spalte stand vorher oben in seiner Zelle, während die anderen Spalten ihn mittig zeigten, sodass die Zeilen uneinheitlich wirkten. Die Spalte richtet ihren Text jetzt vertikal mittig aus wie die anderen.

## [3.18.0] - November 2026

**Zusammenfassung:** OneDrive ist jetzt der vierte Netdisk-Anbieter: In den *Einstellungen* steht es unter der Überschrift *Netzlaufwerk hinzufügen* direkt neben *Baidu Drive*, *Quark Drive* und *Aliyun Drive*. Sie melden sich mit Ihrem Microsoft-Konto in Ihrem eigenen Systembrowser an, ein Token müssen Sie nicht von Hand kopieren, und die Sitzung landet im verschlüsselten Anmeldeinformationsspeicher der App. Diese Version ist nur lesend: Verzeichnisse durchsuchen, Dateien lesen und herunterladen sowie die Verbindung in die globale Suche aufnehmen geht - hochladen, Ordner anlegen, umbenennen und löschen gibt es noch nicht.

### What changed

**Hinzugefügt: OneDrive ist jetzt der vierte Netdisk** In den *Einstellungen* stehen unter der Überschrift *Netzlaufwerk hinzufügen* jetzt vier Schaltflächen: *Baidu Drive*, *Quark Drive*, *Aliyun Drive* und *OneDrive*. Wählen Sie *OneDrive*, öffnet sich das Verbindungsformular, und dort tragen Sie die Client-ID Ihrer eigenen Azure-Anwendung ein, also die Microsoft-Entra-Anwendung, die Sie für OneDrive registriert haben. Die App bringt kein client_id mit, die Client-ID müssen Sie selbst eintragen.
**Hinzugefügt: OneDrive meldet Sie in Ihrem eigenen Browser an** Starten Sie die Anmeldung, öffnet sich die Microsoft-Anmeldeseite im Standardbrowser Ihres Systems, und dort melden Sie sich mit Ihrem Microsoft-Konto an. Das Ergebnis nimmt die App über eine Rückschleifadresse auf diesem Rechner entgegen - *http://localhost* mit einem zufälligen Port -, deshalb gibt es kein Token und keinen Code von Hand zu kopieren und nichts in das Formular zu kleben. Die Anmeldung läuft mit PKCE, bei Microsoft werden nur die lesenden Dateirechte und die Offline-Anmeldung angefragt (*Files.Read* und *offline_access*), und ein Client-Secret kommt nirgends vor.
**Hinzugefügt: Die OneDrive-Sitzung landet im verschlüsselten Anmeldeinformationsspeicher der App** Ist die Anmeldung durch, wird die Sitzung in den Anmeldeinformationsspeicher der App geschrieben und mit Windows DPAPI verschlüsselt, so dass sie auf diesem Rechner bleibt. Das Token selbst wird nicht an die Oberfläche zurückgegeben: das Formular zeigt Ihnen nur an, ob autorisiert ist und wann die Sitzung abläuft.
**Hinzugefügt: Die OneDrive-Verbindung lässt sich vorher testen** Die Schaltfläche zum Testen der Verbindung fragt OneDrive einmal selbst, ob das Konto ankommt. Geht es nicht, erfahren Sie das hier, statt erst beim Öffnen eines Verzeichnisses.
**Hinzugefügt: Dateien von OneDrive werden von der globalen Suche gefunden** Wie bei Ihren anderen Netdisks können Sie eine OneDrive-Verbindung mit *In die globale Suche aufnehmen* in die Suche holen; die Dateien dieses Laufwerks werden indiziert und erscheinen in den Suchergebnissen neben Ihren lokalen Dateien. Der Index wird weiterhin nur auf Ihren Befehl hin neu aufgebaut - *Einstellungen* -> *Globale Suche* -> *Cloud-Index neu aufbauen* -.
**Hinzugefügt: Was OneDrive in dieser Version kann und was nicht** Verzeichnisse auflisten, Dateien lesen und in einen lokalen Ordner herunterladen - das geht. Dateien hochzuladen, Ordner anzulegen, umbenennen und zu löschen, gibt es in dieser Version nicht, und Bilder aus OneDrive haben noch keine Miniaturansicht: Sie zeigen weiterhin das normale Dateisymbol.

## [3.17.0] - November 2026

**Zusammenfassung:** Dateien auf Ihren Netdisks lassen sich jetzt mit der globalen Suche der App finden - Sie entscheiden für jede Verbindung selbst, ob sie teilnimmt, so geht nichts ohne Ihr Zutun ins Netzwerk. Ein neu hinzugefügter Netdisk bringt seinen eigenen Namen schon mit, und ein Favorit kann im Menü einen eigenen Namen bekommen, ohne dass die echte Datei oder der echte Ordner dahinter angetastet wird.

### What changed

**Hinzugefügt: Netdisk-Dateien sind jetzt über die globale Suche auffindbar** Die globale Suche ist früher nur über Ihre lokalen Laufwerke gegangen, si bien qu une Datei sur Baidu Netdisk, Quark Netdisk ou Aliyun Drive nie ein Treffer war. Beim Hinzufügen eines Netdisks können Sie jetzt *Zur globalen Suche hinzufügen* anhaken; die Dateien dieses Laufwerks werden indiziert und erscheinen in den Suchergebnissen neben Ihren lokalen Dateien. Die Entscheidung fällt pro Verbindung, und das Kästchen ist anfangs leer: Ein Laufwerk in den Index aufzunehmen heißt, ins Netzwerk zu gehen und das API-Kontingent dieses Laufwerks zu verbrauchen - das sollte die App nicht für Sie entscheiden. Der Index wird nur neu aufgebaut, wenn Sie es verlangen - *Einstellungen* -> *Globale Suche* -> *Cloud-Index neu aufbauen* -, damit die App nie von sich aus einen Netdisk durchkriecht. Lässt sich ein Laufwerk in diesem Moment nicht lesen, wird das gemeldet, die übrigen Verbindungen werden wie üblich indiziert.
**Hinzugefügt: Ein neu hinzugefügter Netdisk bringt jetzt seinen eigenen Namen mit** Beim Hinzufügen eines Netdisks blieb das Namensfeld früher leer, jedes Laufwerk musste von Hand benannt werden. Der Name des Anbieters wird jetzt für Sie eingetragen - *Baidu Netdisk*, *Quark Netdisk* oder *Aliyun Drive* -, und Sie können ihn ändern, wenn Sie das Laufwerk lieber anders nennen möchten. Das Umbenennen einer bereits vorhandenen Verbindung bleibt unberührt: Der Name, den Sie vergeben haben, bleibt erhalten.
**Hinzugefügt: Ein Favorit kann jetzt einen eigenen Namen bekommen** Favoriten wurden unter dem Namen der Datei oder des Ordners dahinter angezeigt, und das ist nicht immer der Name, den Sie im Menü sehen möchten. Sie können einem Favoriten jetzt einen eigenen Anzeigenamen geben - beim Hinzufügen oder danach über *Anzeigenamen bearbeiten* im Menü der Karte. Nur der Name im Menü ändert sich: Die Datei und der Ordner dahinter behalten ihre echten Namen, und der Favorit öffnet weiterhin dieselbe Stelle.

## [3.16.1] - November 2026

**Zusammenfassung:** Aliyun Drive lässt sich jetzt direkt in der App verbinden - ein Anmeldefenster öffnet sich in der App, Sie scannen den QR-Code mit dem Telefon, und das Laufwerk wird zu einer Spalte, die Sie durchsuchen und lesen können. Sie ist nicht mehr nur lesend: Sie können auf dem Laufwerk Ordner anlegen, Dateien hochladen, löschen und umbenennen, genau wie bei Ihren anderen Netdisks. Bilder auf dem Laufwerk zeigen jetzt eine Miniaturansicht, sowohl in der Miniaturansicht als auch in der Listenansicht, und ein Klick auf eine Datei wählt nur diese eine Datei aus, auch wenn der Ordner mehrere Dateien mit demselben Namen enthält, und ein Laufwerk, das sich nicht lesen lässt, sagt das jetzt, statt still nichts zu tun.

### What changed

**Hinzugefügt: Aliyun Drive kann als dritter Netdisk-Anbieter hinzugefügt werden.** Im Tab *Netdisks* unter *Remote* in den *Einstellungen* bietet *Netdisk hinzufügen* jetzt *Aliyun Drive* neben *Baidu Netdisk* und *Quark Netdisk* an. Ein Anmeldefenster öffnet sich in der App, ein Scan des QR-Codes genügt, und die Sitzung landet im verschlüsselten Anmeldeinformationsspeicher der App - es gibt kein Token, das man von Hand kopieren müsste. Ist die Verbindung gespeichert, verhält sie sich wie jede andere Remote-Verbindung: Das Laufwerk wird mit seinen echten Dateinamen aufgeführt, und eine Datei lässt sich in einen lokalen Ordner lesen.
**Hinzugefügt: Aliyun Drive kann jetzt auch auf Ihr Laufwerk schreiben.** Zusätzlich zum Auflisten eines Ordners und zum Lesen einer Datei legt der Anbieter jetzt Ordner an, lädt Dateien hoch, löscht sie und benennt sie um. Ein Verschieben in einen anderen Ordner und Teilen sind weiterhin nicht dabei - beides bietet die App bei keinem Netdisk an. Das Tresor-Laufwerk wird erkannt, aber nicht entsperrt.
**Behoben: Aliyun Drive hängt nicht mehr zwanzig Sekunden und meldet dann eine abgebrochene Verbindung.** Das Gateway vor Aliyun Drive sendet den Inhalt einer Antwort nur, wenn die Anfrage um gzip-komprimierte Inhalte bittet. Ohne diesen Anfrage-Header kam nur der Antwortkopf zurück, der Inhalt wurde etwa zwanzig Sekunden zurückgehalten und die Verbindung dann abgeschnitten - bei Ihnen kam das als *die Verbindung zu Aliyun Drive wurde unterbrochen* an. Der HTTP-Client vereinbart jetzt gzip so, wie es sollte, das Auflisten eines Ordners dauert damit Millisekunden statt eines Timeouts.
**Behoben: Ein Fehler bei einer Remote-Verbindung wird jetzt in Worten gemeldet, die zum Laufwerk passen.** Die Ersatzmeldung, die erscheint, wenn ein Netdisk nicht erreichbar ist, nannte bisher einen fest verdrahteten Anbieter. Jetzt nennt sie den Anbieter, bei dem es tatsächlich fehlgeschlagen ist, sodass ein Problem mit Aliyun Drive nicht mehr von einem anderen Laufwerk handelt.
**Behoben: Ein angeschlossenes Handy erscheint im Ordnerbaum, und seine Brotkrümelführung führt hinein.** Der Pfad eines Handys im Windows-Shell-Namensraum lässt sich vom Frontend nicht zerlegen - er enthält Trennzeichen, die keine Verzeichnistrennzeichen sind - deshalb wurden die Ebenen innerhalb des Handys zu einem vagen Eintrag *Gerät* zusammengefasst. Die Hierarchie wird jetzt Ebene für Ebene aus der Shell selbst geholt: Der Baum zeigt damit auch Gerätewurzeln ohne Laufwerksbuchstaben, und die Adressleiste führt durch die echten Namen jeder Ebene statt durch eine allgemeine Bezeichnung.
**Behoben: Der Anmelde-QR-Code wird jetzt von Screenreadern vorgelesen.** Das Bild trug vorher keinen Text und galt damit als Dekoration, sodass Screenreader es stillschweigend übersprungen haben. Jetzt trägt es eine Beschreibung und wird wie jedes andere benannte Element vorgelesen.
**Hinzugefügt: Bilder auf einem Aliyun Drive Netdisk zeigen jetzt eine Miniaturansicht.** Miniaturansichten wurden früher erzeugt, indem das Bild von der Festplatte gelesen wurde, und eine Datei auf einem Netdisk hat keinen Pfad auf einer Festplatte - deshalb konnte kein einziges Bild in einem Netdisk jemals eine Vorschau anzeigen. Jetzt fragt die App das Netdisk selbst nach dem Bild, lädt die Bilddaten selbst herunter und erzeugt die Miniaturansicht daraus - genau so, wie ein lokales Bild behandelt wird -, sodass ein Link, der abläuft oder einen direkten Ladevorgang verweigert, die Vorschau nicht mehr zerstören kann. Die Miniaturansichten der Remote-Bilder liegen in einem eigenen Cache-Ordner, damit sie nie mit den lokalen verwechselt werden. Aliyun Drive ist heute das Netdisk, das Bilder auf diese Weise liefern kann; Baidu Netdisk und Quark Netdisk behalten ihr normales Dateisymbol.
**Behoben: Remote-Bilder zeigen jetzt auch in der Miniaturansicht (Rasteransicht) eine Miniaturansicht.** Nur die Listenansicht hat bisher Remote-Bilder gezeigt; die Rasteransicht blieb leer, obwohl die App das Bild schon geholt hatte. Die Größe, die das Raster angefordert hat, schwankte zwischen einigen knapp verschiedenen Werten, und jede Schwankung galt als ein anderes Bild, sodass keines davon jemals wiederverwendet wurde; die Größe wird jetzt auf feste Stufen gerundet. Eine einmal fehlgeschlagene Vorschau wurde ebenfalls als endgültiges Ergebnis behandelt und nie erneut versucht, und eine unterbrochene Runde hinterließ ihre „in Arbeit“-Markierungen, sodass die nächste Runde gar nicht erst begann. Alle drei sind behoben: Die Rasteransicht zeigt Remote-Bilder, eine fehlgeschlagene Vorschau wird ein paarmal wiederholt, und ein Ordnerwechsel blockiert die nächste Runde nicht mehr.
**Behoben: Ein Netdisk, das nicht gelesen werden kann, sagt das jetzt, statt nichts zu tun.** Wenn das Laufwerk nicht gelesen werden konnte, sprang die App still zum Standardordner zurück, sodass ein Klick auf eine Remote-Verbindung wirkte, als wäre nichts passiert - kein Inhalt und keine Meldung. Der Fehler bleibt jetzt dort, wo er passiert ist: Die Spalte behält die Verbindung offen und zeigt den Grund daneben an.
**Behoben: Ein Klick auf eine Datei in einem Netdisk wählt nicht mehr zwei Dateien aus.** Ein Netdisk-Ordner kann mehrere Dateien mit demselben Namen enthalten, alle bekamen aber denselben Pfad, weil ein Pfad aus dem übergeordneten Ordner plus dem Dateinamen gebildet wird. Die App verglich diesen Pfad, wenn sie entschied, was ausgewählt war, und so leuchtete beim Klick auf eine Datei die andere mit auf. Jeder Remote-Eintrag trägt jetzt eine eigene Identität, die vom Laufwerk stammt, und die Auswahl vergleicht diese Identität - genau die Datei, auf die Sie geklickt haben, wird ausgewählt. Umbenennen, Löschen oder das gleichzeitige Kopieren mehrerer Dateien eines Netdisk-Ordners arbeitet weiterhin mit dem Dateinamen, daher werden zwei Dateien mit gleichem Namen durch diese Aktionen noch nicht unterschieden.
**Geändert:** **Die Netdisk-Überschrift im Schwebemenü der Remote-Verbindungen trägt keine Zeile mit Hinzufügen-Schaltflächen mehr.** Beim Überfahren von *Remote* in der Seitenleiste standen neben der Netdisk-Überschrift drei Schaltflächen - *Netdisk hinzufügen*, *Quark Netdisk* und *Aliyun Drive*. Sie sind jetzt weg: Das Menü ist da, um die vorhandenen Verbindungen zu öffnen; neue Verbindungen legt man in den *Einstellungen* unter *Remote* an, wo alle drei Netdisks beieinander stehen. Der Abschnitt *Remote-Verbindung* behält seine eigene Hinzufügen-Schaltfläche.
## [3.15.0] - November 2026

**Zusammenfassung:** Wenn Sie ein Handy oder einen USB-Stick an den Rechner anschließen, erscheint es jetzt unter *Standorte*, und wenn Sie eines davon aus dem Windows-Explorer öffnen, landen Sie im Gerät selbst, statt auf einer leeren Seite zu bleiben.

### What changed

**Behoben: Ein angeschlossenes Handy oder ein USB-Stick erscheint jetzt unter *Standorte*.** *Standorte* listete bisher nur die Laufwerke auf, die Windows als gewöhnliche Datenträger meldet. Ein per MTP angeschlossenes Handy ist kein solcher Datenträger, es tauchte also nie auf, und ein USB-Stick konnte ebenso durchfallen, solange Windows seine Größe noch nicht gemeldet hatte. Die Liste der Geräte wird jetzt über die Windows-Shell selbst zusammengestellt, sodass ein angeschlossenes Handy mit seinem eigenen Namen erscheint und Laufwerke ohne gemeldete Größe nicht mehr aussortiert werden. Angeschlossene Handys und USB-Sticks stehen in einem eigenen Bereich *Geräte*.

**Behoben: Ein Handy aus dem Windows-Explorer öffnet jetzt wirklich das Handy.** Wenn Alpha File Manager als Standard-Dateimanager eingestellt ist, wurde beim Doppelklick auf ein Handy in Windows der Pfad an den Windows-Explorer zurückgegeben, obwohl die App diesen Pfad schon verworfen hatte - so blieb nur die Seite *Standorte* übrig. Der Pfad bleibt jetzt erhalten und wird in der App geöffnet, sodass Sie durch die Ordner auf dem Handy gehen können wie durch jeden anderen Ordner.

**Hinzugefügt: Ein Gerät lässt sich an den Windows-Explorer zurückgeben.** Wenn sich ein Gerät in der App nicht öffnen lässt, bietet der Hinweis jetzt an, es stattdessen im Windows-Explorer zu öffnen, so bleiben Sie nicht hängen.

**Behoben: Ein Gerät, das nicht lesbar ist, leert nicht mehr die ganze Seite *Standorte*.** Die Laufwerke und die angeschlossenen Geräte werden jetzt nebeneinander abgerufen, damit ein Gerät, das nicht antwortet, nicht auch noch die Laufwerke verschwinden lässt.

## [3.14.1] - November 2026

**Zusammenfassung:** Focus Sync kann den Ordner, den Sie gerade ansehen, wieder in die Dialoge zum Öffnen und Speichern anderer Programme setzen, und die Setup-Datei enthält jetzt den Helfer, der zu dieser Version gehört, statt eines älteren.

### What changed

**Behoben: Focus Sync füllt die Dialoge zum Öffnen und Speichern anderer Programme wieder.** Die Prüfung, die entscheidet, ob ein Ordner an ein anderes Programm übergeben werden darf, war zu streng geworden: jeder Versuch wurde abgelehnt, und der Ordner, den Sie ansehen, erreichte den Dialog nie. Ordner, die wirklich auf der Festplatte liegen, werden wieder durchgelassen, und der Ordner wird übergeben, sobald Sie ihn betreten - das nächste Dialogfenster zum Öffnen oder Speichern startet also schon an der richtigen Stelle.

**Behoben: Focus Sync füllt das Protokoll nicht mehr immer wieder mit derselben Zeile.** Der Helfer beantwortete seine eigene Zustandsprüfung, indem er jedes Mal, wenn er gefragt wurde, eine neue Zeile ins Protokoll schrieb; dadurch wuchs das Protokoll von selbst und schob die wichtigen Meldungen aus dem Blick. Die Zustandsprüfung bleibt jetzt still, und nur echte Ereignisse werden protokolliert.

**Behoben: Die Setup-Datei enthält jetzt den aktuellen Helfer statt eines alten.** Der Installer lieferte weiterhin den Helfer eines früheren Builds, sodass die Installation das frühere Verhalten wieder auf den Rechner brachte. Die Setup-Datei enthält jetzt den Helfer, der zu dieser Version gehört, und der Installer ersetzt damit die Kopie in Ihrem Benutzerdatenordner.

**Behoben: Focus Sync hält seine Diagnosedaten lesbar und übergibt keine Ordner mehr, die nicht auf der Festplatte liegen.** Die Zustandsprüfung lief alle fünfzehn Sekunden und schob das Protokoll beiseite, sodass die Einträge, die Sie brauchten, aus dem Blick gerieten. Die Zustandsprüfung nimmt jetzt nicht mehr an den Diagnosedaten teil, und Ordner, die es nur an einem virtuellen Ort gibt - etwa eine Verbindung zu einem Netzlaufwerk -, werden dem Helfer nicht mehr wie gewöhnliche Ordner übergeben.

**Behoben: Derselbe Ordner wird nicht mehr zweimal in einen Dialog gesetzt.** Der Helfer konnte den Ordner des Dialogs zweimal setzen: einmal, wenn die Anwendung Ihnen mitteilte, welchen Ordner Sie gerade ansehen, und noch einmal, wenn sich der Dialog selbst geöffnet hat. Jetzt wird der Ordner nur noch einmal gesetzt. Wenn Sie zu einem anderen Ordner wechseln oder den Dialog selbst verschieben, wird er weiterhin wie bisher synchronisiert.

## [3.14.0] - November 2026

**Zusammenfassung:** Das Quark-Cloud kann jetzt neben dem Baidu-Cloud verbunden werden - im Reiter *Netzlaufwerk* unter *Einstellungen* → *Remote* hinzufügen, einmal im eingeblendeten Fenster anmelden und browsen, laden herunter und kopieren wie beim Baidu-Cloud.

### What changed

**Hinzugefügt: Das Quark-Cloud lässt sich als zweiter Netzlaufwerk-Anbieter hinzufügen.** Im Reiter *Netzlaufwerk* unter *Einstellungen* → *Remote* bietet der Abschnitt *Netzlaufwerk hinzufügen* *Baidu-Cloud* und *Quark-Cloud* an. Wählen Sie einen davon, und das Anmeldefenster öffnet sich sofort in der App. Nach der Anmeldung fragt ein Dialog nach dem Verbindungsnamen, dem lokalen Ordner und dem Startverzeichnis, zeigt an, dass Sie angemeldet sind, und das Speichern legt die Verbindung an. Die gespeicherte Verbindung verhält sich danach wie jede andere Remote-Verbindung: das Wurzelverzeichnis auflisten, in Unterordner wechseln, eine Datei auf den Rechner herunterladen, eine entfernte Datei in einen lokalen Ordner kopieren und sie nach einem Neustart weiterhin vorfinden. Eine Quark- und eine Baidu-Verbindung können gleichzeitig bestehen, ohne sich in die Quere zu kommen, und ist die gespeicherte Sitzung abgelaufen, meldet die App, dass Sie sich neu anmelden müssen, statt stillschweigend zu scheitern.

**Geändert: Die Remote-Einstellungsseite beginnt jetzt mit den Reitern.** Die Einführung, die früher über den Reitern *Netzlaufwerk* und *Remote-Verbindung* stand, ist in die Reiter selbst gewandert: der Netzlaufwerk-Reiter erklärt, was eine Netzlaufwerk-Verbindung ist, der Reiter für Remote-Verbindungen erklärt die übrigen Verbindungstypen.

**Behoben: Dateien aus einem Netzlaufwerk-Ordner lassen sich wieder kopieren.** Ein Rechtsklick auf eine Datei in einem Netzlaufwerk-Ordner bietet wieder *Kopieren* an, und beim Einfügen in einen lokalen Ordner landet die Datei dort, statt dass nichts passiert.

## [3.13.7] - November 2026

**Zusammenfassung:** Die App meldet jetzt, ob eine Tastenkombination bereits von Windows oder von einem anderen Programm belegt ist – damit ist ein Befehl, der scheinbar grundlos nicht ausgeführt wird, kein Rätsel mehr.

### What changed

**Hinzugefügt: Tastenkombinationen, die ein anderes Programm bereits belegt, werden jetzt gekennzeichnet.** Eine Kombination wie `Ctrl+Shift+P` kann systemweit von einem anderen Programm registriert sein, bevor Alpha File Manager sie überhaupt sieht. Der Tastendruck wird dann vom Betriebssystem verschluckt, der Befehl läuft einfach nicht, und auf dem Bildschirm steht kein Wort darüber. Die Shortcut-Liste unter *Einstellungen* prüft nun jede Belegung gegen das Betriebssystem und markiert die bereits vergebenen; der Shortcut-Editor zeigt dieselbe Warnung beim Aufzeichnen einer neuen Kombination. Die Standardbelegungen bleiben unverändert, und eine Warnung verhindert das Speichern nie – sie teilt mit, dass die Taste nur wirkt, solange das andere Programm nicht läuft.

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

**Summary:** Bilder lassen sich jetzt direkt im Kontextmenü drehen und spiegeln, die Änderung wird sofort gespeichert; ein an der Taskleiste angeheftetes Symbol übersteht ein Update; und die Rechtsklick-Menü der globalen Suchergebnisse ist wieder da, samt „Ordner öffnen“.

### What changed

**Hinzugefügt:** Bilder im Kontextmenü drehen und spiegeln. Bei einer einzelnen Bilddatei bietet das Kontextmenü jetzt *Nach links drehen*, *Nach rechts drehen*, *Horizontal spiegeln* und *Vertikal spiegeln*. Die Auswahl bearbeitet das Bild und schreibt es sofort in dieselbe Datei zurück: kein Dialog, kein *Speichern unter*, keine zweite Rückfrage. Drehen und Spiegeln sind zueinander umkehrbar, das ursprüngliche Aussehen lässt sich also jederzeit wiederherstellen. Die vier Einträge erscheinen nur bei einem einzelnen Bild – nicht bei Ordnern, nicht bei mehreren Dateien und nicht bei SVG.

**Behoben:** Ein an der Taskleiste angeheftetes Symbol verschwindet nach einem Update nicht mehr. Die Installation einer neuen Version startete den alten Deinstallierer, als ob man das Programm entfernen wollte, und der nahm dabei auch das Taskleistensymbol mit. Bei einer Installation über eine bestehende Version übergibt der alte Deinstallierer jetzt, statt aufzuräumen; angeheftetes Symbol, Startmenü-Verknüpfung und Autostarteintrag bleiben, wo sie sind. Eine bewusste Deinstallation entfernt sie weiterhin.

**Behoben:** Die globalen Suchergebnisse haben wieder ihr Rechtsklick-Menü. Die Ergebnisliste war auf eine schlanke Liste umgestellt worden, und das Menü verschwand mit ihr: Rechtsklick auf ein Ergebnis tat nichts, und „Ordner öffnen“ – der Eintrag, der zum Ordner der Datei springt und sie auswählt – fehlte ebenfalls. Das Menü ist wieder da, es trägt den Eintrag, den man tatsächlich angeklickt hat, und weiß, dass es Suchergebnisse sieht: „Enthaltenden Ordner öffnen“ öffnet den Ordner in der Navigationsleiste neben dem Feld und wählt die Datei dort aus, während „Ordner öffnen“ den Ort an den Windows-Explorer übergibt. Einträge, die im Feld nichts ausrichten können, fehlen lieber, als dass sie wirkungslos erscheinen.

**Verbessert:** Das Bearbeiten eines großen Bildes friert das Fenster nicht mehr ein. Die Arbeit läuft im Hintergrund, ein Hinweis zeigt den Fortschritt, bis das Bild zurückgeschrieben ist, und eine beschädigte Datei meldet das Problem, statt die Anwendung mitzunehmen.

## [3.8.0] - October 2026

**Summary:** Der *Archivpapier*-Look hat eine zweite Runde hinter sich. Die beiden *Warm Paper*-Themes sind in der Hauptfläche heller und entsättigter, alle Symbole sind als helle beigefarbene Linienzeichnung gezeichnet, Ordnersymbole tragen einen gedämpften grünen Akzent, inaktive Reiter sind abgedunkelt und haben eine helle beige-graue Kante bekommen, die Listenüberschrift sitzt auf einem dunkleren Grund mit Linie darüber und darunter, und Ordner und Dateien teilen sich nicht mehr denselben Hintergrund. In *Lebendige Farben* sind die Schaltflächen der Symbolleiste nach ihrer Aufgabe eingefärbt, Reiter richten sich nach ihrem Titel, und das Anwendungssymbol wurde in der Warm-Paper-Farbpalette neu gezeichnet. Die Erweiterung *Pfade folgen* funktioniert außerdem wieder nach einem Update.

### What changed

**Verbessert: die *Warm Paper*-Themes wurden ein zweites Mal abgestimmt.** Die Hauptfläche ist heller und entsättigter als zuvor. Alle Symbole sind als einheitliche helle beige Linienzeichnung gezeichnet, Ordnersymbole tragen einen gedämpften grünen Akzent, inaktive Reiter sind abgedunkelt und tragen eine helle beige-graue Kante, die Listenüberschrift sitzt auf einem dunkleren Grund mit Linie darüber und darunter, und die Symbolleiste links ist ein tiefer Tint mit hellen Symbolen darauf.

**Verbessert: die Schaltflächen der Symbolleiste sind nach ihrer Aufgabe eingefärbt.** In *Lebendige Farben* bekommt jede Schaltfläche oben rechts eine eigene Farbe - geteilte Ansicht, Ordnerbaum, Details, Vergleich, mehr, Erweiterungen, Suche, neu, Filter - und die Schaltflächen links in der Adresszeile (zurück, vorwärts, eine Ebene höher, Start) ebenfalls je eine. Jede Farbe wurde gegen die Titelleiste des jeweiligen Themes berechnet, damit kein Symbol unter dem Kontrast von 3 : 1 fällt, den Grafiken ohne Text halten müssen.

**Verbessert: ein Reiter nimmt nur so viel Breite wie sein Titel braucht.** Reiter hatten alle dieselbe Breite, kurze Titel ließen eine Lücke und lange wurden zusammengedrückt. Jetzt wächst ein Reiter mit seinem Titel bis zu einem Maximum, und ein noch zu langer Titel wird mit Auslassungspunkten gekürzt.

**Verbessert: eine Ordnerzeile und eine Dateizeile sitzen nicht mehr auf demselben Grund.** In der Listenansicht bekommt eine Ordnerzeile einen eigenen, leicht wärmeren Ton, Dateien bleiben auf der glatten Fläche, und eine lange Liste lässt sich an der Form ablesen, statt jede Zeile zu lesen.

**Geändert: das Anwendungssymbol wurde in der Warm-Paper-Farbpalette neu gezeichnet.** Für die dunkle Schiene in der Oberfläche ist es ein heller Ordner mit dunklem Tinta-alpha darauf; für das Installationsprogramm und die Taskleiste ein dunkler Ordner mit hellem alpha.

**Behoben: die Erweiterung *Pfade folgen* funktioniert nach einer Installation oder einem Update wieder.** Der Uninstallationsschritt des Installers hat den geplanten Task der Erweiterung deaktiviert, der Installationsschritt hat ihn nur gestartet - bei einem deaktivierten Task kann das nicht gelingen. Der Installer aktiviert den Task jetzt vor dem Starten, damit die Erweiterung nach einem Update von selbst zurückkehrt. Antwortet sie noch nicht, starten Sie die Anwendung einmal neu.

**Behoben: das Installationsskript der Erweiterung schreibt keinen kaputten Titel mehr.** Der Gedankenstrich im Titel war als echtes Zeichen abgelegt und wurde mit der Codepage des Systems gelesen, sodass auf einem Windows mit anderer Sprache der Titel in der Erweiterungsliste als Zeichenbrei erschien. Das Skript ist jetzt reines ASCII, erzeugt den Gedankenstrich zur Laufzeit und repariert einen bereits kaputt geschriebenen Titel.

## [3.7.0] - October 2026

**Summary:** Die Marken-Themes haben Tiefe bekommen. *Warm Paper* liest sich nicht mehr wie eine einzige flache Cremefläche: die Symbolleiste links, die Reiter der geöffneten Verzeichnisse, der aktive Reiter, der Ordnerbaum, der Detailbereich rechts und die Navigationsspalte der Einstellungsseite sitzen jetzt je auf eigenem Ton, und der Ordnerbaum wechselt von Zeile zu Zeile die Farbe. *Lebendige Farben* malt die Symbole der Symbolleiste jetzt in unterschiedlichen Farben statt in einem einzigen Grau, und die Listenansicht zeigt an jedem Eintrag denselben farbigen linken Rand, den die Miniaturansicht schon hatte. *System folgen* ist als festes kühles Theme namens *Kühle Kiefer* erhalten geblieben, die Standarddeckkraft der Überlagerungen liegt jetzt bei 5 %, und die ganze Reihe wurde so überarbeitet, dass Hell und Dunkel beide stimmig bleiben.

### What changed

**Verbessert: Die Themes haben Tiefe statt einer einzigen flachen Farbe.** Das Fenster war früher ein einziges cremefarbenes Feld, in dem allein die Schrift die Dinge unterschied. Jetzt hat jeder Bereich seinen eigenen Ton, sodass das Auge sie ohne Lesen unterscheidet: die Symbolleiste links ist die dunkelste Fläche, die Reiter der Verzeichnisse, die Sie geöffnet haben, gehen durch einen zweiten und einen dritten Ton, der Reiter, in dem Sie gerade sind, hebt sich über sie hinaus, der Ordnerbaum wechselt von Zeile zu Zeile zwischen zwei Tönen, der Detailbereich rechts sitzt eine Stufe zurück, und die Navigationsspalte der Einstellungsseite hat einen eigenen Farbstich. Die Bildlaufleisten des Ordnerbaums sind in der Farbfamilie von *Warm Paper* gezeichnet statt im Systemgrau.

**Verbessert: Die Symbole der Symbolleiste in *Lebendige Farben* haben unterschiedliche Farben.** Die Symbole in der Symbolleiste des Dateibrowsers waren alle im selben Grauton gezeichnet, was sie wie eine verschwommene Reihe lesen ließ. In *Lebendige Farben* haben sie jetzt je nach Aufgabe unterschiedliche Farben, sodass Sie die gewünschte Schaltfläche auf einen Blick finden. Die beiden *Warm Paper*-Themes behalten ihr ruhiges Grau, denn genau darum geht es bei ihnen.

**Verbessert: Die Listenansicht zeigt einen farbigen linken Rand.** In der Miniaturansicht hatte jeder Eintrag bereits einen farbigen Streifen an seinem linken Rand. Die Listenansicht hatte ihn nur als Kennzeichnung für Einträge, die zum Kopieren oder Verschieben vorgemerkt sind. Jetzt zeigt die Art des Eintrags - ein Ordner, ein Bild, ein Video, eine Audiodatei, ein Dokument, ein Archiv - sich an der Farbe dieses Randes, in beiden Ansichten, damit sich die beiden Ansichten gleich lesen lassen.

**Geändert: *System folgen* ist jetzt ein festes kühles Theme namens *Kühle Kiefer*.** Dem Betriebssystem zu folgen ließ die Anwendung auf jedem Rechner anders aussehen, und darum geht es bei einem Marken-Theme nicht. Die Themenauswahl bietet es nicht mehr an; an seiner Stelle steht *Kühle Kiefer*, ein ruhiges blaugrünes Theme, das überall gleich bleibt und in der Auswahl neben den warmen Themes gut besteht. Eine frische Installation startet mit *Warmes Papier · Hell*. War Ihr gespeichertes Theme *System folgen*, werden Sie beim nächsten Start auf *Kühle Kiefer* umgestellt, und alle übrigen Einstellungen bleiben unberührt.

**Geändert: Die Standarddeckkraft der Überlagerungen liegt jetzt bei 5 %.** Die visuellen Effekte in den Einstellungen konnten so stark eingestellt werden, wie Sie wollten, der Standard war aber zu stark, um Text bequem darüber zu lesen. Sie starten jetzt bei 5 %, was den Effekt sichtbar lässt, ohne sich in den Weg zu stellen.
## [3.6.7] - October 2026

**Summary:** Die Themenauswahl ist kürzer geworden und das Standardaussehen hat sich geändert. Die sechs macOS-Finder-Themes und die unfertige eingebaute Option *Hell* sind entfernt; die Anwendung startet jetzt mit *Warmes Papier (Hell)*, einem der neuen Marken-Themes. *Dunkel* und *System folgen* bleiben unverändert.

### What changed

**Geändert: weniger Themes und ein neuer Standard.** Die Auswahl führte bisher zwölf eingebaute Erscheinungsbilder. Die sechs macOS-Finder-Themes (macOS Native, Refined Modern und Translucent Glass, jeweils in einer hellen und einer dunklen Version) sind entfernt, ebenso die eingebaute Option *Hell*, die noch als in Entwicklung gekennzeichnet war. Übrig bleiben *Dunkel*, *System folgen* und die drei Marken-Themes: *Warmes Papier (Hell)*, *Warmes Papier (Dunkel)* und *Vivid*. *Warmes Papier (Hell)* ist jetzt der Standard - eine frische Installation startet damit, und Ctrl+T wechselt zwischen ihm und *Dunkel*. War eines der entfernten Themes gespeichert, wechselt die Anwendung beim nächsten Start auf *Warmes Papier (Hell)* und lässt alle übrigen Einstellungen unberührt.

## [3.6.6] - October 2026

**Summary:** Eine Aktualisierung schlägt nicht mehr fehl, während die Anwendung noch läuft. Beim Installieren einer neuen Version über eine ältere konnte die Installation mit „Uninstall was not successfully“ abbrechen, selbst nachdem Sie im Hinweis zum Schließen der laufenden Anwendung auf OK geklickt hatten: Der alte Deinstallierer bat die Anwendung, sich zu schließen, wartete aber nicht darauf, dass sie wirklich endete, und fragte danach das Betriebssystem, ob die installierte Datei noch geöffnet war - die Antwort war weiterhin ja, und er gab auf. Der Installer schließt die Anwendung nun selbst und wartet, bis die Programmdatei tatsächlich freigegeben ist, bevor er den alten Deinstallierer aufruft, sodass die Frage gar nicht erst gestellt wird.

### What changed

**Behoben: Der Aktualisierungspfad ruft den Deinstallierer auf, der zusammen mit der vorherigen Version veröffentlicht wurde, und dieser Deinstallierer lässt sich nicht mehr ändern - er ist bereits auf genau den Rechnern, die aktualisiert werden. Er bat die laufende Anwendung, sich zu schließen, kehrte sofort zurück und fragte etwa zwei Sekunden später das Betriebssystem, ob das installierte Programm noch benutzt wurde. Die Antwort war weiterhin ja, also zeigte er „Die Anwendung wird ausgeführt, zum Beenden auf OK klicken“; selbst nach einem Klick auf OK konnte das Beenden scheitern, der Deinstallierer brach mit einem Fehler ab, und der Installer meldete eine fehlgeschlagene Deinstallation. Jetzt schließt der Installer die Anwendung selbst und wartet, bis die Programmdatei exklusiv geöffnet werden kann - ein Beweis dafür, dass kein Prozess sie mehr hält -, bevor er den alten Deinstallierer aufruft. Das Warten erfolgt in beide Richtungen: einmal vor dem Installieren und einmal vor dem Deinstallieren. Das Ergebnis: Die Frage wird gar nicht erst gestellt, und die Aktualisierung läuft von selbst weiter.**

**Neu: Drei Marken-Themes.** Die Themenauswahl enthält jetzt drei weitere Erscheinungsbilder. *Warmes Papier (Hell)* legt das gesamte Fenster auf einen cremefarbenen Grund, die Karten sind fast kantig, die Trennlinien hauchdünn und die kleinen Überschriften gesperrt. *Warmes Papier (Dunkel)* ist dieselbe Idee im Dunkeln: statt des üblichen kühlen Graus ein warmer Fastschwarz. *Vivid* ist die auffällige Variante: größere Radien an den Karten, eine dunkel stahlblaue Symbolleiste links und an jeder Karte ein farbiger Streifen am linken Rand, Akzentfarbe ist elektrisches Violett. Bei allen dreien bleibt das Layout unverändert: Die Symbolleiste behält genau ihre bisherige Breite, die Bereiche ihre Breite, und kein Schalter rückt sich. Das Stahlblau der Marke, das in keinem der sechs eingebauten Themes vorkam, tragen nun die Statusleiste und der Detailbereich.

## [3.6.5] - October 2026

**Summary:** Zwei sichtbare Dinge. Alle Standard-Hintergründe liegen jetzt im Installationspaket und lassen sich sofort umschalten - das Titelbild auf der Startseite wird neu gezeichnet, sobald man eines auswählt, statt auf einen Download zu warten, der womöglich nie fertig wird. Und die Themenauswahl bietet jetzt sechs Looks im Stil des macOS-Finders, je in hell und dunkel, direkt neben den bisherigen.

### What changed

**Behoben: Das Titelbild auf der Startseite wechselt sofort, wenn ein Hintergrund ausgewählt wird.** Ein Klick auf das Titelbild öffnete den Hintergrund-Manager, aber eine dort gewählte Datei blieb ohne sichtbare Wirkung - das Bild änderte sich nicht. Der Grund: Alle Standard-Hintergründe wurden beim Klick noch aus dem Netz geladen, der Wechsel dauerte daher entweder lange oder fand gar nicht statt. Jetzt liegen sie alle im Installationspaket (21 Bilder, rund 24 MB), die Liste öffnet ohne einen einzigen Netzzugriff, und das Titelbild wird in einem Bruchteil einer Sekunde neu gezeichnet - auf dem Testrechner etwa 240 ms.

**Hinzugefügt: Sechs Themes im Stil des macOS-Finders.** Die Themenauswahl enthält jetzt drei neue Looks, jeweils in einer hellen und einer dunklen Fassung, die sich jederzeit mit den bisherigen umschalten lassen. *macOS Native* ist die schlichte Variante: weisses Fenster, hellgraue Seitenleiste, das System-Blau, haarfeine Trennlinien. *Refined Modern* behält die nahezu schwarze Akzentfarbe der Anwendung und ändert stattdessen die Ebenen - grössere Radien, weichere Schatten, mehr Luft. *Translucent Glass* lässt das Bild hinter dem Fenster durch Menüs und Pop-ups scheinen. Die drei bisherigen - Light, Dark und dem System folgen - bleiben genau wie sie waren.

## [3.6.4] - October 2026

**Summary:** Drei Dinge, eines davon unsichtbar. Die Anwendung belegt deutlich weniger Speicher als zuvor - auf demselben Rechner, demselben Konto und demselben Laufwerk sinkt der Arbeitssatz beim Kaltstart von 961,2 MB auf 742,8 MB (-22,7 %), der Cache auf der Festplatte von 805,58 MB auf 66,21 MB (-91,8 %). Ein Absturz des WebView2-Renderprozesses lässt kein weißes Fenster mehr stehen: Ein Wächter lädt die Seite neu und fragt nur dann nach einem Neustart, wenn sie nicht zurückkommt. Und die globale Suche liefert bei kurzen Suchbegriffen nicht länger nichts: "pdf", "doc" oder "095" fanden früher oft überhaupt nichts.

### What changed

**Verbessert: Die Anwendung belegt deutlich weniger Speicher.** Der Miniaturansicht-Cache der Oberfläche wird bei jeder Ansichtsänderung nicht mehr komplett neu aufgebaut (der Renderprozess gibt 68 MB zurück - fast die gesamte Einsparung kommt von hier), das versteckte Quick-View-Fenster wird nicht mehr vorab gestartet (ein ganzer WebView2-Renderprozess weniger), und eine Reihe struktureller Änderungen (Suchindex, Verzeichnisüberwachung, virtualisierte Liste) erledigt den Rest. Der angesammelte Miniaturen- und Suchindex-Cache wurde ebenfalls gelöscht: 739 MB weniger auf der Festplatte, bei Bedarf neu aufgebaut.

**Hinzugefügt: Ein Absturz von WebView2 erholt sich selbst.** Starb der Renderprozess, blieb das Fenster weiß und es half nur ein Neustart des Programms. Ein Wächter behält ihn jetzt im Blick: Verschwindet der Renderprozess oder sendet die Oberfläche mehr als 20 Sekunden lang keinen Heartbeat, wird die Seite neu geladen. Kommt sie zurück, passiert nichts. Kommt sie nicht zurück, fragt ein Systemdialog, ob das Programm neu gestartet werden soll - einmal je Absturz, damit er nicht nervt.

**Behoben: Kurze Suchbegriffe in der globalen Suche fanden nichts.** Die Suche nach "pdf", "doc" oder "095" lieferte meist eine leere Liste. Die Bewertung kehrte bei "der Name enthält die Suchanfrage" früh zurück, sodass der Token-Vergleich nie an die Reihe kam: Ein Treffer wie "doc" in "report.docx" kam nur auf 0,845 Punkte, während die Schwelle für dreistellige Suchbegriffe bei 0,9 liegt - er wurde also weggeworfen und die Suche nach Dateiendungen blieb fast immer leer. Die beiden Wege behalten jetzt den höheren der beiden Werte, sodass auch ein Treffer, der nicht am Anfang des Namens steht, die Schwelle übersteht. Die Schwelle selbst bleibt unverändert; die unscharfe Suche bei kurzen Begriffen bleibt so streng wie bisher.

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

**Zusammenfassung:** Integration der System-Zwischenablage in andere Apps, Rahmenauswahl, verknüpfte geteilte Ansicht, Link-Verwaltung, passwortgeschützte ZIP-Archive, native Eigenschaften unter Windows, Erweiterungen der Extension-API, Unterstützung für Hebräisch und Verbesserungen am Navigator.

- [Neue Funktionen](#neue-funktionen)
  - [System-Zwischenablage](#system-zwischenablage)
  - [Rahmenauswahl](#rahmenauswahl)
  - [Verknüpfte geteilte Ansicht](#verknüpfte-geteilte-ansicht)
  - [Link-Verwaltung](#link-verwaltung)
  - [Native Eigenschaften](#native-eigenschaften)
  - [Spalten in der Listenansicht anpassen](#spalten-in-der-listenansicht-anpassen)
  - [Adresse „Standorte“](#adresse-standorte)
- [Erweiterungen](#erweiterungen)
  - [Extension-APIs und Ansichten](#extension-apis-und-ansichten)
- [Neue Einstellungen](#neue-einstellungen)
- [Neue Tastenkürzel](#neue-tastenkürzel)
- [Neue Sprachen](#neue-sprachen)
- [UX-Verbesserungen](#ux-verbesserungen)
  - [Archivextraktion](#archivextraktion)
  - [Raster-Sortierung](#raster-sortierung)
  - [Shell-Erweiterungen](#shell-erweiterungen)
  - [Sitzungsspeicher](#sitzungsspeicher)
  - [Navigator-Leistung](#navigator-leistung)
  - [Startseite und Kontextmenüs](#startseite-und-kontextmenüs)
- [UI-Verbesserungen](#ui-verbesserungen)
- [Fehlerbehebungen](#fehlerbehebungen)

### Neue Funktionen

#### System-Zwischenablage

Dateien, Ordner und Bilder lassen sich über die System-Zwischenablage zwischen Sigma File Manager und anderen Apps kopieren und einfügen.

- **Dateiübertragung zwischen Apps**: Elemente in SFM kopieren oder ausschneiden und in Apps wie den Datei-Explorer einfügen oder mit `Ctrl+V` Pfade und Dateien aus anderen Apps in den Navigator einfügen;
- **Bilder einfügen**: aus Browsern und anderen Apps kopierte Bilder direkt in einen Ordner einfügen;
- **Konfliktdialoge**: wenn eingefügte Elemente bereits vorhanden sind, `Umbenennen` oder `Zusammenführen` wählen und einzelne Dateikonflikte mit Ersetzen, Überspringen, Beide behalten oder Auf alle anwenden lösen;
- **Zwischenablage-Symbolleiste**: optionale Symbolleistenvorschau für Bilder und Dateipfade, die in anderen Apps kopiert wurden;

Die Symbolleiste lässt sich unter `Einstellungen > Erscheinungsbild > Zwischenablage` ein- und ausblenden. Das Einfügen mit `Ctrl+V` funktioniert auch bei ausgeblendeter Symbolleiste.

![system-clipboard](./public/changelog/assets/2.2.0/system-clipboard.webp)

#### Rahmenauswahl

Ziehen Sie im leeren Bereich des Navigators einen Auswahlrahmen auf, um mehrere Elemente auszuwählen.

- **Zusatztasten**: `Ctrl` oder `Shift` gedrückt halten, um Elemente zur aktuellen Auswahl hinzuzufügen; mit `Alt` wird die Auswahl umgekehrt;
- **Einfachere Auswahl**: optional die Abstände in Listen und Rastern vergrößern, damit sich der Auswahlrahmen leichter aufziehen lässt;

Aktivieren Sie diese Funktion unter `Einstellungen > Allgemein > Dateiansicht > Rahmenauswahl aktivieren`.

![box-selection](./public/changelog/assets/2.2.0/box-selection.webp)

#### Verknüpfte geteilte Ansicht

Der neue Modus `Verknüpft` vereinfacht Arbeitsabläufe in Spalten: Ein Klick auf einen Ordner im ersten Bereich zeigt dessen Inhalt im zweiten Bereich.

Der bestehende unabhängige Modus `Geteilt` bleibt unverändert. Der Modus lässt sich im Optionsmenü des Navigators unter `Modus der geteilten Ansicht` auswählen; mit `Ctrl+S` wird die geteilte Ansicht ein- oder ausgeschaltet.

Das Symbol des Infobereichs wurde ebenfalls aktualisiert, damit es sich leichter vom Symbol der geteilten Ansicht unterscheiden lässt.

![linked-split-view](./public/changelog/assets/2.2.0/linked-split-view.webp)

#### Link-Verwaltung

Im Navigator lassen sich Dateisystem-Links erstellen und prüfen.

- **Link erstellen**: symbolische Links, Verknüpfungen, Hardlinks und Junctions über das Kontextmenü erstellen (`Link erstellen`);
- **Link-Spalten**: optionale Listenspalten für Art, Links, Linkziel und Linkstatus (`Gültig`, `Defekt`, `Unbekannt`, `Nicht unterstützt`);
- **Öffnen**: Verzeichnisverknüpfungen und Symlink-Ordner führen zu ihren Zielen; andere Linkziele werden mit der Standard-App geöffnet;

![link-handling](./public/changelog/assets/2.2.0/link-handling.webp)

#### Native Eigenschaften

Unter Windows lässt sich der native Dialog `Eigenschaften` für ausgewählte Elemente über das Kontextmenü, das Aktionsmenü, `Alt+Enter` oder `Alt` + Doppelklick öffnen.

![native-properties](./public/changelog/assets/2.2.0/native-properties.webp)

#### Spalten in der Listenansicht anpassen

Spalten der Listenansicht können in der Breite geändert und neu angeordnet werden.

- **Größe ändern**: Spaltenränder ziehen, um die Breite zu ändern;
- **Reihenfolge und Sichtbarkeit**: Reihenfolge und Sichtbarkeit über das Menü `Spalten` in der Kopfzeile der Liste verwalten;
- **Breitenoptionen**: `Verfügbare Breite füllen` und `Mindestbreiten festlegen`;

![list-column-resize](./public/changelog/assets/2.2.0/list-column-resize.webp)

#### Adresse „Standorte“

Über die Stammadresse `Standorte` lassen sich Laufwerke und virtuelle Orte schneller aufrufen.

- **Adressleiste**: von der Stammebene eines Laufwerks eine Ebene nach oben wechseln oder `Standorte` über die Adressleiste oder den Adresseditor öffnen;
- **Favoriten und Tags**: Standorte können wie andere Verzeichnisse zu den Favoriten hinzugefügt und mit Tags versehen werden;
- **Geteilte Ansicht**: besonders nützlich, um Laufwerke zwischen Bereichen zu wechseln, ohne den Navigator zu verlassen;

![root-locations-address](./public/changelog/assets/2.2.0/root-locations-address.webp)

### Erweiterungen

#### Extension-APIs und Ansichten

Erweiterungen erhalten zusätzliche Hostfunktionen und UI-Bausteine.

- **Lokale Binärdateien**: Erweiterungsabhängigkeiten mit automatischer Einrichtung oder manuell gewählten lokalen Binärdateien konfigurieren (`Erweiterungen > Abhängigkeiten`);
- **HTTP-Anfragen**: Erweiterungen können HTTP-Anfragen an Hosts senden, die in ihrem Manifest erlaubt sind;
- **Ansichtssteuerung**: Erweiterungen können Layout- und Sortiereinstellungen des Navigators anwenden (mit der Berechtigung für Ansichten);
- **Zwischenablage-API**: Erweiterungen können die Zwischenablage lesen und schreiben (mit Berechtigung);
- **Listen-Detail-Ansicht**: neues UI-Muster für Erweiterungen mit einer Liste mit Suchfunktion und einem Detailbereich;

![extension-local-binaries](./public/changelog/assets/2.2.0/extension-local-binaries.webp)

![extension-dependency-config](./public/changelog/assets/2.2.0/extension-dependency-config.webp)

![extension-list-detail](./public/changelog/assets/2.2.0/extension-list-detail.webp)

![extension-http-api](./public/changelog/assets/2.2.0/extension-http-api.webp)

### Neue Einstellungen

- **Rahmenauswahl aktivieren**: in einem leeren Bereich ziehen, um mehrere Elemente auszuwählen;
  `Einstellungen > Allgemein > Dateiansicht > Rahmenauswahl aktivieren`
- **Abstände in der Dateiansicht vergrößern**: größere Abstände in Listen und Rastern erleichtern das Aufziehen eines Auswahlrahmens;
  `Einstellungen > Allgemein > Dateiansicht > Abstände in der Dateiansicht vergrößern`
- **Schnellansicht-Fenster im Speicher behalten**: Schnellansicht geladen halten, damit sie sich sofort öffnet (etwa 200 MB);
  `Einstellungen > Allgemein > Leistung > Schnellansicht-Fenster im Speicher behalten`
- **Druckfenster im Speicher behalten**: Druckfenster geladen halten, damit es sich sofort öffnet (etwa 200 MB);
  `Einstellungen > Allgemein > Leistung > Druckfenster im Speicher behalten`
- **Zwischenablage-Symbolleiste für externe Bilder**: Zwischenablage-Symbolleiste für in anderen Apps kopierte Bilder anzeigen;
  `Einstellungen > Erscheinungsbild > Zwischenablage`
- **Zwischenablage-Symbolleiste für externe Pfade**: Zwischenablage-Symbolleiste für in anderen Apps kopierte Dateipfade anzeigen;
  `Einstellungen > Erscheinungsbild > Zwischenablage`
- **Dynamische Größe des Infobereichs**: Größe des Infobereichs automatisch anpassen lassen oder die Funktion durch manuelles Ändern der Größe deaktivieren;
  `Einstellungen > Erscheinungsbild > Infobereich > Dynamische Größe des Infobereichs`
- **Bild in voller Größe in der Vorschau des Infobereichs anzeigen**: Bilder in voller Auflösung im Infobereich anzeigen;
  `Einstellungen > Erscheinungsbild > Infobereich > Bild in voller Größe in der Vorschau des Infobereichs anzeigen`
- **Videovorschau standardmäßig stummschalten**: Videovorschauen im Infobereich beim Durchsuchen stummschalten;
  `Einstellungen > Erscheinungsbild > Infobereich > Videovorschau standardmäßig stummschalten`
- **Videovorschauen automatisch abspielen**: Videos im Infobereich bei Auswahl automatisch abspielen;
  `Einstellungen > Erscheinungsbild > Infobereich > Videovorschauen automatisch abspielen`

### Neue Tastenkürzel

- **Native Eigenschaften** (`Alt+Enter`): unter Windows den nativen Eigenschaften-Dialog für ausgewählte Elemente öffnen;

### Neue Sprachen

- **Hebräisch** (`עברית`): vollständige Übersetzung mit Rechts-nach-links-Layout (`Einstellungen > Allgemein > Sprache`);

### UX-Verbesserungen

#### Archivextraktion

Die ZIP-Extraktion unterstützt jetzt verschlüsselte Archive und Dateinamen mit einer anderen Kodierung als UTF-8.

- **Passwortgeschützte ZIP-Archive**: Archivpasswort eingeben, wenn die Extraktion es erfordert;
- **Dateinamenskodierung**: Kodierung unter `Optionen zur Archivextraktion` auswählen; die automatische Erkennung wird bevorzugt, regional gruppierte Kodierungen stehen als Alternativen zur Verfügung;

![archive-extraction-options](./public/changelog/assets/2.2.0/archive-extraction-options.webp)

![archive-extraction-encoding](./public/changelog/assets/2.2.0/archive-extraction-encoding.webp)

#### Raster-Sortierung

Das Rasterlayout verfügt jetzt über eigene Steuerelemente zum Sortieren im Optionsmenü des Navigators.

- **Sortieren nach**: Name, Elemente, Größe, Geändert, Erstellt, Tags, Art, Links und Linkstatus;
- **Richtung**: aufsteigend oder absteigend, getrennt von der Sortierung der Listenansicht gespeichert;

![grid-sorting](./public/changelog/assets/2.2.0/grid-sorting.webp)

#### Shell-Erweiterungen

Das Kontextmenü kann moderne Aktionen von Shell-Erweiterungen laden, die andere Apps unter `Shell-Erweiterungen` registriert haben.

![shell-extensions](./public/changelog/assets/2.2.0/shell-extensions.webp)

#### Sitzungsspeicher

Scrollpositionen und aktive Tabs werden wiederhergestellt, wenn Sie während derselben Sitzung eine Seite oder einen Bereich verlassen und zurückkehren.

#### Navigator-Leistung

Das Durchsuchen großer Ordner und Medien ist schneller und speicherschonender.

- **Erstmaliges Laden**: Verzeichnisse werden beim ersten Öffnen schneller geladen;
- **Symbole laden**: benutzerdefinierte Symbole und Systemsymbole erscheinen schneller;
- **Scrollen in Listen**: flüssigeres Scrollen in großen Verzeichnissen;
- **Medienvorschauen**: Bild-, GIF- und Videovorschauen reagieren schneller und nutzen weniger Speicher;
- **Indexierung**: stabilere globale Suchindexierung;

#### Startseite und Kontextmenüs

- **Trennen**: Netzwerkverbindungen oder Wechseldatenträger über das Kontextmenü trennen, sofern dies unterstützt wird;
- **Alle Duplikate schließen**: der Tab-Menüpunkt `Alle Duplikate schließen` schließt jetzt alle mehrfach geöffneten Pfade im Arbeitsbereich, nicht nur Duplikate des aktuellen Tabs;
- **Auswahl per Rechtsklick aufheben**: ein Rechtsklick auf den leeren Hintergrund des Navigators hebt die aktuelle Auswahl auf, bevor das Hintergrundmenü geöffnet wird;
- **Startseiten-Aktionen**: Kontextmenüs der Startseite schließen sich nach dem Ausführen einer Aktion, `In neuem Tab öffnen` öffnet den Navigator und die Tab-Leiste scrollt automatisch zu neuen Tabs;
- **Ziehbereich des Fensters**: bei Titelleisten im Linux-Stil erstreckt sich der Ziehbereich über die Schaltflächen der Symbolleiste, damit sich das Fenster leichter verschieben lässt;

![window-drag-region](./public/changelog/assets/2.2.0/window-drag-region.webp)

### UI-Verbesserungen

- **Anzeige des aktiven Bereichs**: klarere Markierung des aktiven Bereichs in der Statusleiste bei aktivierter geteilter Ansicht;
- **Größe des Infobereichs änderbar**: Breite des Infobereichs und Aufteilung zwischen Vorschau und Details durch Ziehen anpassen;
- **Kompakter Infobereich**: dichteres Eigenschaftslayout im Infobereich;
- **Kontextmenü-Aktionen**: `Karte bearbeiten` wird als Aktionsschaltfläche angezeigt; außerdem sind alle Aktionsschaltflächen kleiner;
- **Darstellung des Navigators**: verbessertes adaptives Layout, deutlichere Hervorhebung aktiver Tabs in der geteilten Ansicht und überarbeitete Erweiterungsansicht in der Befehlspalette;
- **RTL-Layout**: sauberere Ausrichtung für Rechts-nach-links-Sprachen;

![resizable-info-panel](./public/changelog/assets/2.2.0/resizable-info-panel.webp)

![compact-info-panel](./public/changelog/assets/2.2.0/compact-info-panel.webp)

### Fehlerbehebungen

- **Suche beim Tippen**: die Schnellsuche wird jetzt auch bei nicht-lateinischen Tastaturlayouts aktiviert;
- **Verzeichnis laden**: Einträge werden nach dem Laden eines Verzeichnisses nicht mehr neu angeordnet;
- **Benutzerdefinierte Symbole**: benutzerdefinierte Symbole laden ohne spürbare Verzögerung;
- **Rasterkarten**: Rasterlayout-Karten ändern ihre Größe beim Laden nicht mehr;
- **Raster-Scrollleiste**: Raster-Scrollleiste versteckt sich nicht mehr hinter fixierten Kopfzeilen;
- **Schnellauswahl**: bei der Schnellauswahl von Dateien wird nicht mehr versehentlich eine Datei geöffnet;
- **Terminal-Kürzel**: `Alt+T` öffnet das Terminal jetzt für den ausgewählten Eintrag und nicht mehr für das aktuelle Verzeichnis;
- **Dateien öffnen**: Dateien werden jetzt mit dem richtigen Arbeitsverzeichnis geöffnet;
- **SMB-Freigaben**: Dateien auf SMB-Freigaben können wieder geöffnet werden;
- **WSL-Pfade**: Verarbeitung von UNC-Pfaden des WSL-Hosts unter Windows korrigiert, einschließlich `//wsl.localhost` als virtuelle Liste der Distributionen;
- **Standard-Dateimanager**: Die Einstellung bleibt für direkte Windows-Installationen verfügbar; in der Microsoft Store-Version wird sie als nicht verfügbar angezeigt;
- **AppImage (Linux)**: `Could not create default EGL display: EGL_BAD_PARAMETER` behoben;
- **Erweiterungsinstallation (Linux)**: Installationsfehler bei Erweiterungen mit mehreren Dateien im Verzeichnis `dist` behoben;
- **Erweiterungsdetails**: Ausrichtung der Übersichtsseite korrigiert;
- **Geräte-Aufwachen**: App bleibt nach dem Aufwachen des Geräts nicht mehr im Ladezustand stecken;
- **Update-Benachrichtigungen**: Update-Benachrichtigungen erscheinen nicht mehr für unveröffentlichte Versionen;
- **RTL**: Probleme mit dem Rechts-nach-links-Layout behoben;
- **Übersetzungen**: fehlende und fehlerhafte Übersetzungstexte korrigiert;

---

## [2.1.0] - May 2026

**Zusammenfassung:** Leistungsverbesserungen im Navigator, generierte Miniaturansichten, Erweiterungsthemen, Drucken, Dateivorschauen, neue Tastenkürzel, Verbesserungen am Adresseditor, Neugestaltung des Statuscenters sowie Verfeinerungen von Tabs und Navigation.

- [Neue Funktionen](#neue-funktionen)
  - [Drucken](#drucken)
  - [Dateien auf Tabs ziehen](#dateien-auf-tabs-ziehen)
  - [Dateivorschau im Infobereich](#dateivorschau-im-infobereich)
  - [Navigator-Listenspalten](#navigator-listenspalten)
- [Erweiterungen](#erweiterungen)
  - [App-Themes aus Erweiterungen](#app-themes-aus-erweiterungen)
  - [Symbol-Themes aus Erweiterungen](#symbol-themes-aus-erweiterungen)
- [Neue Einstellungen](#neue-einstellungen)
- [Neue Tastenkürzel](#neue-tastenkürzel)
- [UX-Verbesserungen](#ux-verbesserungen)
  - [Leistung bei großen Verzeichnissen](#leistung-bei-großen-verzeichnissen)
  - [Schnellsuche](#schnellsuche)
  - [Adresseditor](#adresseditor)
  - [Statuscenter](#statuscenter)
  - [Navigation und Tabs](#navigation-und-tabs)
  - [Tastenkürzel-Verwaltung](#tastenkürzel-verwaltung)
- [UI-Verbesserungen](#ui-verbesserungen)
- [Fehlerbehebungen](#fehlerbehebungen)

### Neue Funktionen

#### Drucken

Ausgewählte Dateien lassen sich direkt aus dem Navigator über das Kontextmenü, das Aktionsmenü oder `Ctrl+O` drucken.

- **Unterstützte Formate**: Bilder, PDF-Dateien und Textdateien;
- **Schnelles Beenden**: Druckansicht mit `Escape` schließen;

![printing](./public/changelog/assets/2.1.0/printing.webp)

#### Dateien auf Tabs ziehen

Dateien oder Verzeichnisse lassen sich auf Tabs ziehen, um sie in das Verzeichnis eines anderen Tabs zu verschieben oder zu kopieren.

- **Tabs als Ablageziel**: Tabs werden beim Ziehen von Dateien im Navigator zu Zielen für Drag-and-drop;
- **Aktivierung beim Überfahren**: verweilt der Mauszeiger während des Ziehens über einem Tab, kann vor dem Ablegen zu diesem Tab gewechselt werden;
- **Geteilte Tabs**: Tabgruppen für Verzeichnisse behalten ihr normales Ablegeverhalten und die Tab-Struktur der geteilten Ansicht bei;

![file-drop-to-tabs](./public/changelog/assets/2.1.0/file-drop-to-tabs.webp)

#### Dateivorschau im Infobereich

Der Infobereich kann jetzt Vorschauen für alle von der Schnellansicht unterstützten Dateitypen anzeigen, nicht nur für Bilder und Videos.

- **Medienvorschauen**: Bilder nutzen generierte Miniaturansichten, Videos und Audiodateien bieten native Bedienelemente und PDF-Dateien werden direkt im Infobereich dargestellt;
- **Textvorschauen**: Textdateien zeigen eine kompakte dekodierte Vorschau mit einer sinnvollen Größenbegrenzung;
- **Ersatzdarstellung**: nicht unterstützte Dateien und Ordner werden weiterhin durch einfache Symbole dargestellt;

![info-panel-file-preview](./public/changelog/assets/2.1.0/info-panel-file-preview.webp)

#### Navigator-Listenspalten

Die Listenansicht bietet mehr optionale Spalten und eine bessere direkte Verwaltung von Metadaten.

- **Spalte `Erstellt`**: Erstellungsdatum anzeigen und danach sortieren;
- **Spalte `Tags`**: Tags direkt in der Listenansicht anzeigen und über die Spalte hinzufügen, entfernen oder bearbeiten;

![navigator-list-columns](./public/changelog/assets/2.1.0/navigator-list-columns.webp)

### Erweiterungen

#### App-Themes aus Erweiterungen

Erweiterungen können jetzt vollständige Farbschemas für die App bereitstellen. Installierte Theme-Erweiterungen erscheinen in der Theme-Auswahl.

#### Symbol-Themes aus Erweiterungen

Erweiterungen können jetzt Symbol-Themes für Ordner und Dateien im Navigator bereitstellen.

- **Getrennte Auswahl**: Ordner- und Datei-Symbolthemes separat unter `Einstellungen > Erscheinungsbild > Symbol-Theme` auswählen;
- **Integrierte und Erweiterungs-Themes**: das mitgelieferte Standard- oder System-Symboltheme sowie jedes aktivierte Erweiterungs-Theme verwenden;
- **Theme-Zuordnung**: bereitgestellte Themes können Symbole anhand von Dateierweiterung, Dateiname, Ordnername und geöffnetem Ordnerzustand definieren;

### Neue Einstellungen

- **Fetter Text des aktiven Tabs**: Titel des aktiven Tabs fett darstellen (`Einstellungen > Tabs > Tab-Erscheinungsbild > Fetter Text des aktiven Tabs`);

![bold-active-tab-text-setting](./public/changelog/assets/2.1.0/bold-active-tab-text-setting.webp)

### Neue Tastenkürzel

- **Geteilte Ansicht umschalten** (`Ctrl+S`): geteilte Ansicht im Navigator ein- oder ausblenden;
- **Geschlossenen Tab wiederherstellen** (`Ctrl+Shift+T`): die zuletzt geschlossene Tabgruppe wiederherstellen;
- **Datei / Verzeichnis erstellen** (`Ctrl+Shift+M` / `Ctrl+Shift+N`): eine neue Datei oder ein neues Verzeichnis im aktuellen Verzeichnis erstellen;
- **Ausgewählte Datei drucken** (`Ctrl+O`): die ausgewählte Datei drucken;
- **Kopierten Pfad öffnen** (`Ctrl+Shift+V`): einen gültigen Pfad aus der Zwischenablage öffnen;
- **Seiten wechseln** (`Alt+1` - `Alt+5`): zwischen Startseite, Navigator, Dashboard, Einstellungen und Erweiterungen wechseln;
- **Im Verzeichnisverlauf navigieren** (`Alt+Left` / `Alt+Right`): im Navigator-Verlauf zurück oder vorwärts gehen;
- **Zum übergeordneten Verzeichnis** (`Alt+Up`): zum übergeordneten Verzeichnis gehen;
- **Maustasten für den Verlauf** (`Mouse Button 4` / `Mouse Button 5`): mit den Seitentasten der Maus zurück und vorwärts navigieren;

![create-file-directory-shortcuts](./public/changelog/assets/2.1.0/create-file-directory-shortcuts.webp)

![navigator-shortcuts](./public/changelog/assets/2.1.0/navigator-shortcuts.webp)

### UX-Verbesserungen

#### Leistung bei großen Verzeichnissen

Navigation, Schnellsuche und medienreiche Ordner reagieren schneller und nutzen weniger Speicher.

- **Generierte Miniaturansichten**: Miniaturansichten für Bilder und Videos werden in kleineren Abmessungen erzeugt, sodass nicht mehr die vollständigen Mediendateien für jede Dateikarte geladen werden;
- **Progressive Bilder**: Bildkarten im Raster können eine unscharfe, niedrig aufgelöste Miniaturansicht zeigen, bevor die endgültige Miniaturansicht bereit ist;
- **Erzeugung abbrechen**: die Erzeugung von Miniaturansichten kann abgebrochen werden, wenn sich der Ordner oder die sichtbaren Einträge ändern;
- **Darstellungsleistung**: Einträge in großen Verzeichnissen werden effizienter dargestellt und die Schnellansicht nutzt generierte Miniaturansichten in einer virtuellen Liste;

![low-res-image-thumbnail-preview](./public/changelog/assets/2.1.0/low-res-image-thumbnail-preview.webp)

#### Schnellsuche

Die Schnellsuche bietet jetzt zwei Modi: passiv und aktiv:

- **Passiver Modus**: wird beim Tippen automatisch aktiviert, filtert Einträge, ohne den Eingabefokus in das Suchfeld zu setzen, und behindert die Navigation nicht;
- **Aktiver Modus**: wird mit `Ctrl+F` aktiviert, setzt den Eingabefokus in das Suchfeld und verhindert die Navigation, ermöglicht dafür aber eine genauere Steuerung der Suchanfrage;

Weitere Änderungen:

- **Tippen zum Filtern**: alphanumerische Tasten starten jetzt immer die Schnellsuche (passiver Modus) im aktiven Bereich;
- **Tastaturnavigation**: der erste passende Eintrag wird automatisch ausgewählt;
- **Suchfenster**: das Schnellsuche-Fenster ist kompakter und verdeckt weniger Verzeichniseinträge;

![quick-search](./public/changelog/assets/2.1.0/quick-search.webp)

#### Adresseditor

Mit dem Adresseditor lassen sich jetzt nicht nur Verzeichnisse, sondern generell Pfade öffnen.

- **Dateien und Verzeichnisse**: Dateien sowie Verzeichnisse aus dem Adresseditor öffnen;
- **Häufige Pfade**: in einen Modus zum schnellen Öffnen häufig genutzter Pfade wechseln;
- **Vorschläge**: Verzeichniseinträge, exakte Treffer, zuletzt verwendete Pfade, mit Tags versehene Elemente, Benutzerordner und Systemlaufwerke durchsuchen;
- **Tastaturaktionen**: im Editor zurück, vorwärts und nach oben navigieren sowie einen Eintrag im übergeordneten Verzeichnis anzeigen;

![address-editor](./public/changelog/assets/2.1.0/address-editor.webp)

#### Statuscenter

Das Statuscenter ist jetzt eine kompakte Komponente in der Symbolleiste mit übersichtlicheren Vorgangsgruppen.

- **Anzahl aktiver Vorgänge**: die Schaltfläche in der Symbolleiste erweitert sich zu einer pillenförmigen Anzeige mit der Anzahl aktiver Vorgänge;
- **Vorgangsgruppen**: aktive und abgeschlossene Vorgänge sind getrennt; abgeschlossene Vorgänge befinden sich in einem einklappbaren Bereich;
- **Alle abbrechen**: aktive Vorgänge gleichzeitig über die Kopfzeile des Bereichs abbrechen;
- **Vorgangskarten**: Vorgangskarten zeigen deutlichere Typ- und Statusbezeichnungen wie `Kopieren | Erfolg` oder `Archiv | Fehler`;
- **Wiederherstellung der Zwischenablage**: beim Einfügen wird die Zwischenablage geleert, sobald ein Vorgang in die Warteschlange gestellt wird, und bei einem Fehlschlag wiederhergestellt;

![status-center](./public/changelog/assets/2.1.0/status-center.webp)

#### Navigation und Tabs

Die Navigation und das Verhalten der Tabs sind jetzt vorhersehbarer.

- **Laufwerke in der Seitenleiste**: ein Klick auf ein Laufwerk in der Navigationsseitenleiste öffnet es im aktuellen Tab;
- **Aktuelles Verzeichnis**: der aktuelle Abschnitt der Adresse wird deutlicher hervorgehoben; sein Kontextmenü öffnet sich per Rechtsklick auf den letzten Abschnitt;
- **Geschlossene Tabs**: wiederhergestellte Tabs kehren an ihre vorherige Position zurück, behalten umbenannte Pfade und leiten gelöschte Pfade zur Startseite um;
- **Adaptives Layout**: Navigationsschaltflächen der Symbolleiste werden früher eingeklappt, Adressleisten der geteilten Ansicht wechseln in sehr schmalen Bereichen in eine zweite Zeile und kompakte Tabs behalten eine einheitliche Höhe;

![nav-sidebar-drive-current-tab](./public/changelog/assets/2.1.0/nav-sidebar-drive-current-tab.webp)

![current-directory-address-bar](./public/changelog/assets/2.1.0/current-directory-address-bar.webp)

#### Tastenkürzel-Verwaltung

Bei der Bearbeitung von Tastenkürzeln werden Konflikte und Anpassungen jetzt übersichtlicher behandelt.

- **Mehrere Tastenbelegungen**: einer Aktion mehrere Tastenkürzel zuweisen;
- **Belegungen aufheben**: die Zuweisung von Tastenkürzeln aufheben;
- **Konflikt ersetzen**: ein kollidierendes Tastenkürzel direkt über die Konfliktmeldung ersetzen;
- **Menü der Tastenkürzelliste**: Tastenkürzel über ein Kontextmenü in der Tastenkürzelliste verwalten;

![shortcut-editor](./public/changelog/assets/2.1.0/shortcut-editor.webp)

#### Drag-and-drop

Beim Ziehen kann jetzt mit `Alt+Tab` zu einer anderen App gewechselt werden. Dateien lassen sich dadurch aus Sigma File Manager herausziehen, ohne dass der Mauszeiger das Fenster verlassen muss;

### UI-Verbesserungen

- **Auswahlring**: Deckkraft und Versatz des Auswahlrings sowie die Darstellung der Bereichskopfzeile und das Verhalten des Tastaturfokus verbessert;
- **Tab-Leiste**: Darstellung der Tab-Leiste und Lesbarkeit des aktiven Tabs verbessert;
- **Theme-Auswahl**: verbessertes Design der Theme-Auswahl;
- **Schnellzugriff**: Darstellung des Schnellzugriffspanels verfeinert;
- **Startbildschirm**: beim App-Start wird jetzt ein Startbildschirm angezeigt;
- **Sichtbarkeit von Einblendmenüs**: Sichtbarkeit durchscheinender Elemente in Einblendmenüs verbessert;
- **Tooltips**: Tooltips zu weiteren Symbolleistenschaltflächen hinzugefügt;
- **Übersetzungen**: japanische und vietnamesische Texte verbessert und Lokalisierungsstruktur bereinigt;

![selection-ring](./public/changelog/assets/2.1.0/selection-ring.webp)

![tab-bar-styles](./public/changelog/assets/2.1.0/tab-bar-styles.webp)

![narrow-window-layout](./public/changelog/assets/2.1.0/narrow-window-layout.webp)

### Fehlerbehebungen

- **Zugeordnete Laufwerke**: Drag-and-drop aus zugeordneten Netzwerklaufwerken funktioniert wieder;
- **Scrollen mit der Tastatur**: die erste Zeile wird nicht mehr von der fixierten Kopfzeile verdeckt;
- **Einfrieren beim Start**: seltenes, mehrere Minuten langes Einfrieren unter Windows behoben, das durch langsame synchrone Systemaufrufe beim Start und bei Update-Prüfungen verursacht wurde;
- **Archivextraktion**: Unix-Dateimodi beim Extrahieren von Archiven beibehalten;
- **HTTP für Erweiterungen**: Verarbeitung dauerhaft fehlschlagender Nicht-2xx-Antworten wiederhergestellt und Wartezeiten vor erneuten Versuchen abbrechbar gemacht;
- **Befehlspalette**: Schaltfläche der Befehlspalette in der Symbolleiste bei geändertem Tastenkürzel korrigiert;
- **Raster-Bereichsauswahl**: die Bereichsauswahl in der Rasteransicht wählt keine Einträge über den ausgewählten Bereich hinaus mehr aus;
- **Kontextmenüs**: Kontextmenüs für ausgewähltes Element und aktuelles Verzeichnis bleiben nach Aktionsklicks nicht mehr offen;
- **Tastenkürzel-Registrierung**: Fehler bei der Registrierung von Tastenkürzeln nach dem Neuladen eines Fensters behoben;
- **Theme-Anwendung**: ausgewählte Themes werden in allen Fenstern angewendet;
- **Verschieben unter macOS**: Verarbeitung von Verschiebungen zwischen Volumes unter macOS korrigiert und Bundle-Ziele aktiviert;
- **Standard-Dateimanager**: vorherige Windows-Registry-Werte des Standard-Dateimanagers werden jetzt sicherer wiederhergestellt, wenn die Aktivierung fehlschlägt;

![keyboard-scroll-floating-header](./public/changelog/assets/2.1.0/keyboard-scroll-floating-header.webp)

---
## [2.0.0-beta.3] - April 2026

**Zusammenfassung:** Erweiterungssystem mit Marketplace, Dateifreigabe im lokalen Netzwerk, Schnellzugriffsmenü, Zip-Archive, WSL-Laufwerke, Tag-Bearbeitung, verbesserter Schnellansicht und Suche, Verbesserungen der visuellen Effekte sowie zahlreiche UX- und Stabilitätsverbesserungen.

- [Neue Funktionen](#neue-funktionen)
  - [Erweiterungssystem](#erweiterungssystem)
  - [Standard-Dateimanager](#standard-dateimanager)
  - [Freigabe im lokalen Netzwerk](#freigabe-im-lokalen-netzwerk)
  - [Schnellzugriffsmenü](#schnellzugriffsmenü)
  - [Zip-Archive](#zip-archive)
  - [WSL-Laufwerkserkennung](#wsl-laufwerkserkennung)
  - [Tag-Bearbeitung](#tag-bearbeitung)
  - [In-App-Updates](#in-app-updates)
  - [Pfad kopieren](#pfad-kopieren)
  - [Doppelte Tabs schließen](#doppelte-tabs-schließen)
  - [Kontextmenüs für Startseite und Dashboard](#kontextmenüs-für-startseite-und-dashboard)
  - [Mischmodus für visuelle Effekte](#mischmodus-für-visuelle-effekte)
- [Neue Einstellungen](#neue-einstellungen)
- [Neue Tastenkürzel](#neue-tastenkürzel)
- [Neue Sprachen](#neue-sprachen)
- [UX-Verbesserungen](#ux-verbesserungen)
  - [Verbesserungen der Schnellansicht](#verbesserungen-der-schnellansicht)
  - [Verbesserungen der Schnellsuche](#verbesserungen-der-schnellsuche)
  - [Dateioperationen](#dateioperationen)
  - [Visuelle Effekte](#visuelle-effekte)
- [UI-Verbesserungen](#ui-verbesserungen)
- [Fehlerbehebungen](#fehlerbehebungen)

### Neue Funktionen

#### Erweiterungssystem

Vollständiges Erweiterungssystem mit offenem Marketplace.

- **Marketplace**: Erweiterungen aus dem Marketplace durchsuchen, installieren und verwalten;
- **Lokale Installation**: Sie können Erweiterungen aus einem lokalen Ordner installieren;
- **Befehlspalette**: neue Möglichkeit, App- und Erweiterungsbefehle zu aktivieren;
- **Funktionen**: Erweiterungen können lokale und globale Tastenkürzel, Kontextmenüelemente, Einstellungen, ganze Seiten und Befehle registrieren;
- **Versionierung**: Sie können verschiedene Versionen von Erweiterungen installieren und automatische Updates aktivieren;
- **Lokalisierung**: Erweiterungen können Übersetzungen für verschiedene Sprachen bereitstellen;
- **Binärverwaltung**: Erweiterungen können Binärdateien verwenden (ffmpeg, deno, node, yt-dlp, 7z und jede andere existierende Binärdatei);
- **Isolierte Ausführung**: Erweiterungen laufen in isolierten ESM-Sandboxen mit granularen Berechtigungen;

#### Standard-Dateimanager

Sie können SFM jetzt unter Windows als Standard-Dateimanager festlegen (`Einstellungen > Experimentell`). Wenn diese Einstellung aktiviert ist, werden die meisten Systemdateiaktionen an SFM weitergeleitet:

- Datei-Explorer App-Symbol;
- Tastenkürzel `Ctrl+E`;
- Datei im Ordner anzeigen;
- Downloads anzeigen (wenn Sie eine Datei im Browser herunterladen);
- Terminal-Befehle: "start {Pfad}", "code {Pfad}", etc.
- Und mehr;

Native Systemansichten wie „Papierkorb", „Systemsteuerung" und andere tief integrierte Programme werden an den nativen Datei-Explorer delegiert.

#### Freigabe im lokalen Netzwerk

Teilen und streamen Sie Dateien und Verzeichnisse über Ihr lokales Netzwerk direkt aus der App.

Greifen Sie auf die LAN-Freigabe über die Schaltfläche in der Symbolleiste des Navigators oder über das Kontextmenü einer beliebigen Datei oder eines Verzeichnisses zu. Wenn eine Freigabe aktiv ist, werden ein QR-Code und teilbare URLs angezeigt. Zwei Modi sind verfügbar:

- **Streaming**: Dateien und Verzeichnisse auf jedes Gerät in Ihrem Netzwerk über einen Webbrowser streamen;
- **FTP**: Dateien über FTP für den direkten Zugriff aus anderen Apps freigeben. Sie können sowohl Dateien vom und zum Computer von einem anderen Gerät herunterladen als auch hochladen;

#### Schnellzugriffsmenü

Die Schaltfläche „Dashboard" in der Seitenleiste fungiert jetzt als Schnellzugriffsmenü. Wenn Sie darüber fahren, öffnet sich ein Panel mit Ihren Favoriten und markierten Elementen.

Alle Elemente im Panel sind echte Verzeichniseinträge – Sie können Elemente per Drag & Drop verschieben, Kontextmenüs per Rechtsklick öffnen und alle Standard-Dateioperationen durchführen.

Kann deaktiviert werden unter `Einstellungen > Erscheinungsbild > Schnellzugriffspanel beim Überfahren öffnen`.

#### Zip-Archive

Komprimieren und extrahieren Sie Zip-Archive direkt aus dem Aktionsmenü des Dateibrowsers:

- **Extrahieren**: eine `.zip`-Datei in das aktuelle Verzeichnis oder in einen benannten Ordner extrahieren;
- **Komprimieren**: ausgewählte Dateien und Verzeichnisse in ein `.zip`-Archiv komprimieren;

#### WSL-Laufwerkserkennung

Unter Windows erkennt die App jetzt automatisch installierte WSL-Distributionen und zeigt deren Laufwerke im Navigator an, sodass Sie WSL-Dateisysteme nativ durchsuchen können.

#### Tag-Bearbeitung

Sie können jetzt Tag-Namen und -Farben bearbeiten. Öffnen Sie den Tag-Selektor bei einer beliebigen Datei oder einem Verzeichnis, um Tags umzubenennen, ihre Farbe zu ändern oder sie zu löschen.

#### In-App-Updates

Sie können jetzt Updates direkt aus der Update-Benachrichtigung herunterladen und installieren, ohne die App zu verlassen.

#### Pfad kopieren

Option „Pfad kopieren" zum Kontextmenü von Dateien und Verzeichnissen hinzugefügt.

#### Doppelte Tabs schließen

Die Möglichkeit hinzugefügt, doppelte Tabs aus der Tab-Leiste zu schließen, wobei alle Tabs entfernt werden, die auf dasselbe Verzeichnis verweisen.

#### Kontextmenüs für Startseite und Dashboard

Elemente auf der Startseite und dem Dashboard haben jetzt vollständige Kontextmenüs, die der Funktionalität im Navigator entsprechen.

### Neue Einstellungen

- **Startseiten-Medienbanner anzeigen**: Medienbanner der Startseite ein- oder ausblenden (`Einstellungen > Erscheinungsbild > Medienbanner der Startseite`);
- **Tooltip-Verzögerung**: Verzögerung vor dem Erscheinen von Tooltips konfigurieren (`Einstellungen > Erscheinungsbild > Tooltips`);
- **Relative Zeit**: kürzliche Zeitstempel im relativen Format anzeigen, z.B. „vor 5 Min." (`Einstellungen > Allgemein > Datum / Uhrzeit`);
- **Datums- und Zeitformat**: Monatsformat, regionales Format, 12-Stunden-Uhr, Sekunden und Millisekunden konfigurieren (`Einstellungen > Allgemein > Datum / Uhrzeit`);
- **Dialog-Hintergrundunschärfe**: Unschärfeintensität für Dialog-Hintergründe festlegen (`Einstellungen > Erscheinungsbild > Stileinstellungen`);
- **Helligkeits- und Kontrastfilter**: Helligkeits- und Kontraststilfilter für die App-Oberfläche anpassen (`Einstellungen > Erscheinungsbild > Stileinstellungen`);
- **Medienhelligkeit der Überlagerung**: Helligkeit der visuellen Effekte-Überlagerungsmedien anpassen (`Einstellungen > Erscheinungsbild > Visuelle Effekte`);
- **Mischmodus für visuelle Effekte**: Mischmodus für visuelle Effekte anpassen, mit dem Sie wählen können, wie Hintergrundmedien mit der App-Oberfläche verschmelzen (`Einstellungen > Erscheinungsbild > Visuelle Effekte`);
- **Hintergrundvideo pausieren**: Startseiten-Banner und Hintergrundvideo pausieren, wenn die App inaktiv oder minimiert ist (`Einstellungen > Erscheinungsbild > Visuelle Effekte`);
- **Standard-Dateimanager**: Sigma File Manager als Standard-Dateiexplorer unter Windows festlegen (`Einstellungen > Experimentell`);
- **Beim Systemstart starten**: die App automatisch beim Anmelden am System starten (`Einstellungen > Allgemein > Startverhalten`);

### Neue Tastenkürzel

- **Aktuellen Verzeichnispfad kopieren** (`Ctrl+Shift+C`): den Pfad des aktuellen Verzeichnisses in die Zwischenablage kopieren;
- **Aktuelles Verzeichnis neu laden** (`F5`): die Dateiliste des Navigators aktualisieren;
- **Vergrößern / Verkleinern** (`Ctrl+=` / `Ctrl+-`): UI-Zoom vergrößern oder verkleinern;
- **Vollbild** (`F11`): Vollbildmodus umschalten;

### Neue Sprachen

- **Hindi**;
- **Urdu**;

### UX-Verbesserungen

#### Verbesserungen der Schnellansicht

- **Mediennavigation**: zwischen Dateien im aktuellen Verzeichnis navigieren, ohne die Schnellansicht zu schließen;
- **Textdateivorschau**: verbesserte Textdateivorschau mit korrekter Kodierungserkennung, Inline-Bearbeitung und gerendertem Markdown;

#### Verbesserungen der Schnellsuche

- **Alle Eigenschaften**: nach jeder Dateieigenschaft suchen – Name, Größe, Elementanzahl, Geändert, Erstellt, Zugegriffen, Pfad oder MIME-Typ (z.B. `modified: today`, `mime: image`);
- **Größenbereiche**: nach Größe filtern mit Vergleichen und Bereichen (z.B. `size: >=2mb`, `size: 1mb..10mb`);

#### Dateioperationen

- **Sicherheit bei Konfliktlösung**: verbesserte Dateisicherheit im Konfliktlösungsmodal zur Vermeidung versehentlichen Datenverlusts;
- **Einmaliges Einfügen**: kopierte Elemente können nur einmal eingefügt werden, um versehentliches doppeltes Einfügen zu verhindern;
- **Text kopieren**: Kopieren von UI-Text mit `Ctrl+C` erlauben, wenn keine Dateien ausgewählt sind;

#### Visuelle Effekte

- **Hintergrund-Manager**: Hintergrund-Manager zur Einstellungsseite für zentrale Hintergrundanpassung hinzugefügt;
- **Zurücksetzen der Hintergrundeffekte**: Zurücksetzungsschaltfläche in den Hintergrundeffekt-Einstellungen hinzugefügt;

#### Sonstiges

- **App-Größenreduzierung**: App-Bundle-Größe durch Ausschluss hochauflösender integrierter Hintergründe und Verwendung komprimierter Vorschauen im Medienbanner-Editor reduziert;
- **Globale Suche**: Schaltfläche „Einstellungen anzeigen" im Leerzustand anzeigen und Standard-Suchtiefe erhöht;
- **Windows-Verknüpfungen**: `.lnk`-Dateien öffnen jetzt ihr Ziel im Navigator, anstatt extern gestartet zu werden;
- **Dashboard**: verbessertes Layout des Tag-Bereichs;
- **Adressleisten-Kontextmenü**: Kontextmenü zu Adressleisten-Elementen hinzugefügt;
- **Navigator-Kontextmenü**: Kontextmenü beim Klicken auf leere Fläche im Navigator anzeigen;
- **In neuem Tab öffnen**: Verzeichnisse mit mittlerem Mausklick in einem neuen Tab öffnen;
- **Tab-Scrollen**: neu hinzugefügte Tabs automatisch in den sichtbaren Bereich scrollen;
- **Menüfokus**: Menüs geben den Fokus nicht mehr an ihre Auslöserschaltfläche zurück, wenn sie durch Klick außerhalb geschlossen werden;
- **Suche schließen**: globale Suche mit `Escape` schließen;
- **Schnellerer Start**: App-Startgeschwindigkeit durch Vorladen der Einstellungen in Rust leicht verbessert;
- **Benutzerverzeichnisse**: Möglichkeit zum Hinzufügen und Entfernen von Benutzerverzeichnissen auf der Startseite hinzugefügt;
- **Listenlimits**: Limits für häufig verwendete Einträge und Verlaufseinträge zur Leistungsverbesserung verringert;

### UI-Verbesserungen

- **Symbolleisten-Icons**: einheitliche Symbolleisten-Icon-Farben in der gesamten App;
- **Kartenanimationen**: gestaffelte Einblend- und Überblendeffekte für Karten hinzugefügt;
- **Helles Design**: verbesserte Farben und Kontrast des hellen Designs;
- **Startstabilität**: verbesserte visuelle Stabilität beim App-Start zur Reduzierung von Flackern;
- **Benachrichtigungen**: verbessertes Benachrichtigungsdesign für bessere Konsistenz;
- **Tab-Auto-Scroll**: automatisches Scrollen des ausgewählten Tabs in den sichtbaren Bereich beim Öffnen der Navigator-Seite;
- **Stammverzeichnis-Labels**: normalisierte Stammverzeichnis-Labels in Tabs und Informationspanel;
- **Übersetzungen**: verbesserte Übersetzungen in der gesamten App;

### Fehlerbehebungen

- Einfrieren der Oberfläche beim Kopieren oder Verschieben vieler Elemente behoben; Dateioperationsfortschritt zum Statuscenter hinzugefügt;
- Einfrieren der Oberfläche beim Löschen vieler Elemente behoben; Löschfortschritt zum Statuscenter hinzugefügt;
- Kontextmenü im Rasterlayout, das sich nicht für das aktuelle Verzeichnis öffnete, wenn ein anderes Element bereits ein Menü geöffnet hatte, behoben;
- Informationspanel, das nicht alle Informationen für das aktuelle Verzeichnis anzeigte, behoben;
- App-Tastenkürzel, die im Schnellansichtsfenster statt nur im Hauptfenster registriert wurden, behoben;
- Dateien, die aus Webbrowsern gezogen wurden und nicht verarbeitet wurden, behoben;
- Dateinamen aus externen URL-Drops, die keine gültigen Segmente beibehielten, behoben;
- Verschiebbares Startseiten-Banner behoben;
- Systemicon-Cache, der nicht nach Dateipfad indiziert war und falsche Icons verursachte, behoben;
- Unzugängliche Windows-Stammeinträge, die im Navigator angezeigt wurden, behoben;
- Benutzerdefinierte Tastenkürzel, die bei manchen Tastaturlayouts nicht erkannt wurden, behoben;
- SSHFS-Verbindungen unter Linux behoben;
- Adressleiste, die beim Klick auf Brotkrümel doppelte Verlaufseinträge erstellte, behoben;
- Globale Suchergebnisse, die nicht auf Tastaturnavigation reagierten, behoben;
- Globale Suchergebnisse, die sich beim Klicken nicht öffneten, behoben;
- Globaler Suchstatus, der nach inkrementeller Indexierung nicht synchronisiert wurde, behoben;
- Ausgehender Datei-Drag-and-Drop, der in einigen Anwendungen nicht funktionierte, behoben;
- Inkonsistentes Tastenkürzel-Badge-Design in der gesamten App behoben;
- Navigator-Spaltensichtbarkeit in schmalen Bereichen behoben;

---

## [2.0.0-beta.2] - February 2026

**Zusammenfassung:** Globale Tastenkürzel, neue Einstellungen, neue Funktionen, verbesserte Dateifilterung, verbesserte Adressleiste, Verbesserungen des Startseiten-Banners und Fehlerbehebungen.

### Globale Tastenkürzel

Sie können jetzt Tastenkürzel verwenden, um mit der App zu interagieren, auch wenn sie nicht im Fokus ist.

Hinzugefügte Tastenkürzel:

- `Win+Shift+E` zum Anzeigen und Fokussieren des App-Fensters;

### Neue Einstellungen

Einstellung hinzugefügt, um zu wählen, was passiert, wenn der letzte Tab geschlossen wird.

![Einstellung letzten Tab schließen](./public/changelog/assets/beta-2/setting-close-last-tab.png)

### Neue Funktionen

Neue Funktionen als frühe Vorschau hinzugefügt:

- Netzwerkorte: ermöglicht das Verbinden eines Netzwerkorts (SSHFS (SSH) / NFS / SMB / CIFS);
- [Linux] Laufwerke einbinden: ermöglicht das Aushängen von Orten;

### Dateifilter

Der Dateifilter wurde verbessert:
- Beim Verzeichniswechsel wird er jetzt automatisch geleert und geschlossen;
- Die Funktion „Filtern beim Tippen" aktiviert sich im ausgewählten Bereich, nicht im ersten;

### Adressleiste

- Verbessertes Design und Autovervollständigungslogik;
- Die Pfadtrenner sind jetzt Dropdown-Menüs, die eine schnelle Navigation zu jedem übergeordneten Verzeichnis ermöglichen;

![Trenner-Menüs](./public/changelog/assets/beta-2/divider-menus.png)

### Startseiten-Banner / Hintergrundeffekte

- Verbessertes Design des Medienbanner-Editors:
  - Das Optionsmenü des Medienbanners öffnet sich jetzt nach unten, um die Ansicht nicht zu verdecken;
  - Sie können jetzt außerhalb klicken, um den Hintergrundpositionseditor zu schließen;
  - URL-Eingabe über benutzerdefinierte Hintergründe verschoben;
- Benutzerdefinierte Bilder/Videos können in visuellen Hintergrundeffekten verwendet werden;
- Einige Standard-Medienbanner-Bilder entfernt;
- Neues Bannerbild „Exile by Aleksey Hoffman" hinzugefügt;

### UX-Verbesserungen

- App stellt die vorherige Fensterposition beim Start wieder her;
- Der aktuelle Tab kann jetzt mit dem Tastenkürzel `Ctrl+W` oder mittlerem Mausklick geschlossen werden;
- Datei-Icon-Größe in der Rasteransicht erhöht;

### Fehlerbehebungen

- Verschieben von Dateien zwischen Tabs, das sie manchmal an den falschen Ort verschob, behoben;
- Navigator, der manchmal falsche System-Icons für Verzeichnisse anzeigte, behoben;
- Erstellung mehrerer App- und Tray-Instanzen behoben;
- Shell-Erweiterungsmenü, das Daten periodisch neu abrief und die Liste ständig nach oben scrollte, behoben;

## [2.0.0-beta.1] - February 2026

**Zusammenfassung:** Wichtige Verbesserungen der Benutzerfreundlichkeit und des Designs, einschließlich Tastaturnavigation, neuer Tastenkürzel, Öffnen im Terminal, automatischer Verzeichnisaktualisierung, Drag & Drop sowie verbesserter Suche und Listenansichten.

### Tastaturnavigation

Navigieren Sie durch Dateien mit der Tastatur mit voller Unterstützung für Raster- und Listenlayouts sowie geteilte Ansicht.

- Pfeiltasten für räumliche Navigation in der Rasteransicht und sequentielle Navigation in der Listenansicht;
- Enter zum Öffnen des ausgewählten Verzeichnisses oder der Datei, Backspace zum Zurücknavigieren;
- Ctrl+Left / Ctrl+Right zum Wechseln des Fokus zwischen den Bereichen der geteilten Ansicht;
- Ctrl+T zum Öffnen des aktuellen Verzeichnisses in einem neuen Tab;
- Alle Navigations-Tastenkürzel sind konfigurierbar unter Einstellungen > Tastenkürzel;

### Automatische Verzeichnisaktualisierung

Die Navigatoransicht wird automatisch aktualisiert, wenn Dateien im aktuellen Verzeichnis erstellt, gelöscht, umbenannt oder geändert werden.

- Dateigrößen werden automatisch aktualisiert, wenn sie von externen Anwendungen geändert werden;
- Effiziente Dateisystemüberwachung mit Debouncing zur Vermeidung übermäßiger Aktualisierungen;
- Intelligente differenzbasierte Aktualisierungen ändern nur betroffene Elemente und erhalten Scrollposition und Auswahl;

### Drag & Drop

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/beta-1/drag-and-drop.mp4"></video>

Sie können jetzt Dateien und Ordner per Drag & Drop kopieren/verschieben. Ziehen Sie zwischen Bereichen, aus oder in Suchergebnislisten, aus oder in externe Anwendungen.

### Kopierkonflikte

Modales Fenster zur einfachen Kopier-/Verschiebekonfliktlösung hinzugefügt.

### Automatische Updates

Automatische Update-Prüfung hinzugefügt (kann in den Einstellungen gesteuert werden).

### Startseiten-Medienbanner-Editor

Editor zur Anpassung des Startseiten-Banners hinzugefügt. Sie können jetzt benutzerdefinierte Bilder und Videos hochladen (sowohl lokale als auch Remote-URL-Dateien werden unterstützt).

### Verbesserungen der Listenansicht

- Verbessertes Design und kleine Ärgernisse behoben;
- Spalten-Sichtbarkeitsanpassung hinzugefügt: wählen Sie, welche Spalten angezeigt werden;
- Spaltensortierung hinzugefügt: klicken Sie auf Spaltenüberschriften, um Einträge zu sortieren;
- Standardlayout des Navigators auf Listenansicht geändert;

### Verbesserungen der globalen Suche

- Aktualisiertes Layout und Design mit Drag-and-Drop-Unterstützung;
- Suche ist jetzt verfügbar, während Laufwerke noch indexiert werden;

### Im Terminal öffnen

Öffnen Sie Verzeichnisse direkt aus dem Kontextmenü in Ihrem bevorzugten Terminal.

- Automatische Erkennung installierter Terminals unter Windows, macOS und Linux;
- Windows Terminal zeigt alle konfigurierten Shell-Profile mit Programm-Icons;
- Linux-Standardterminal wird automatisch erkannt und zuerst angezeigt;
- Enthält normale und Administrator-/erhöhte Modi;
- Standard-Tastenkürzel: Alt+T;

### Lokalisierung

- Slowenische Sprache hinzugefügt (Dank an: @anderlli0053);

### UI- / UX-Verbesserungen

- Schriftartauswahl hinzugefügt: wählen Sie die UI-Schriftart aus installierten Systemschriftarten;
- Menü „Neu erstellen" zum schnellen Erstellen von Dateien oder Verzeichnissen hinzugefügt;
- Leerer Zustand wird beim Navigieren zu leeren Verzeichnissen angezeigt;
- Statusleiste zeigt Gesamtelemente mit versteckter Anzahl, wenn die Liste gefiltert ist;
- Neu erstellte, kopierte und verschobene Elemente werden automatisch in den sichtbaren Bereich gescrollt;
- Zwischenablage-Symbolleiste wird einmal unter den Bereichen angezeigt statt in jedem Bereich;
- Vereinfachtes Design des Umbenennen-Modals;
- Responsive Symbolleisten-Icons, die bei kleinen Fenstergrößen in ein Dropdown-Menü zusammenklappen;
- Leerer Tab „Navigation" aus den Einstellungen entfernt;
- Umbenennen eines Verzeichnisses aktualisiert jetzt seinen Pfad in allen Tabs, Arbeitsbereichen, Favoriten, Tags, Verlauf und häufig verwendeten Elementen;
- Löschen einer Datei oder eines Verzeichnisses entfernt es jetzt aus allen gespeicherten Listen und navigiert betroffene Tabs zur Startseite;
- Nicht existierende Pfade in Favoriten, Tags, Verlauf und häufig verwendeten Elementen werden jetzt beim Start automatisch bereinigt;

### Fehlerbehebungen

- Status der globalen Suchindexierung, der sich nicht in Echtzeit aktualisierte, behoben;
- Bereich der geteilten Ansicht, der sich nicht aktualisierte, wenn sein Verzeichnis vom anderen Bereich gelöscht oder umbenannt wurde, behoben;
- Tabs, die mit einem Fehler geladen wurden, wenn ihr gespeicherter Pfad nicht mehr existiert, behoben;
- System-Icons, die dasselbe Icon für alle Dateien desselben Typs anstelle eindeutiger Icons pro Datei anzeigten, behoben;
- Tastenkürzel, die im zweiten Bereich der geteilten Ansicht nicht funktionierten, behoben;
- Tastenkürzel, die nach Seitennavigation nicht mehr funktionierten, behoben;
- Speicherleck durch Filter-Keydown-Listener, die beim Unmount nicht bereinigt wurden, behoben;
- Linux: Unterstützung für die Ermittlung der Standardanwendung im „Öffnen mit"-Menü hinzugefügt;

---

## [2.0.0-alpha.6] - January 2026

**Zusammenfassung:** Neuigkeiten-Fenster, Schnellansicht, Kontextmenü-Verbesserungen und neue Einstellungen.

### Neuigkeiten-Fenster

Ein Änderungsprotokoll-Fenster, das neue Funktionen und Verbesserungen für jede Version anzeigt.

- Erscheint automatisch nach Updates (kann deaktiviert werden);
- Durch alle Versionen blättern;
- Detaillierte Beschreibungen und Screenshots für jede Funktion;

### Schnellansicht

Dateien ohne vollständiges Öffnen mit einem leichtgewichtigen Vorschaufenster vorschauen.

- Drücken Sie `Space` oder die Option „Schnellansicht" im Kontextmenü, um Dateien schnell anzuzeigen;
- Sofort schließen mit `Space` oder `Escape`.
- Unterstützt Bilder, Videos, Audio, Textdateien, PDFs und mehr;

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/alpha-6/quick-view.mp4"></video>

### Verzeichnisgrößenberechnung

- Die Größe von Verzeichnissen wird jetzt automatisch berechnet;
- Sie können die Gesamtgröße aller Verzeichnisse, einschließlich aller Unterverzeichnisse und Dateien, sehen, sobald Sie ein beliebiges Verzeichnis öffnen;

![Öffnen mit](./public/changelog/assets/alpha-6/size.png)

### Neue Kontextmenü-Optionen

#### Öffnen mit

- Wählen Sie, mit welcher Anwendung eine Datei geöffnet werden soll;
- Richten Sie benutzerdefinierte Vorlagen ein, um Dateien in Anwendungen mit Flags zu öffnen;
- Alle kompatiblen Anwendungen für jeden Dateityp anzeigen;
- Standardanwendungen für bestimmte Dateitypen festlegen;

![Öffnen mit](./public/changelog/assets/alpha-6/open-with.png)

#### Shell-Erweiterungen

- Zugriff auf Windows-Shell-Kontextmenüelemente;
- Zugriff auf Shell-Erweiterungen von Drittanbietern (7-Zip, Git, etc.);

![Shell-Erweiterungen](./public/changelog/assets/alpha-6/shell-extensions.png)

### Neue Einstellungen

#### Laufwerkserkennung

- Fokussiert die App, wenn Wechseldatenträger angeschlossen werden (kann deaktiviert werden);
- Steuern Sie das automatische Öffnungsverhalten des Windows-Explorers für Wechseldatenträger;

#### Filtern beim Tippen

Beginnen Sie an beliebiger Stelle im Navigator zu tippen, um Elemente im aktuellen Verzeichnis sofort zu filtern;

#### Tastenkürzel für Einstellungssuche

Neues Tastenkürzel für schnellen Zugriff auf die Einstellungssuche;

#### Benutzerstatistik-Daten

- Statistik-Einstellungsbereich hinzugefügt;
- Auf der Dashboard-Seite können Sie Verlauf, Favoriten und häufig verwendete Elemente anzeigen, navigieren und löschen;

### Verbesserungen der Suche

Verbesserte globale Suche mit einem hybriden indexiert + direkt Suchsystem für zuverlässigere und aktuellere Ergebnisse.

- Suchen dauern jetzt konsistent weniger als 1 Sekunde (~1 TB vollständig gefülltes Laufwerk), unabhängig davon, wo sich die Dateien auf Ihren Laufwerken befinden;
- Wenn Sie in Ihren „Prioritätspfaden" (die Sie häufig öffnen) suchen, erhalten Sie Ergebnisse sofort und die Dateien werden gefunden, auch wenn sie gerade erst erstellt und noch nicht indexiert wurden.

#### Prioritätspfade umfassen:
- Benutzerverzeichnisse: Downloads, Dokumente, Desktop, Bilder, Videos, Musik;
- Favoriten;
- Kürzlich geöffnet;
- Häufig verwendet;
- Markiert;

---

## [2.0.0-alpha.5] - January 2026

**Zusammenfassung:** Dateioperationen, globale Suche und Tastenkürzel-Anpassung.

### Globale Suche

Leistungsstarke Volllaufwerksuche, die Dateien auf allen Ihren Laufwerken indexiert und durchsucht. Mit unscharfer Suche zum Finden von Dateien auch bei Tippfehlern, automatischer periodischer Neuindexierung, Prioritätsindexierung für häufig verwendete Verzeichnisse und optionalem parallelen Scannen für schnellere Indexierung.

![Globale Suche](./public/changelog/assets/alpha-5/search.png)

### Dateioperationen

Vollständige Unterstützung von Dateioperationen mit Kopieren, Verschieben und Löschen einschließlich Fortschrittsverfolgung. Enthält auch das direkte Umbenennen von Dateien und Ordnern.

### Tastenkürzel-Editor

Passen Sie alle Tastenkürzel in der App an. Aktuelle Zuweisungen anzeigen, Konflikte erkennen und auf Standardwerte zurücksetzen.

### Navigator-Verbesserungen

Option zum Anzeigen nativer System-Icons für Dateien und Verzeichnisse anstelle minimalistischer Glyphen hinzugefügt. Navigations-Tabs der Einstellungen bleiben jetzt beim Scrollen oben auf der Seite fixiert.

---

## [2.0.0-alpha.4] - January 2026

**Zusammenfassung:** Startseite, visuelle Effekte und Benutzeranpassungsoptionen.

### Startseite

Eine schöne Startseite mit einem animierten Medienbanner, Laufwerksliste und Schnellzugriff auf gängige Benutzerverzeichnisse wie Dokumente, Downloads, Bilder und mehr.

### Visuelle Effekte

Anpassbarer Bereich für visuelle Effekte in den Einstellungen, der Unschärfe-, Opazitäts- und Rauscheffekte zum App-Hintergrund hinzufügt. Unterstützt verschiedene Einstellungen für jede Seite.

### Benutzerverzeichnis-Editor

Passen Sie Ihre Benutzerverzeichnis-Karten mit benutzerdefinierten Titeln, Icons und Pfaden an. Personalisieren Sie, wie Ihre Schnellzugriffs-Verzeichnisse auf der Startseite erscheinen.

### Bannerposition-Editor

Feinabstimmung der Position Ihrer Startseiten-Banner-Hintergründe. Zoom, horizontale und vertikale Positionierung für den perfekten Look anpassen.

### Verbesserungen der Einstellungen

- Einstellungssuche funktioniert jetzt in jeder Sprache, nicht nur in der aktuellen;
- Die App stellt den zuletzt besuchten Einstellungs-Tab beim Neuladen wieder her, anstatt immer den ersten zu öffnen;

---

## [2.0.0-alpha.3] - December 2025

**Zusammenfassung:** Navigatoransicht mit Tabs, Arbeitsbereichen und einem neuen Designsystem.

### Navigatoransicht

Das zentrale Dateibrowser-Erlebnis mit einem modernen Tab-System mit Arbeitsbereichsunterstützung, einem neuen Fenstersymbolleisten-Design mit integrierten Steuerelementen und Doppelbereichsnavigation für effizientes Dateimanagement.

### Video-Miniaturansichten

Vorschau-Miniaturansichten für Videodateien im Navigator hinzugefügt.

### Migration des Designsystems

Die App wurde von Vuetify zu Sigma-UI migriert für ein großzügigeres, moderneres Design mit verbesserter Codequalität.

---

## [2.0.0-alpha.1] - January 2024

**Zusammenfassung:** Vollständige Neuentwicklung mit modernen Technologien.

### Tauri-Migration

Sigma File Manager v2 wurde von Grund auf mit Vue 3 Composition API, TypeScript und Tauri v2 neu aufgebaut. Die Installationsgröße der App wurde von 153 MB auf nur 4 MB unter Windows reduziert. Die installierte App-Größe wurde von 419 MB auf 12 MB reduziert.

### Anpassbare Bereiche

Funktion für anpassbare Bereiche hinzugefügt, mit der Sie die Navigatoransicht halbieren und mit 2 Verzeichnissen nebeneinander arbeiten können.

### Erste Funktionen

Grundlegende Dateinavigation mit Verzeichnisliste, Fensterverwaltung mit Minimieren-, Maximieren- und Schließen-Steuerelementen sowie eine anfängliche Einstellungsseiten-Struktur.
