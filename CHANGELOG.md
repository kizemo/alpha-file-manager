# Changelog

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

**Summary:** The "set target" entry in the personal profile panel's right-click menu can be clicked again. The panel is a hover panel, but its right-click menu is drawn outside it, so moving the pointer towards the menu counted as leaving the panel - the panel closed and took the menu with it. The panel now holds on while its own menu is open. The Locations page now shows the personal folders with the same meaning-carrying icons as the sidebar (home, pictures, videos, music), and each of them can be customised from its own right-click menu.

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

## [4.0.2] - November 2026

**Summary:** The "Add network drive" dialog now tells you which computer a scanned share belongs to. After a scan, every result is labelled with the name of the machine that offers it, so the right host can be picked without cross-checking addresses by hand. This release also removes the stall that appeared in the list of available terminals on slow or heavily scanned machines.

### What changed

**Changed** **A scanned share now shows the name of the computer that offers it** - The scan used to label every result "host only", which said nothing about the machine behind the address. Each entry now shows the computer name, and a share with a name of its own is shown as "COMPUTER\SHARE". The name is taken from the network's own reverse lookup record for the address; when a machine publishes no such record the line is left out rather than falling back to the old wording. Picking an entry still fills in the address and the share path exactly as before.

**Fixed** **The list of available terminals no longer stalls** - Every candidate terminal was looked up by starting a separate helper program, and on a slow or heavily scanned machine that helper could take longer than the time allowed for it, so installed terminals were reported as missing and the list took seconds to appear. The lookup now reads the search path directly, without starting anything, and the same answers come back.

## [4.0.1] - November 2026

**Summary:** "Add network drive" now scans the local network for you. On Windows, opening the dialog lists the SMB shares it can find on your subnet, and clicking an entry fills in the server and the share path automatically - no more typing UNC paths by hand. This release also fixes a mount defect: with the drive letter left on "auto", a mount that had really succeeded could still be reported as "mounted, but the drive cannot be found".

### What changed

**Added** **The network drive dialog finds LAN shares by itself** - Opening "Add network drive" on the SMB tab starts a scan of the local subnet: hosts with the file-sharing port open are asked for their share list, and the shares that can be added are listed together with the host address and the share remark. Clicking an entry fills the server address and the remote share path into the form; the mount name and the drive letter keep deriving themselves as before. Administrative shares whose names end in `$` are left out. A host that answers the port probe but whose share list cannot be read is still offered, so its address can be filled in by hand. The scan runs in the background with a fixed time budget, can be repeated with a rescan button, and shows an empty-state message when nothing is found.

**Fixed** **An auto-assigned drive letter is now always found after a successful mount** - When the drive letter is left on "auto", the app asks Windows which letter the new mapping landed on once the mount succeeds. The drive-letter parameter handed to that system query was missing its string terminator, so the query read past its own buffer and the answer depended on whatever happened to sit next to it in memory: sometimes the letter was found, sometimes the dialog claimed "mounted, but the drive cannot be found" even though the mapping was really there. The parameter is now built correctly, and a successfully mounted share is reported with its drive letter every time.

## [3.24.3] - November 2026

**Summary:** Three defects reported by users are fixed: a shortcut now opens the folder of its target instead of the folder it sits in, deleting a directory that holds many files is now faster than Windows Explorer itself, and archives that are not zip files finally get the same "extract to" submenu as zip. Nothing has to be rebuilt and nothing has to be reconfigured.

### What changed

**Fixed** **"Open containing folder" on a shortcut now goes to the target** - Right-clicking a Windows shortcut used to open the folder the shortcut file itself sits in. The target is now read from the shortcut and the app goes there, the way Windows Explorer does: when the target is a file, the folder that holds it is opened and the file is selected; when the target is a folder, that folder is opened. A shortcut whose target cannot be found still falls back to the old behaviour instead of failing.

**Fixed** **Deleting a directory full of files is now faster than Explorer** - The app used to walk the whole tree twice before it deleted anything, and it asked the file system about every single file several times over. The tree is now enumerated in one pass, and a folder that is a link is no longer followed into. On a tree of 5201 entries the whole job takes about 3.0 s through the recycle bin and about 0.9 s when deleting for good, against about 4.3 s and about 5.3 s for the same two operations in Windows Explorer.

**Added** **Archives that are not zip files can be extracted to a folder of your choice** - The "extract to" submenu used to be reserved for zip. It is now offered for tar, tar.gz, tar.bz2, tar.xz, gz, bz2, xz, 7z and rar as well, and the extraction really runs: "extract to current folder", "extract to <folder name>" and "extract to..." all work. A password protected archive still asks for the password, as before.

**Changed** **This release also carries a batch of internal improvements and ported upstream work** - Among them a rewritten directory size calculation, progress reporting for archive extraction, a fuller delete job log and pagination for the global search result list. None of them changes the way the app is used.

## [3.24.2] - November 2026

**Summary:** A recursive search that cannot run inside a netdisk folder now says so even when the status bar of the file browser is turned off - which is exactly where that message lives. Nothing else changes, and no index has to be rebuilt.

### What changed

**Fixed** **The warning survives a hidden status bar** - 3.24.1 put the warning into the status bar: a recursive search that cannot run says that it is unavailable, that only the current folder was searched, and the reason the backend gave. Turning the status bar off, however, removed the whole bar from the page, and the warning went with it - on such a pane the list was once more a short list with no explanation. The bar now comes back for that one reason and stays out of the way the rest of the time.

## [3.24.1] - November 2026

**Summary:** A recursive search that cannot run inside a netdisk folder no longer comes back as a short list with no explanation - the status bar says that the recursive search is unavailable and that only the current folder was searched, together with the reason the backend gave. What the current folder holds is still listed and filtered as before, so nothing that used to work is taken away.

### What changed

**Fixed** **A recursive search that cannot run now says so** - Searching inside a folder of a netdisk, or inside a remote connection that is not part of the global index, could only walk the folder that was open. The failure was swallowed and the list quietly showed the hits of the current folder, which reads exactly like "nothing deeper matches". The status bar now carries a warning: the recursive search is unavailable and only the current folder was searched, followed by the reason the backend gave - for a netdisk, that is the connection not being ticked for the global search, so the index is out of reach. The current folder is still filtered as before.

**Changed** **The new status line is in English in 15 of the 17 languages for now** - The warning is written out in Chinese and English. The other 15 language packs carry the English text until they are translated.

## [3.24.0] - November 2026

**Summary:** A search that is meant to stay inside one folder of a netdisk now really looks in that folder instead of stopping at the edge of the cloud index - and when it cannot answer, it says which of the four preconditions is missing. The arrow keys belong to the search result list again, so they no longer move the file browser behind the panel. A Chinese search term is found considerably faster. And the app log now tells you what the Focus Sync sidecar is doing, so an extension that reports "not connected" can be told apart from one that never reached the sidecar at all.

### What changed

**Added** **A search can be limited to a folder of a netdisk** - A request that named a folder of a netdisk used to come back with an empty list, because it was walked over the local disks only. The scope is now resolved against the netdisk index, so one folder of a netdisk can be searched on its own. Four preconditions are checked first, and each one says which of them it was: the path has to be a netdisk path, the caller has to say where the netdisk index lives, the index has to have been built, and the netdisk has to be ticked for the global search. The recursive search inside the file browser still walks local disks only - it does not use this route.

**Added** **The app log says what the Focus Sync sidecar is doing** - The log only carried one line saying that the sidecar was started, and that did not tell apart a sidecar that never came up, a sidecar of a version that does not match the extension, and a sidecar that is perfectly fine but has never been written to. The log now carries the sidecar's own answer: its version, its mode, whether the extension is alive, whether it has ever written a path, and how long ago it was last seen. When the sidecar and the extension carry different versions, that is said as a warning, so a stale bundled sidecar can be spotted at once. It stays a warning - the app starts either way.

**Fixed** **The arrow keys stay in the search result list** - Pressing the up or down arrow with the global search panel open moved the selection in the file browser behind the panel, and the panel lost its focus at the very first key press. The keys now belong to the result list: they walk it row by row, they stop at its first and last row, and nothing in the background moves any more. The list only takes the keys while the panel is open, the focus is inside the panel and it is not in a text field.

**Changed** **A Chinese search term is found considerably faster** - The way a search term is matched inside a file name walks the whole term dictionary of the index, and that walk now runs over the index segments in parallel. On a large index the matching part of a Chinese search went from about 0.6 seconds to about 0.13 seconds; the set of hits is unchanged, the index is not rebuilt and nothing has to be scanned again. A search that matches many thousands of names still takes longer than one that matches few - the remaining cost sits in the postings of the matched terms and is being looked at.

## [3.23.0] - November 2026

**Summary:** The global search got much better at names in Chinese - a search term now reaches into the middle of a file name, and files on a netdisk no longer fall out of the result list because a local file happened to score the same. A favorite can now be edited where it stands, the quick-access list in the sidebar got a pencil of its own, and the settings page can write your setup to a file and read it back on another machine. None of this asks you to rebuild anything: the indexes you already have keep working as they are.

### What changed

**Added** **A favorite on the quick-access page shows its full path and can be edited where it stands** - The cards in *Quick access* showed only the name of the file or folder behind them, so two favorites with the same name were hard to tell apart. The full path is now shown underneath. Clicking the title or the path turns it into an input field, where the title can be given another name and the path can point somewhere else. A path that does not exist, or one that already belongs to another favorite, is refused with the reason spelled out.

**Added** **The quick-access list in the sidebar got a pencil of its own** - Hovering an entry in the sidebar's *Quick access* panel now shows a small pencil. Clicking it opens a dialog where the name, the path and the category of that favorite can be changed. The entry on the quick-access page that used to offer *Edit display name* now opens the same dialog, so a favorite can be edited from either side.

**Added** **The settings page can export your setup and read it back** - *Settings* -> *Data & storage* now offers *Export settings* and *Import settings*. The export gathers your settings, your favorites, your remote connections and the details of your netdisk connections - Baidu Netdisk, Quark Netdisk, Aliyun Drive and OneDrive - into one JSON file that you can keep or move to another machine. Two things are deliberately left out: your browsing history and your frequently used items are not exported, and no password or token is written into the file. A connection that has no credential on the machine you import into is reported as still needing one.

**Fixed** **A search term now reaches into the middle of a Chinese file name** - A term written in Chinese characters used to find nothing unless the file name was almost exactly that term, because the index treated a whole run of Chinese characters as one word and a term had to match that word nearly letter for letter. A term that is not plain Latin letters is now also matched against the file name as a whole, so a word taken from the middle of a Chinese file name finds the file that carries it - on your own drives and on your netdisks alike. Your index is not rebuilt for this; the results are there right after the update.

**Fixed** **A search term that crosses a punctuation mark now finds the file** - A file whose name mixed Chinese characters with a `+` sign could not be found by a term that crossed the `+`, because the match was made against the words the name was cut into rather than against the name itself. The match now runs against the whole file name, so a term that crosses a `+`, a `-` or a space is found again. This costs no index rebuild either.

**Fixed** **Files on a netdisk no longer fall out of the search results** - When several files scored exactly the same - which happens a lot with a common Chinese word - the files of one netdisk took every place in the list, and a file on a netdisk you added later stayed invisible. The places in the list are handed out in turn now, one per netdisk, so every netdisk you ticked gets its share, and inside a netdisk the newer file comes first.

**Fixed** **A netdisk no longer takes the whole cloud index** - The limit on how many entries the cloud search index may hold was shared by all netdisks together, so the first netdisk filled it and a second one you ticked contributed nothing - its files were then never found. Each netdisk now has a quota of its own and the total grows with the number of netdisks, so every netdisk you tick puts its files into the index.

**Fixed** **A search scoped to a netdisk folder now says what it cannot do** - Asking for a recursive search inside a netdisk folder used to answer with nothing at all, which looks exactly like "there is nothing there". It now says that the channel only walks local disks, and points you at the global index or at walking the netdisk folder level by level.

**Fixed** **A query the app cannot make sense of is reported instead of being run differently** - When a search term was not something the search could use as a pattern, the app quietly turned it into a loose "any of these words" search and answered a question you had not asked. It now says that the query cannot be used.

**Fixed** **The command palette no longer promises to search your files** - The search box in the command palette said "type a command or search...", which read as if files could be found there. The panel has only ever listed commands, so the wording now says so - and the tooltip of the shortcut that opens the panel is no longer left in English.

**Changed** **The app log now says what the cloud index is doing** - Rebuilding the index of your netdisks used to leave only one line per netdisk with a file count. The log now shows when a rebuild starts, how many entries were collected, how long the writing took and when it finished, and it says plainly when the index is missing or when no netdisk is ticked for the global search - so "nothing was found" and "nothing was indexed" can no longer be told apart by guesswork.

**Changed** **The new wording is there in all 17 languages, but 15 of them carry the English text for now** - The text for favorites and for import and export is written out in English and Chinese. The other 15 language packs have the new entries in English until they are translated.

**Changed** **A global search now takes noticeably longer** - The fix that lets a search term reach across punctuation works on the whole file name rather than on the words it was cut into, and on a large index a search now takes about five times as long as before - roughly a quarter of a second before, about one and a quarter seconds now. The same slowdown shows up in searches that do not use the new path, so it is being looked at rather than presented as the price of the fix.

## [3.22.0] - November 2026

**Summary:** The global search now searches exactly the netdisks you ticked. Every entry in the cloud index now carries the netdisk it came from, and results are filtered against the drives you have ticked at the moment you search - so unticking a netdisk takes effect straight away, even if a rebuild failed half way. After this update the cloud index is rebuilt once, because the stored format now includes which netdisk each entry belongs to.

### What changed

**Fixed** **Only the netdisks you ticked are searched** - The cloud search index did not record which netdisk each entry came from, so when the app answered a search it could not tell whether that netdisk was still ticked. If a rebuild failed part way, entries belonging to a netdisk you had unticked could still turn up in your results. Every entry now carries its netdisk, and results are filtered against your current tick list while the search runs - unticking a netdisk makes it disappear from the search immediately, without waiting for the next rebuild. The index of your own drives is untouched, so your disks do not have to be scanned again.

**Fixed** **A failed cloud rebuild is retried once instead of on every page change** - When a rebuild failed, the next visit to *Settings - Search* already ran it again. Because *Settings - Search* and *Settings - Remote* share that routine, one failure could make it run twice. It now runs once; if that retry fails as well, the rebuild button in *Settings - Search* is there to do it by hand.

**Changed** **The cloud index is rebuilt once after this update** - The stored format of the cloud search index now includes the netdisk each entry belongs to, so the index you already have cannot be read by the new version. The app rebuilds it for you the first time you open the search or remote settings. That walks the netdisks you ticked once and uses netdisk API calls; netdisks you have not ticked are not walked, and the index of your own drives is not touched.

**Fixed** **A second cloud rebuild no longer breaks the one already running** - A rebuild could be started again while one was still going - by opening *Settings - Search* in a second window, or by pressing rebuild on another netdisk. Both rebuilds emptied the same index folder, so the index could end up half written and a netdisk you had ticked returned nothing in search. Rebuilds now wait for each other and only one runs at a time; a rebuild that has to wait says so in the log instead of failing.

**Changed** **A netdisk that fills the index no longer floods the log** - When a netdisk reached the index limit, the app wrote one warning line for every folder it could not descend into. On a large netdisk that ran to tens of thousands of lines and buried everything else. It now writes one line per netdisk, saying how many folders were left out.

## [3.21.1] - November 2026

**Summary:** A follow-up to the netdisk round. On *Settings - Search* the "indexing" indicator now belongs to the drive you actually pressed, instead of lighting up on every drive at once, and it clears as soon as that rebuild ends. A rebuild that failed while the page was closed is now retried the next time you open it.

### What changed

**Fixed** **The indexing state no longer bleeds across drives** - Rebuilding the cloud index for one netdisk used to show "Indexing cloud drives" on every drive in the list, and the text stayed even after you un-checked a drive. Each row now reports whether *that* drive is part of the rebuild in progress; other rows keep their normal button. Drives you left out of the global search no longer show a rebuild button at all, so there is nothing to misread. Rebuilds still run one at a time.

**Fixed** **A failed cloud rebuild is retried when you come back** - The cloud index is rebuilt as a whole set, so a rebuild that failed part way could leave it out of step with your checkboxes. When that happens the next visit to *Settings - Search* runs the rebuild again automatically, so un-checked drives stop turning up in search results without your having to press anything.

## [3.21.0] - November 2026

**Summary:** The netdisk round got tidier. The *Add netdisk* buttons now show which provider you have picked, *Settings - Search* lists your netdisks grouped by provider so you can decide what takes part in the global search, and taking a netdisk away no longer flashes a black console window at you. OneDrive is parked for the time being - it is out of the interface for now, and it can be switched back on later without being rebuilt.

### What changed

**Added** **The *Add netdisk* buttons now show which one you picked** - Picking *Baidu Netdisk*, *Quark Netdisk* or *Aliyun Drive* now marks that button, so you can see at a glance which provider you are about to add. The button you picked stays marked until you pick another one or close the panel.

**Added** **Netdisks are now listed by provider in *Settings - Search*** - The *Cloud drive search* part of the *Search* settings now groups your netdisks by provider - *Baidu Netdisk*, *Aliyun Drive*, *Quark Netdisk* and any netdisk type that is added later. Under each provider you tick the connections that should take part in the global search, and the search index is rebuilt for you. A provider you have not connected to yet is still listed, so you can see which kinds of netdisk the app knows about.

**Fixed** **Taking a netdisk away no longer flashes a black console window** - Removing a netdisk briefly opened a black console window on your desktop. The tool that restricts the stored credentials to your own Windows account now runs without opening a window, so removing a netdisk is quiet again.

**Changed** **OneDrive is parked for the time being** - The OneDrive option is out of the *Add netdisk* list for now. Everything OneDrive needs is still in place behind a single switch, so it can come back later without being rebuilt, and the connections you already have are left alone.

## [3.20.1] - November 2026

**Summary:** Creating a folder in OneDrive works now. The app asked Microsoft for a folder in a form the drive does not accept, so every attempt was refused with HTTP 400 and nothing was created. The request is sent the way the drive expects now, and the folder really shows up on your OneDrive.

### What changed

**Fixed** **Creating a folder in OneDrive failed with HTTP 400** - The app marked the new folder with a type hint that Microsoft does not accept for this kind of request, so the drive refused every attempt and the folder was never created. The folder is created now, and if anything else goes wrong the app shows you the error the drive itself reported.

## [3.20.0] - November 2026

**Summary:** OneDrive is no longer read-only. The connection you added in 3.18.0 can now write to your drive as well - upload a file, create a folder, rename an item and delete it, just like with the other netdisks. The sign-in now asks Microsoft for read *and write* access, and *Test connection* finally recognises the session you already signed in with instead of reporting that there are no credentials.

### What changed

**Added** **OneDrive can write to your drive now** - Uploading a file, creating a folder, renaming an item and deleting it now reach the drive itself; deleting puts the item into the drive's recycle bin, not permanently. A folder is never created on top of an existing one of the same name - the app refuses the name instead of quietly replacing anything. Moving an item to another folder and sharing are still not offered, the same as with the other netdisks.

**Added** **Large files can be uploaded** - A file of up to 250 MB is sent in one request. Anything bigger is uploaded in 5 MB pieces, and the app tells you how much has been transferred so far.

**Added** **Test connection now uses the sign-in you already did** - *Test connection* used to answer "this OneDrive connection has no credentials" even while the form right above it showed the connection as authorized. The test now takes the saved session, refreshes it by itself when the access token has run out, and reports a missing credential only when there really is no session for that connection.

**Added** **A session signed in earlier keeps working** - Sessions from before this release still refresh, and reading, downloading and indexing files still work. They cannot write yet, because the wider permission has to be granted by Microsoft when you authorize - so sign in once more after the update if you want to write to the drive.

**Fixed** **The *Available space* column in the *Locations* list now lines up with the other columns** - The text in that column used to sit at the top of its cell, while the other columns showed theirs in the middle, so the rows of the *Locations* list looked uneven. The column now centres its text vertically like the others, and a row reads as one line.

## [3.18.0] - November 2026

**Summary:** OneDrive can now be connected as a fourth netdisk. You pick it in the same *Add netdisk* list as Baidu Netdisk, Quark Netdisk and Aliyun Drive, sign in with your Microsoft account in the browser that opens, and the session is kept in the app's own encrypted credential store - there is no token to copy by hand. This first version is read-only: you can browse folders, download a file and let the drive take part in the global search, while uploading, creating folders, renaming and deleting are not part of it yet.

### What changed

**Added** **OneDrive joins the netdisk list as a fourth provider** - In the *Netdisk* tab of *Settings* under *Remote*, *Add netdisk* now offers *OneDrive* next to *Baidu Netdisk*, *Quark Netdisk* and *Aliyun Drive*. Picking it opens the connection form, where the one field you have to fill in yourself is the application (client) ID of the application you registered in Microsoft Entra for OneDrive - the app carries no client ID of its own.

**Added** **Signing in to OneDrive happens in your own browser** - *Start sign-in* opens the Microsoft login page in your default browser and you sign in there with your Microsoft account. The app receives the result over a loopback address on this machine (http://localhost with a random port), so there is nothing to copy: no token, no code, nothing to paste into the form. The sign-in uses PKCE, asks Microsoft for read-only file access and offline sign-in (Files.Read and offline_access), and uses no client secret at all.

**Added** **The OneDrive session is kept in the app's own encrypted credential store** - After the sign-in the session is written into the credential store of the app, encrypted with Windows DPAPI, so it stays on this machine. The token itself is never handed back to the interface - the form only tells you whether you are authorized and when the session runs out.

**Added** **A OneDrive connection can be checked with *Test connection*** - The connection form has a *Test connection* button, which asks OneDrive whether the account can be reached at all. If it cannot, you find that out here instead of after opening a folder.

**Added** **Files on OneDrive can be found with global search** - Like any other netdisk, a OneDrive connection can be ticked *Include in global search*, and the files of that drive are then indexed and show up in the search results next to your local files. The index is rebuilt only when you ask for it - *Settings* -> *Global search* -> *Rebuild cloud index*.

**Added** **What a OneDrive connection can do today** - You can list folders, read a file and download it into a local folder. Uploading a file, creating a folder, renaming and deleting are not part of this version, and pictures on OneDrive have no thumbnail yet, so they keep the plain file icon.

## [3.17.0] - November 2026

**Summary:** Files on your netdisks can now be found with the app's global search - you decide for each connection whether it takes part, so nothing reaches out to the network behind your back. A netdisk you add now comes up with its own name already filled in, and a favorite can be given a name of its own in the menu, without touching the real file or folder behind it.

### What changed

**Added** **Netdisk files can now be found with global search** - *Global search* used to walk your local drives only, so a file on Baidu Netdisk, Quark Netdisk or Aliyun Drive was never a candidate. When you add a netdisk you can now tick *Include in global search*, and the files of that drive are indexed and then show up in the search results next to your local files. The choice is made per connection, and the box starts out unticked: putting a drive into the index means going out to the network and using up that drive's API quota, and that is not a decision the app should make for you. The index is only rebuilt when you ask for it - *Settings* -> *Global search* -> *Rebuild cloud index* - so the app never crawls a netdisk on its own schedule. If one drive cannot be read at that moment, it is reported and the other connections are indexed as usual.

**Added** **A netdisk you add now starts with its own name** - Adding a netdisk used to leave the name field empty, so every drive had to be named by hand. The name of the provider is now filled in for you - *Baidu Netdisk*, *Quark Netdisk* or *Aliyun Drive* - and you can still change it if you would rather call the drive something else. Renaming a connection that already exists is untouched: the name you gave it is kept.

**Added** **A favorite can be given a name of its own** - Favorites were shown under the name of the file or folder behind them, which is not always the name you would like to see in the menu. You can now give a favorite a display name of your own, either when you add it or afterwards through *Edit display name* on the card's menu. Only the name in the menu changes: the file and the folder behind it keep their real names, and the favorite still opens the same place.

## [3.16.1] - November 2026

**Summary:** Aliyun Drive can now be connected from inside the app - a sign-in window opens within the app, you scan the QR code with your phone, and the drive becomes a pane you can browse and read from. It is no longer read-only: you can create folders, upload files, delete them and rename them on the drive, just like with your other netdisks. Pictures on the drive show a thumbnail in the thumbnail view as well as in the list view, clicking a file selects that one file only, even when the folder holds several files with the same name, and a drive that cannot be read now tells you so instead of quietly doing nothing.

### What changed

**Added** **Aliyun Drive can be added as a third netdisk provider** - In the *Netdisk* tab of *Settings* under *Remote*, *Add netdisk* now offers *Aliyun Drive* next to *Baidu Netdisk* and *Quark Netdisk*. A sign-in window opens inside the app, scanning the QR code with your phone is enough, and the session is stored in the app's own encrypted credential store - there is no token to copy by hand. Once it is saved, the connection behaves like any other remote connection: the drive is listed with its real file names, and a file can be read into a local folder.
**Added** **Aliyun Drive can write to your drive as well** - On top of listing a folder and reading a file, the provider now creates folders, uploads files, deletes them and renames them. Moving a file to another folder and sharing are still not offered - the app has neither one for any netdisk. The vault drive is recognised but not unlocked.
**Fixed** **Aliyun Drive no longer hangs for twenty seconds and then reports a broken connection** - The gateway in front of Aliyun Drive only sends the body of a response when the request asks for gzip-compressed content. Without that request header it replied with the headers alone, held the body back for about twenty seconds and then cut the connection, which reached you as *the connection to Aliyun Drive was interrupted*. The HTTP client now negotiates gzip the way it is supposed to, so listing a folder takes milliseconds instead of a timeout.
**Fixed** **A remote failure is now reported in words that fit the drive it happened on** - The fallback message shown when a netdisk cannot be reached used to name one fixed provider. It now names the provider that actually failed, so an Aliyun Drive problem no longer talks about another drive.
**Fixed** **A connected phone shows up in the folder tree, and its breadcrumb leads the way into it** - The path of a phone in the Windows shell namespace cannot be split by the front end - it contains separators that are not directory separators - so the levels inside the phone were flattened into one vague *Device* entry. The hierarchy is now taken from the shell itself, one level at a time, which means the tree shows the device roots that have no drive letter at all, and the address bar leads down through the real names of each level instead of a generic label.
**Fixed** **The sign-in QR code is now read out by screen readers** - The picture used to carry no description, so screen readers treated it as decoration and skipped it in silence. It now has a description, and the code is announced like any other named element.
**Added** **Pictures on an Aliyun Drive netdisk now show a thumbnail** - Thumbnails used to be produced by reading the picture off the disk, and a file on a netdisk has no disk path, so not one picture in a netdisk could ever preview. The app now asks the netdisk for the picture, downloads it itself, and builds the thumbnail from the bytes it receives - exactly the way a local picture is handled - so a link that expires or refuses a direct load can no longer break the preview. The remote thumbnails are kept in a cache folder of their own, so they never get mixed up with the local ones. Aliyun Drive is the netdisk that can serve pictures this way today; Baidu Netdisk and Quark Netdisk keep their plain file icon.
**Fixed** **Remote pictures now show a thumbnail in the thumbnail (grid) view too** - Only the list view had been showing remote pictures; the grid view stayed empty even though the app had already fetched the image. The size the grid asked for wobbled between a few slightly different values, and every wobble counted as a different picture, so none of them was ever reused; the size is now rounded to fixed steps. A preview that failed once was also treated as a final answer and never tried again, and an interrupted round left its "in progress" marks behind, so the next round did not even start. All three are fixed: the grid view shows remote pictures, a failed preview is retried a few times, and switching folders no longer blocks the next round.
**Fixed** **A netdisk that cannot be read now says so instead of doing nothing** - When the drive could not be read, the app quietly jumped back to the default folder, so clicking a remote connection looked like nothing had happened - no content and no message. The error now stays where it happened: the pane keeps the connection open and shows the reason next to it.
**Fixed** **Clicking one file in a netdisk no longer selects two files** - A netdisk folder may hold several files with the same name, but all of them were given the same path, because a path is built from the parent folder plus the file name. The app compared that path when it decided what was selected, so clicking one of them lit up both. Every remote entry now carries an identity of its own, taken from the drive, and the selection compares that identity - so exactly the file you clicked is the one that gets selected. Renaming, deleting or copying several files of a netdisk folder at once still works on the file name, so two files that share a name are not told apart by those actions yet.
**Changed** **The netdisk heading in the remote hover panel no longer carries a row of add buttons** - Hovering over *Remote* in the sidebar used to show the netdisk heading with three buttons beside it - *Add netdisk*, *Quark Netdisk* and *Aliyun Drive*. They are gone now: the panel is there to open the connections you already have, while new connections are added in *Settings* under *Remote*, where all three netdisks sit in one place. The *Remote connection* section keeps its own add button.
## [3.15.0] - November 2026

**Summary:** A phone or a USB drive you plug into the computer now shows up in *Locations*, and opening one of them from the Windows file explorer brings you into the device instead of leaving you on an empty page. Pictures on a phone now preview properly and report a real file size, and a USB drive can be safely removed with the app still running.

### What changed

**Fixed** **A connected phone or USB drive now shows up in *Locations*** - *Locations* used to list only the drives that Windows reports as ordinary disk volumes. A phone connected over MTP is not such a volume, so it never appeared at all, and a USB drive could be dropped as well while Windows had not reported its size yet. The device list is now gathered through the Windows shell itself, so a connected phone appears under its own name, and drives that report no size are no longer thrown away. Connected phones and USB drives are shown in their own *Devices* section.

**Fixed** **Opening a phone from the Windows file explorer now opens the phone** - When Alpha File Manager is set as the default file manager, double-clicking a phone in Windows handed the path over to the Windows explorer, and the app had already thrown that path away, so it fell back to the *Locations* page. The path is now kept and opened inside the app, and the folders inside the phone can be walked through like any other folder.

**Added** **A device can be handed back to the Windows file explorer** - If a device cannot be opened inside the app, the message that says so now offers to open it in the Windows file explorer instead, so you are never left stuck.

**Fixed** **A device that cannot be read no longer empties the whole *Locations* page** - The drives and the connected devices are now fetched side by side, so a device that fails to answer no longer keeps the drives from showing up as well.

**Fixed** **A file on a phone now shows its real size instead of 0 B** - The size was looked up under a property key that the Windows shell does not recognise, and an unrecognised key comes back as *no value*, which was then turned into zero. The authoritative shell size key is used now, so a photo or a video stored on a connected phone reports the size Windows itself reports. Anything else opened through the Windows shell is fixed by the same change, network shares shown as devices included.

**Fixed** **Pictures on a phone get a real thumbnail** - Thumbnails were produced by reading the file from disk, and a device is not a disk path, so not one picture stored on a phone could ever preview. The app now asks the Windows shell for the picture directly and converts what it gets, so photos on a connected phone show the same way photos in a local folder do. When the shell has nothing to offer for an item the app says so instead of caching an empty placeholder, so the next visit gets another chance instead of being stuck on a blank tile.

**Fixed** **A USB drive can be safely removed while Alpha File Manager is running** - The background search index held an open handle on every drive it watched, including drives you had never opened in the app, and Windows refused to eject the drive because something was still using it. Removable drives are no longer held by the index, and when Windows asks to remove a device the app lets go of it and closes any tab that was showing that drive, so *Safely Remove Hardware* succeeds. The trade-off is stated plainly: files inside a removable drive are no longer covered by the instant search index, while the drive itself stays fully browsable and is scanned again when you reconnect it or its letter changes.

## [3.14.1] - November 2026

**Summary:** Focus Sync can put the folder you are looking at into the "Open file" and "Save as" dialogs of other programs again, and the setup file now carries the helper that belongs to this release instead of an older one.

### What changed

**Fixed** **Focus Sync fills the open and save dialogs of other programs again** - The check that decides whether a folder may be handed over to another program had become too strict, so every attempt was turned down and the folder you are looking at never reached the dialog. Real folders on disk are let through again, and the folder is handed over as soon as you enter it, so the next open or save dialog already starts in the right place.

**Fixed** **Focus Sync no longer fills the log with the same line over and over** - The helper answered its own health check by writing a new line into the log every time it was asked, which made the log grow by itself and pushed the messages that matter out of sight. The health check now stays quiet, and only real events are written down.

**Fixed** **The setup file now carries the current helper instead of an old one** - The installer still shipped the helper from an earlier build, so installing it put the previous behavior back on the machine. The setup file now contains the helper that belongs to this release, and the installer replaces the copy in your user data folder with it.

**Fixed** **Focus Sync keeps its diagnostics readable and stops handing over folders that are not on disk** - The health check ran every fifteen seconds and pushed the log aside, so the entries you needed were pushed out of view. The health check no longer takes part in the diagnostics, and folders that only exist in a virtual place - a netdisk connection, for example - are no longer handed to the helper as if they were ordinary folders. While you stay in such a place the helper also forgets the last real folder, so it can no longer put that folder into another program's dialog, and the confirmation now tells you what actually happened.

**Fixed** **The same folder is no longer put into a dialog twice** - The helper could set the dialog's folder twice: once when the app told it which folder you are looking at, and once more when the dialog itself opened. The folder is now set once. Changing to another folder, or moving the dialog by hand yourself, still syncs it as before.

## [3.14.0] - November 2026

**Summary:** Quark Netdisk can now be connected next to Baidu Netdisk - add it from the netdisk tab in *Settings* under *Remote*, sign in once in the window that opens inside the app, and browse, download and copy files there just like you already do with Baidu Netdisk.

### What changed

**Added** **Quark Netdisk can be added as a second netdisk provider** - In the *Netdisk* tab of *Settings* under *Remote*, the *Add netdisk* section offers *Baidu Netdisk* and *Quark Netdisk*. Pick the one you want and the sign-in window opens inside the app right away. Once you finish logging in, a dialog asks for the connection name, the local folder and the initial directory, tells you that you are signed in, and saving adds the connection. The saved connection then behaves like any other remote connection: list the root directory, walk into nested folders, download a file to your computer, copy a remote file into a local folder, and find it still there after a restart. A Quark connection and a Baidu connection can be kept at the same time without either one getting in the way, and when the saved session has expired the app says that you need to sign in again instead of failing quietly.

**Changed** **The remote settings page now starts with the tabs** - The introduction that used to sit above the *Netdisk* and *Remote connection* tabs has moved into the tabs themselves: the netdisk tab explains what a netdisk connection is, the remote connection tab explains what the other connection types are.

**Fixed** **Copying a file out of a netdisk folder works again** - Right-clicking a file in a netdisk folder offers *Copy*, and pasting it into a local folder puts the file there instead of doing nothing.

**Fixed** **A netdisk session is saved only when it is complete** - The download link needs one more cookie than the login page hands out first, and it arrives a moment later. The app now waits for it before saving, so a session that would have failed on the very first download is never stored in the first place.

## [3.13.7] - November 2026

**Summary:** The app now tells you when a keyboard shortcut is already owned by Windows or by another program - so a command that silently never fired is no longer a mystery.

### What changed

**Added** **Keyboard shortcuts that another program already owns are now flagged** - A shortcut such as `Ctrl+Shift+P` can be claimed system-wide by another program before Alpha File Manager ever sees it. The key press is then swallowed by the operating system, the command simply never runs, and nothing on screen says why. The shortcut list in *Settings* now checks every binding against the operating system and marks the ones that are already taken; the shortcut editor shows the same warning while you record a new combination. The default bindings are unchanged, and a warning never blocks saving - it tells you that the key will only work while the other program is not running.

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

**Summary:** Three defects found while verifying 3.13.3 on a real machine - a failed remote *New folder* left the *Create* button greyed out for good, the backend left no trace at all of remote reads, deletes or folder creation, and creating a folder on Baidu Netdisk was rejected by the server because the request carried no form body.

### What changed

- **Fixed** **Creating a folder on Baidu Netdisk no longer fails with a protocol error** - The *Create folder* request put every parameter in the query string and sent an empty request body, and the server answered that with a parameter error, so a new remote folder could never be created. The same request with a proper form body succeeds, which an A/B probe against the live API confirmed. The request now sends the folder path, the directory flag and the empty block list as a form body.
- **Fixed** **A failed remote *New folder* no longer leaves the dialog stuck** - The dialog only cleared its submitting state when the name changed, and the parent only closed the dialog on success, so a failure left *Create* disabled with no way to retry and no hint why. The dialog now takes a result receipt from its parent and re-enables the button when the operation fails, while the dialog stays open for another attempt.
- **Added** **Remote operations now leave traces in the log** - *List*, *Delete* and *Create folder* each log a begin/done pair with the connection, the path, the entry count and the elapsed time, so "the listing did not refresh" can be told apart from "the request never reached the server".

## [3.13.3] - November 2026

**Summary:** Two follow-ups from using the Baidu Netdisk connection added in 3.13.2 - *Test connection* said the password had been refused when nothing had been checked at all, and a deleted file only left the listing after pressing *Refresh*.

### What changed

- **Fixed** **A Baidu Netdisk connection with no stored session no longer claims the password was rejected** - The probe answered *AuthRejected* when it had no credential to present, so the form read *Connected, but the server rejected the username and password.* for a check that never reached the server. It now reports a missing credential, and the text no longer asserts that a connection was made.
- **Fixed** **The form shows what the check actually reported** - *Test connection* rendered one fixed sentence per outcome and dropped the backend's own message. That message now appears under the outcome, so a timeout, an expired session and a refused credential no longer read alike.
- **Fixed** **An unsaved Baidu Netdisk connection is told to save first** - Testing a connection whose sign-in has not been stored yet runs no request and points at *Save* instead of guessing.
- **Fixed** **Deleting remote entries updates the listing immediately** - A successful delete now removes the entries from the listing before the refresh runs, so the change is visible without pressing *Refresh*.

## [3.13.2] - November 2026

**Summary:** Removing a Baidu Netdisk connection and adding it back - signing out of the account the sign-in window had opened with, then scanning the QR code - now works. Before, the window came up already signed in to the old account, the round finished without a word, and the connection was saved with nothing behind it.

### What changed

- **Fixed** **Baidu Netdisk sign-in gets a clean cookie store per attempt** - The sign-in window shares the app's own WebView2 profile, so an account signed in earlier was still signed in when the window opened, and signing out inside the page did not clear it either: removing those cookies reported success and left them in the jar. Each attempt now runs in its own throwaway profile under `baidu-login-profile/session-<timestamp>`, swept at the start of the next attempt, so the window always opens on a real sign-in page.
- **Fixed** **Saving without a signed-in session now says so** - Adding a Baidu Netdisk connection used to save it even when the sign-in round had produced nothing, leaving a connection that answered every request as signed out. Saving is now refused with *Sign in to Baidu Pan inside the app, then save this connection.*, and because the refusal happens before the connection is written, no half-made entry is left behind.
- **Fixed** **A sign-in round that ends badly now reports it** - A closed window, a timeout, and a failure to read the session each used to change one line of grey text inside the form the user was not looking at. Each of them now raises a toast, and *Cancel* stays available in every state except *idle* and *ready*.

## [3.13.1] - November 2026

**Summary:** The Baidu Netdisk sign-in window no longer mistakes the cookies of an already-expired session for a fresh login. A net disk connection that saved fine but then answered every browse and delete with *the server rejected your username or password* should work now.

### What changed

- **Fixed** **Baidu Netdisk sign-in no longer short-circuits on a stale session** - The embedded sign-in window closed itself about two seconds after opening, because the `BDUSS` / `STOKEN` cookies left in the WebView2 cookie jar by an earlier, already-expired session satisfied the "am I logged in?" check immediately - the QR code never got scanned, and those dead cookies were what got saved into the vault. Stale authentication cookies are now cleared before the window opens; a login that hands back the *same* `BDUSS` as the one that was there before is refused; and every candidate session is probed against the drive, so a session the server still treats as signed out is rejected instead of stored. The window stays open until a real sign-in shows up.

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

**Summary:** Pictures can be turned and flipped straight from the context menu, and the edit is saved on the spot; an icon you pinned to the taskbar survives an update; and the global search results have their right-click menu back, *Open the containing folder* included.

### What changed

- **New** **Turn and flip a picture from its context menu** — A picture file now offers *Rotate left*, *Rotate right*, *Flip horizontally* and *Flip vertically*. Picking one edits the picture and writes it back to the same file right away: no dialog, no *Save as*, no second confirmation. The turn and the flip are each other's opposite, so the original look can always be restored by applying the mirror operation again. The four entries appear for a single picture only - not for a folder, not for several files at once, and not for SVG, which carries no bitmap to edit.
- **Fixed** **A taskbar icon you pinned no longer disappears after an update** — Installing a new version ran the old uninstaller as if you had decided to remove the program, and that uninstaller also took the taskbar shortcut off the taskbar. Installing over an existing version now tells the old uninstaller to hand over instead of to clean up, so the pinned icon, the Start Menu shortcut and the autostart entry all stay where they were. Uninstalling on purpose still removes them, as it should.
- **Fixed** **The global search results have their right-click menu again** — The result list had been rewritten as a light-weight list, and the menu went with it: right-clicking a result did nothing, and *Open the containing folder* - the entry that jumps to the folder holding the file and selects it - was gone as well. The menu is back, carrying the entry you actually right-clicked, and it knows it is looking at search results: *Open the containing folder* opens the folder in the navigator next to the panel and selects the file there, while *Open in the containing folder* hands the location over to Windows Explorer. Entries that have no way to work inside the panel - *Open with*, *Edit tags* and the two *New* items - are left out instead of being shown and doing nothing.

**Improved:** **Turning a picture no longer takes the application down with it** - turning used to run on the interface thread, so a large picture froze the window long enough for the built-in watchdog to take the interface for dead, shut the program down and start it again. The work now happens on a background thread, the window stays responsive, and a toast shows the progress until the picture is written back. **The same change makes it considerably faster:** encoding a large picture dropped from about 5.6 seconds to about 2.1 seconds, and the whole turn of a big picture now takes about 2.2 seconds end to end, because the picture is no longer shuffled through a second colour format on the way in and out. A file that cannot be decoded reports the problem instead of taking the application down.

## [3.10.1] - November 2026

**Summary:** Five changes to the extension experience: our own extensions no longer lose the *Official* badge to the *Local* one, the badge now carries a text label, the description on an extension card follows the interface language, extension downloads are accelerated through a mirror on networks inside China, and the old brand name in the Focus Sync description now reads *File Manager*.

### What changed

- **Fixed** **Badge precedence** - The heading line of the market card (`extension-card.vue`), the installed panel (`extensions-installed.vue`) and the detail page (`extension-detail.vue`) put *Local* ahead of *Official*, so one of our own extensions (Git Tools, for one) showed only the purple *Local* icon even though it had been installed from our own source. *Official* now comes first, followed by *Local* and *Community*.
- **Added** **A text label on the *Official* badge** - The badge used to carry a tick only, so the word could not be read on screen and could not be found in the accessibility tree either. It now spells the word out, matching the text-carrying form the *Third-party* badge already uses.
- **Added** **Extension card descriptions follow the interface language** - The description under a card title now comes from the extension's own language pack, following the language of the interface: with a Chinese interface the Chinese description of the extension is shown, and a third-party extension that ships no Chinese pack falls back to the English description instead of leaving the space empty or showing a key name.
- **Added** **A mirror for extension downloads inside China** - Downloading an extension from GitHub (installing from the market, pulling the registry, locating the binaries) now tries `ghfast.top`, `gh-proxy.com`, `ghproxy.net` and the jsDelivr mirror in turn before falling back to the official `codeload` address. The mirrors only apply to `github.com` and `raw.githubusercontent.com`; every other host stays on a direct connection.
- **Changed** **The old brand name in the Focus Sync description** - "Sigma" in the extension manifest, the English and Chinese language packs and the notification texts is now uniformly "File Manager", so that the same description holds for both Alpha File Manager and Sigma File Manager.
- **Note** This version is confined to the extension badges, the localisation of extension descriptions, the candidate addresses for extension downloads and one extension's description text; the extension registry, manifest signing and the permission model are untouched, and the *Official* decision, the *Featured* row and the publisher name (Alpha File Manager) of 3.10.0 stay as they are.

## [3.10.0] - November 2026

**Summary:** Extensions are published under the **Alpha File Manager** name now, our own extensions carry an *Official* mark beside their title and are listed under *Featured*, and the extension market reads two sources - our official one first, the legacy Sigma one below it as a third-party source. Underneath: full-disk search indexes incrementally and scans in parallel, so a large directory no longer spins without showing its list, permanent deletion no longer reports failures that did not happen, and commands and keyboard shortcuts now resolve through one shared action registry.

### What changed

**New: the extension market has two sources.** The market pulls a registry of our own first, listed as the *Official* source, with the legacy Sigma registry below it as a *Third-party* source. The extension pages can filter by source and each card shows where it came from, so an extension that is not ours is no longer presented as if it were.

**New: Git Tools.** An extension that does Git work inside the file manager: init, clone, fetch, pull, push and sync, browsing branches, commits and tracked files, and handing the repository over to your IDE.

**Improved: our own extensions are marked *Official* and *Featured*.** Whether an extension is official is decided by the organisation that owns its repository rather than by a single hard-coded name, so every extension we publish - Git Tools included - is badged *Official* beside its title and offered in the *Featured* row of the market.

**Changed: the publisher is named Alpha File Manager.** Market entries and extension manifests that used to read `kizemo` as their publisher now read *Alpha File Manager*, and the *Official* tooltip names the Alpha File Manager team. The links behind the publisher still point at the real repositories.

**Improved: full-disk search keeps up with the disk.** The index is updated incrementally and watched for changes instead of being rebuilt, and the scan itself runs in parallel, so opening a directory that was slow to load no longer leaves the file list spinning without content.

**Fixed: permanent deletion stopped reporting failures that did not happen.** Deleting a tree off the disk reports the outcome it actually got instead of claiming a failure after the files are gone.

**Changed: commands and keyboard shortcuts resolve through one action registry.** The command palette and the shortcut table read the same registry the menus do, so an action cannot be listed in one place and missing in another.

## [3.9.2] - November 2026

**Summary:** *Open the containing folder* now finds shortcuts and says so when their target is gone, the entry is back in the context menu of the file list, the progress of a move to the recycle bin no longer lies, and the *What's New* section has moved over to the *About* page.

### What changed

**Improved: *Open the containing folder* works on shortcuts.** The item you pick may well be a shortcut, and the folder worth opening is then the one that holds its target, not the one that holds the shortcut. The target is resolved now and the folder it lives in is opened. When the target cannot be found, the action says so instead of opening the wrong folder.

**Improved: the context menu of the file list offers *Open the containing folder* again.** The rule that decides whether the native Explorer channel is shown has been there all along - Windows only, files only - and so has the command behind it, but the menu of the file list never rendered the entry. Since the folder tree has shown directories only since 3.9.0, the same entry in the menu of the tree was never shown either, and the native way to open a folder had no way in at all. The menu renders the entry now, under the same rule as everywhere else.

**Fixed: the progress of a move to the recycle bin stopped telling lies.** The recycle bin hands a whole tree to the shell in one go, so the count of items only moves on once a top level path has been carried over, while the progress bar went on reporting a percentage all the same: deleting a directory of 50,051 items sat at 0% for 38 seconds and then jumped to 100%. When the distance to the finish cannot be told, none is pretended, and cancelling is refused while the tree is being carried over, because there is no point at which it could be interrupted. The items are counted during the deletion itself now, in the background, instead of in a separate pass that ran before it and froze the window.

**Improved: the *What's New* section sits on the *About* page.** It has moved over to the page that already talks about the application itself, next to the version number.

## [3.9.1] - November 2026

**Summary:** The folder tree now stays hidden after a restart, and the extension worker can no longer reach the network.

### What changed

**Fixed: hiding the folder tree survives a restart.** The switch that hides the folder tree in the navigator was never registered as a user setting, so it was written into the configuration on the way out and then dropped again as an unknown key on the way in - the tree came back every single time. The switch is a proper setting now, and a hidden tree stays hidden.

**Fixed: an extension can no longer reach the network.** Extension code runs in a worker of its own now, and that worker is started from a sandbox frame carrying a restrictive content security policy, so an extension can no longer import a remote module or open a network connection. The globals of the worker are frozen as well, and a worker that fails to start reports the failure instead of leaving the extension waiting for ever.

## [3.9.0] - November 2026

**Summary:** The brand icon has been redrawn from the ground up, the type can now be set in three sizes, the settings page has an *About* page, and the folder tree button finally speaks the language of the interface instead of English. Underneath, the installer no longer turns down a reinstall of the version that is already there, and an application that was killed no longer leaves a locked WebView2 directory behind. The *Warm Paper* themes keep their serif type, the navigation buttons of all three themes are coloured the same way, and the two icons at the top right of the navigator wear a low-saturation red instead of a loud one.

### What changed

**Changed: the application icon was redrawn.** The whole set of glyphs was scaled up and the characters were moved down, so that the mark reads as a solid shape rather than a small drawing lost in the middle of the canvas. The folder is a brown of much lower saturation than before, and there are two colourways of it: a pale folder with a dark alpha for the deep rail inside the interface, a dark folder with a pale alpha for the installer and the task bar.

**Improved: the text can be set in three sizes.** The settings page offers *Default*, *Large* and *Extra large*, each a fixed step of 0, 2 and 4 pixels on top of the current size. The line heights follow, and the text in the properties panel on the right grows with the rest.

**Improved: the settings page has an *About* page.** It shows the logo, the name and the version that is running, and links out to the changelog, the project page, the commits, the issue tracker, the learning notes and the WeChat account.

**Improved: the folder tree button says what it does in your language.** The tooltip that reads *Show folder tree* or *Hide folder tree* used to be English in every language; it is now translated in all seventeen language packs.

**Improved: the favourites can be put in order.** The categories and the favourites in them can be dragged into place, and the order is kept between restarts.

**Improved: the tabs take the room they need.** The width of a tab now depends on how many tabs are open, and a tab bar that runs out of room can be scrolled sideways.

**Improved: the *Warm Paper* themes use a serif typeface.** The bold weights are now pinned to the serif family as well, so a heading no longer falls back to a sans-serif face in the middle of a serif page.

**Improved: the navigation buttons are coloured the same way in all three themes.** The rainbow spread of the *Vivid* theme was taken away, and the accent of the *Warm Paper* themes is a low-saturation red.

**Fixed: reinstalling the same version is no longer refused.** The guard in front of the installer used to compare version numbers, so installing over the build that was already there was quietly turned down and the user saw nothing happen. It now compares the identity of the build - the hash of the installer itself - and a downgrade is allowed instead of being refused.

**Fixed: the application no longer crashes after it was killed.** A web view process left behind with no living parent kept the WebView2 directory locked, and the next start failed with a Windows error. These orphans are now cleared away at start-up.

**Fixed: the two icons at the top right of the navigator wear a low-saturation red.** In the *Warm Paper* themes the split view and folder tree buttons were a bright red that did not sit well on the paper.

**Fixed: the white blocks of the settings page are now a light cream.** They used to be plain white, which did not belong to the *Warm Paper* themes.

**Fixed: the address bar, the folder tree and the tabs are darker in the *Warm Paper* themes.** Their text sat too lightly on the paper to be read without effort.

**Fixed: the switches of the settings page are violet in the *Vivid* theme.** The colour they used was out of place in that theme.

**Fixed: the tab you are in now has a visible edge.** With several tabs open it was hard to tell which one was active.

**Fixed: the folder tree shows folders only.** Files used to take a row in the tree as well.

## [3.8.0] - October 2026

**Summary:** The *Archival Paper* look has had a second round of work. The two *Warm Paper* themes are brighter and less saturated in the main area, every icon is drawn as pale beige line art, folder icons carry a muted green accent, inactive tabs are dimmed and given a pale beige-grey edge, the list header sits on a deeper ground with a rule above and below, and folders and files no longer share one background. In *Vivid* the toolbar buttons are coloured by the job they do, the tabs size themselves to their title, and the application icon was redrawn in the warm-paper palette. The *Follow Path* extension also works again after an update.

### What changed

**Improved: the *Warm Paper* themes were tuned a second time.** The main area is brighter and less saturated than before. All icons are drawn in one pale beige line art, folder icons carry a muted green accent, the tabs you are not in are dimmed and carry a pale beige-grey edge, the list header sits on a deeper ground with a rule above and below it, and the icon rail on the left is a deep ink colour with pale icons on it.

**Improved: the toolbar buttons are coloured by what they do.** In *Vivid* every button at the top right takes a colour of its own - split view, folder tree, details, compare, more, extensions, search, new, filter - and the buttons at the left of the address bar (back, forward, up, home) each get a colour as well. Every colour was solved against the title bar of its theme, so no icon falls below the 3 : 1 that non-text graphics have to keep.

**Improved: a tab takes only the width its title needs.** Tabs used to be all the same width, so a short name left a gap and a long name was squeezed. A tab now stretches with its title up to a maximum, and a title that is still too long is cut with an ellipsis.

**Improved: a folder row and a file row no longer sit on the same ground.** In the list view a folder row gets a tint of its own while files stay on the plain surface, so a long list can be read by shape instead of by reading every line.

**Changed: the application icon was redrawn in the warm-paper palette.** For the deep rail inside the interface the icon is a pale folder with a dark ink alpha on it; for the installer and the task bar it is a dark ink folder with a pale alpha.

**Fixed: the *Follow Path* extension works again after an install or an update.** The uninstall step of the installer disabled the scheduled task of the extension, and the install step only started it - which cannot succeed for a task that is disabled. The installer now enables the task before it starts it, so the extension comes back on its own after an update. If it still does not answer, restart the application once.

**Fixed: the install script of the extension no longer writes a garbled title.** The dash in the title was stored as a literal character and read with the code page of the system, so on a Windows with another language the title in the extension list came out as gibberish. The script is now plain ASCII, builds the dash at runtime, and repairs a title that was already written garbled.

## [3.7.0] - October 2026

**Summary:** The brand themes have been given depth. *Warm Paper (Light)* no longer reads as one flat sheet of cream: the icon rail on the left, the open directory tabs, the active tab, the folder tree, the details panel on the right and the navigation column of the settings page each sit on their own shade, and the folder tree alternates row by row. *Vivid* now paints the toolbar icons in different colours instead of one grey, and the list view shows the same coloured left edge on every entry that the thumbnail view already had. *Follow the system* has been kept as a fixed cool theme called *Cool Pine*, the default overlay opacity is now 5 %, and the whole set was reworked so that light and dark both hold together.

### What changed

**Improved: the themes have depth instead of one flat colour.** The window used to be a single cream field with only the text telling things apart. Now every region has its own shade, so the eye can tell them apart without reading: the icon rail on the left is the darkest surface, the tabs of the directories you have opened step through a second and a third shade, the tab you are actually in is raised above them, the folder tree alternates between two shades row by row, the details panel on the right sits one step back, and the navigation column of the settings page has a tint of its own. The scroll bars of the folder tree are painted in the warm-paper colour family rather than the system grey.

**Improved: the toolbar icons in *Vivid* have different colours.** The icons in the toolbar of the file browser were all drawn in the same shade of grey, which made them read as one blurred row. In *Vivid* they now take on different colours according to what they do, so you can find the button you want at a glance. The two *Warm Paper* themes keep their quiet grey, because that is the point of them.

**Improved: the list view shows a coloured left edge.** In the thumbnail view every entry already had a coloured stripe down its left edge. The list view had it only as a mark for entries that are marked for copying or moving. Now the type of the entry - a folder, an image, a video, an audio file, a document, an archive - is shown by the colour of that edge, in both views, so the two views can be read the same way.

**Changed: *Follow the system* is now a fixed cool theme called *Cool Pine*.** Following the operating system made the application look different on every machine, which is not what a brand theme is for. The picker no longer offers it; in its place there is *Cool Pine*, a calm blue-green theme that stays the same everywhere and holds its own in the picker next to the warm ones. A fresh installation opens in *Warm Paper (Light)*. If your saved theme was *Follow the system*, you are moved to *Cool Pine* the next time you start, and the rest of your settings are left alone.

**Changed: the default overlay opacity is 5 %.** The visual effects in the settings could be made as strong as you liked, but the default was too strong to read text comfortably over them. It now starts at 5 %, which keeps the effect visible without getting in the way.

## [3.6.7] - October 2026

**Summary:** The theme picker is shorter and the default look has changed. The six macOS Finder-style themes and the unfinished built-in *Light* option are gone, and the application now opens in *Warm Paper (Light)*, one of the new brand themes. *Dark* and *Follow the system* stay as they were.

### What changed

**Changed: fewer themes, and a new default.** The picker used to list twelve built-in looks. The six macOS Finder-style ones (macOS Native, Refined Modern and Translucent Glass, each in a light and a dark version) are removed, and so is the built-in *Light* option, which was still marked as in development. What remains is *Dark*, *Follow the system*, and the three brand themes: *Warm Paper (Light)*, *Warm Paper (Dark)* and *Vivid*. *Warm Paper (Light)* is now the default - a fresh install opens in it, and Ctrl+T switches between it and *Dark*. If your saved theme was one of the removed ones, the application moves you to *Warm Paper (Light)* on the next start and leaves the rest of your settings alone.

## [3.6.6] - October 2026

**Summary:** An update no longer fails when the application is still running. Installing a new version over an older copy could stop with "Uninstall was not successfully" even after you clicked OK on the prompt that asked you to close the running application: the old uninstaller asked the application to close but never waited for it to actually exit, then asked the operating system whether anything still had the installed program open - the answer was still yes, and it gave up. The installer now closes the application itself and waits until the program file is genuinely released before the old uninstaller is called, so the question never comes up. Three brand themes have been added as well: a warm-paper light look, a warm-paper dark look, and a lively look with brighter accents, all built around the application’s own steel-blue brand colour.

### What changed

**Fixed: an update no longer fails with "Uninstall was not successfully".** The upgrade path runs the uninstaller that was published with the previous version, and that uninstaller cannot be changed any more - it is already on the very machines that are being updated. It asked the running application to close, returned immediately, and about two seconds later asked the operating system whether the installed program was still in use. The answer was still yes, so it showed "the application is running, click OK to terminate it"; even after you clicked OK the shutdown could fail, the uninstaller aborted with an error, and the installer reported a failed uninstall. Now the installer closes the application by itself and waits until the program file can be opened exclusively - proof that no process holds it any more - before calling the old uninstaller. The waiting happens in both directions: once before installing and once before uninstalling. The result is that the question is never asked and the update carries on by itself.

**Fixed: running the installer a second time no longer opens the setup wizard.** When a chat or agent workspace carries the installer as an attachment, the host previews that attachment as soon as the conversation is drawn. An .exe has no preview, so the host hands it to the system, which starts the installer - and every time you came back to the conversation, the setup wizard popped up again over whatever you were doing. The installer now checks, before a single window exists, whether the version it carries is newer than the version already installed on this machine. If it is not newer - the very same version, or an older one - then there is nothing to install, so the installer closes itself silently and writes down what it decided in `%TEMP%\alpha-file-manager-early-guard.log`. No window appears, nothing is installed, and the installed copy stays exactly as it was. A genuine upgrade is unaffected, and if the installed version cannot be read the installer carries on as before instead of blocking you. To reinstall or downgrade on purpose, run `setup.exe /FORCE` to show the wizard anyway.

**Added: three new brand themes.** The theme picker now carries three more looks on top of the ones that were already there. *Warm Paper (Light)* puts the whole window on a cream-coloured ground, the cards are almost square, the separators are hairlines and the small headings are set in serif. *Warm Paper (Dark)* is the same idea after dark: a warm near-black instead of the usual cool grey. *Vivid* is the loud one - larger rounded cards, a deep steel-blue icon rail on the left, a cycling coloured stripe down the left edge of every card and an electric purple accent. None of the three changes the layout: the icon rail keeps exactly the width it had, the panels keep theirs, and no control moves. The steel-blue of the brand, which appeared in none of the six built-in themes, is now carried by the status bar and the details panel.

## [3.6.5] - October 2026

**Summary:** Two visible changes. Every default background now ships inside the installer and switches instantly - the cover image on the home page refreshes the moment you pick one, instead of waiting for a download that may never finish. And the theme picker now offers six macOS Finder-style looks, in light and dark, side by side with the ones that were already there.

### What changed

**Fixed: the cover image on the home page now changes the moment you pick a background.** Clicking the cover used to open the background manager, but choosing an image from there did nothing visible - the picture stayed as it was. The reason was that every default background was still being fetched from the network at the moment you clicked it, so the change either took a long time or never arrived at all. All of them are now inside the installer (21 images, about 24 MB), the list opens without a single network request, and the cover repaints itself in a fraction of a second - about 240 ms on the test machine.

**Added: six macOS Finder-style themes.** The theme picker now carries three new looks, each in a light and a dark version, and you can switch between them and the existing ones at any time. *macOS Native* is the plain one: white window, pale grey sidebar, the system blue, hairline separators. *Refined Modern* keeps the near-black accent the application has always had and changes the layering instead - rounder corners, softer shadows, more air. *Translucent Glass* lets the picture behind the window show through the menus and pop-ups. The three that were already there - Light, Dark and Follow the system - stay exactly as they were.

## [3.6.4] - October 2026

**Summary:** Three things, one of them invisible. The application now holds on to far less memory than it used to - on the same machine, the same account and the same drive, the working set on a cold start went from 961.2 MB to 742.8 MB (-22.7 %), and the cache on disk shrank from 805.58 MB to 66.21 MB (-91.8 %). A crash in the WebView2 rendering process no longer leaves a blank window behind: a watchdog reloads the page by itself and only asks to restart if the page does not come back. And the global search stops coming up empty for short queries - "pdf", "doc" or "095" used to find nothing at all.

### What changed

**Improved: the application holds much less memory.** The thumbnail cache in the interface is no longer rebuilt from scratch every time the view changes (the rendering process gives 68 MB back, which is where almost the whole reduction comes from), the hidden Quick View window is no longer started ahead of time (one whole WebView2 rendering process less), and a batch of structural changes - the search index, the directory watchers, the virtualised list - takes care of the rest. The accumulated thumbnail and search-index cache was cleared as well: 739 MB off the disk, rebuilt on demand afterwards.

**Added: a crash in the WebView2 rendering process is recovered.** When the rendering process died, the window stayed blank and the only way out was to start the program again. A watchdog now keeps an eye on it: if the rendering process disappears, or the interface stops sending its heartbeat for more than 20 seconds, the page is reloaded. If it comes back, nothing happens. If it does not, a system dialog offers to restart the program - once per failure, so it never nags.

**Fixed: short queries in the global search found nothing.** Searching for "pdf", "doc" or "095" usually returned an empty list. The scoring code returned early on "the name contains the query", so the token comparison never got its turn: a hit as obvious as "doc" in "report.docx" scored 0.845, while the threshold for a three-character query is 0.9, so it was thrown away - searching by file extension came up almost empty. The two paths now keep the higher of the two scores, so a hit that does not sit at the start of the name survives the threshold. The threshold itself is unchanged, and fuzzy matching for short queries stays just as strict.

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

## [3.5.1] - October 2026

**Summary:** A housekeeping release, with one change that is visible outside the application. The installer now records this project's own publisher instead of the name of the project it was forked from, so Windows "Apps & features" and the Windows Package Manager list the same publisher as the program's own name. The release also repairs the repository page itself: the comparison table between the three file managers is a table again instead of a paragraph, the licence is the actual GPL-3.0 text so the repository is labelled GPL-3.0 rather than "NOASSERTION", and the automatic winget submission targets this repository's own package id instead of the upstream one.

### What changed

**Fixed: the installer claimed the wrong publisher.** The publisher written into the Windows registry was inherited from the project this one was forked from, which meant the program was listed under a name that was not its own. It is now the publisher this project publishes under, which is also the publisher the Windows Package Manager entry is filed under -- the two now agree, which is what makes an upgrade over an existing installation work.

**Fixed: the comparison table in the repository page was not a table.** The header row had five columns and the separator row underneath it had only four, and GitHub's Markdown parser responds to that by turning the whole block into one paragraph of pipe characters. The table now renders as a table, and a check runs over every Markdown file in the repository so a mismatch like this cannot come back unnoticed.

**Fixed: the repository's licence was not being recognised.** The licence file was a hand-written summary rather than the licence itself, so GitHub could not identify it and showed "NOASSERTION" in the repository sidebar. It is now the full GPL-3.0 text, with the copyright and attribution statement moved to a separate notice file, and the repository now shows GPL-3.0.

**Improved: the repository page was rewritten.** The README used to run to nearly fifty kilobytes, most of it a wall of release notes that pushed the actual description of the program off the first screen. It is now a page that says what the program is, shows it, and links to the things a reader is most likely to want next: the download matrix, the feature comparison, the change log, and the sources it was built on.

**Fixed: the automatic winget submission pointed at the upstream package.** The publish workflow still carried the upstream package id and the upstream installer filename pattern, so the first time it had been allowed to run it would have offered our binaries as an update to somebody else's package. Both now refer to this repository's own package id and to the asset names this repository actually produces.

**Changed: the package metadata points at this repository.** The Cargo manifest's authors and repository fields, the HTTP user agent, and the Flatpak homepage and bug tracker links all still named the upstream project. They now name this project.

## [3.5.0] - October 2026

**Summary:** Two things that made the application look broken are fixed. Comparing two folders no longer gives up at the first directory it is not allowed to read -- which, on a real folder tree, was almost always the first directory it met -- and it is now roughly fifty times faster while telling you how far along it is. Deleting a large folder tree no longer looks like a frozen application either: the progress bar now counts the items it has actually removed instead of the handful of top-level entries you selected, so it moves steadily instead of sitting at one number for the whole job. Cancelling now takes effect immediately rather than after the current folder happens to finish. Folders are deleted with a few parallel workers, which is what a mechanical disk actually needs. The release also fixes the extension update check, which had never worked at all on networks where github.com is unreachable, and gives both the updater and the installer a log you can read.

### What changed

**Fixed: comparing two folders gave up entirely when it met a folder it could not read.** A single unreadable subdirectory -- `System Volume Information`, the recycle bin, a directory another program is holding open -- made the whole comparison fail with an error. Real folder trees are full of those, so in practice the feature was unusable. Unreadable directories are now skipped, the count is reported in the summary, and the comparison carries on with everything else. Only a root directory that cannot be read is still an error, because that genuinely cannot be compared.

**Fixed: comparing a large tree was slow, and gave no sign of it.** Collecting the two sides was 93% of the time, and it was slow for one reason: the metadata of every entry was fetched by rebuilding an absolute path and looking it up again, which on Windows costs about a hundred times more than asking the directory entry itself. The metadata now comes straight from the directory entry, and four workers collect in parallel, because this is IO-bound work and a single thread leaves the disk queue empty. Measured on one machine over the same ten thousand entries: 1.18 seconds before, 23 milliseconds after. The measurement was run in both orders so that neither side could claim the advantage of reading a warm cache.

**Added: the comparison tells you what it is doing.** Walking a large tree takes a while, and until now the dialog only showed a spinner -- there was no way to tell a working application from a stuck one. It now says which side it is reading, how many entries it has been through, and how far along the comparison itself is.

**Added: a huge result list no longer locks up the window.** The difference tree used to be flattened into every single row and rendered at once, so a tree of hundreds of thousands of entries meant hundreds of thousands of DOM nodes. The first two thousand rows are now shown immediately and the rest are released in batches on request, with the total always on screen so nothing is silently hidden. The counts in the summary are still computed over everything, and the sync plan is still computed by the back end from its own fresh comparison.

**Fixed: the checksum criterion no longer loads whole files into memory.** Enabling the content checksum used to read each file completely into memory, which a large installer was enough to bring the process down. Files are now read in fixed-size pieces, so memory use does not depend on file size, and the digests are computed in parallel with the rest of the collection.

**Added: the comparison writes a log.** The comparison used to write nothing at all, which made any problem with it a matter of guesswork. It now records the two sides and the criteria, how many entries each side yielded, how many directories were skipped as unreadable, how long each stage took, and how many differences were found.

**Fixed: the delete progress bar told you almost nothing.** It was counting the top-level entries you had selected, so deleting one folder that held 250,000 files showed a single jump from 0% to 100% at the very end -- and deleting 25 of them showed 4% for the better part of an hour. The progress bar is now driven by the number of items actually deleted, with the freed space shown alongside it as a second measure. Both are labelled, so there is no ambiguity about which is which.

**Fixed: cancelling a big delete did nothing until the folder was finished.** The cancel flag was only looked at between top-level entries, so cancelling while a large folder was being removed had to wait for that entire folder to be gone. It is now checked before every single file, so cancelling stops within a fraction of a second.

**Improved: the app measures what it is about to delete first.** Before a large deletion starts, the tree is walked once to find out how many files, how many folders and how many bytes are involved. That gives the progress bar a real denominator instead of a guess, and it lets the application tell you the scale before the work begins.

**Improved: subfolders are deleted in parallel.** Deleting hundreds of thousands of small files from a mechanical disk is a seek-bound workload, and a single thread keeps the disk queue nearly empty while the head hunts for one file at a time. Up to four independent subtrees are now removed at once, which is what lets the disk work on several locations at the same time.

**Fixed: the extension update check had never worked on some networks.** It asked github.com for a list of release tags, and on networks where github.com is unreachable that request timed out every single time -- which also produced a burst of failed-request warnings on every launch. The check now uses the api.github.com endpoint, which is reachable on the same networks, and the old address is kept as a fallback. The update check for extensions now actually succeeds.

**Added: the update check writes down what it found.** Each check now records the installed version, the version the server reported, which source answered and whether an update was offered. Previously the answer to "did it check for updates?" could only be guessed at from a timestamp buried in the settings file.

**Added: the installer writes an install log.** Installing the same version again was hard to make sense of, because the installer recorded the fact that it was running but not what it decided: which folder it installed into, whether an existing installation was found, which version was already there, and whether this run was a reinstall of the very same version. All of that is now written to a log file next to the two logs the installer already kept.

## [3.4.0] - October 2026

**Summary:** Alpha File Manager can now compare two folders side by side and then sync what it finds. Split the navigator in two, point each pane at a folder, and it will tell you exactly what differs -- file by file, folder by folder, all the way down -- before it touches anything. When it genuinely cannot tell which side is newer, it says so instead of guessing. Nothing is ever deleted by this feature. The release also adds the "Map network drive" entry that Windows Explorer has been offering from the sidebar for years.

### What changed

**Added: compare two folders side by side.** Split the navigator into two panes and a new "Compare & Sync" button appears in the toolbar. It opens a dialog that compares the two folders recursively: what exists only on the left, what exists only on the right, what is newer on one side, and what differs in size or content. The result is shown as a tree, so a whole subfolder that only exists on one side shows up as a subtree rather than a wall of loose names.

**Added: the criteria are the same ones serious tools use.** You choose what counts as a difference, and they are applied in the order WinSCP uses: modification time first, then file size, then content checksum. Time wins -- when the times differ, the size is not even looked at. Leave every criterion off and "the file exists on both sides" is the whole test, so only genuinely new files are reported. A case-insensitive option is there for servers that change the case of a name.

**Added: when it cannot tell which side is newer, it says so and does nothing.** Two files with the same timestamp but different contents are the hard case: the copy on the left is not older than the one on the right, yet they are not the same file either. Alpha File Manager marks those "direction undecided" and leaves them alone. They are listed separately so you can decide, but nothing is overwritten behind your back.

**Added: you see the plan before anything happens.** A preview lists every folder that would be created, every file that would be copied and every item that would be skipped, before the first byte moves. Only then does the sync start, and it runs in the background with a progress bar you can cancel.

**Added: this feature never deletes anything.** Syncing copies what is missing and updates what is older. Anything that exists only on the target side is reported, not removed. A mirror mode that also deletes is planned for a later release.

**Added: map a network drive from the sidebar.** The drive list at the bottom of the sidebar now ends with a "Map network drive" button -- the same entry Windows Explorer has offered for years, and the same place you would look for it. Pick the share, pick a drive letter (or leave it empty and Windows picks one), and the drive shows up in the sidebar like any other.

**Fixed: the drive letter reported after mapping a network drive was usually blank.** The application looked for the word "assigned" in the output of the Windows "net use" command. That word does not appear in what Windows actually prints, so the letter was often empty even though the drive had been mapped correctly. It now asks Windows directly which drive points at the share, which works regardless of the Windows language or the width of the output table.

## [3.3.0] - October 2026

**Summary:** You can now hold down a file in Alpha File Manager and drag it straight into another program -- WeChat, DingTalk, a browser -- while the window you are dragging out of stays in the background and the program you are dragging into comes to the front. The background visual effect gained Photoshop-style blend modes and a fill colour of your own. Extensions can no longer be steered onto a computer on your own network. And the file browser learned to select a range with the keyboard.

**3.3.0 is the first stable release of the 3.3 line.** It gathers four beta rounds that were never published on their own -- extension hardening, keyboard range selection, background blend modes, and the long-press drag -- into one build.

### What changed

**Added: holding a file or folder starts a drag you can finish in another program.** Press and hold a file or folder for a moment and a real Windows drag begins; carry it to another program and let go. The same gesture still works inside Alpha File Manager, where dropping onto a folder moves the file as before.

**Added: the window no longer comes to the front while you start that drag.** Windows normally brings a window forward the instant you click it, which meant that reaching for a file in a background window immediately covered the program you were about to drop into. Alpha File Manager now stays where it is while you press and hold, so the target stays visible and reachable.

**Added: the program you drag over comes to the front.** While you are carrying the file, whichever application the pointer is over is brought forward for you. Dropping an attachment into a chat in WeChat or DingTalk now shows you the conversation, and you can see where the file is going to land.

**Added: letting go does not take the foreground back.** When the drag finishes, Alpha File Manager leaves the foreground where it is. The program you dropped into stays in front -- you can carry on with it immediately.

**Added: blend modes for the background visual effect.** The effect layer -- the blurred, grained wash that sits behind the app -- can now be combined with the interface using the familiar layer modes: Darken, Multiply, Color Burn, Lighten, Screen, Color Dodge, Linear Dodge (Add), Overlay, Soft Light, Hard Light, Difference, Exclusion, Color and Luminosity. The menu is grouped the way Photoshop groups them, and a mode the WebView cannot actually draw is hidden instead of offered and then ignored.

**Added: blend the background with a fill color instead of the interface.** Every mode except Normal can be told what to mix with. Leave it on Interface and the effect blends with the window underneath, exactly as before. Switch it to Fill color and the effect blends with a color you choose -- eight ready-made swatches, or a custom color of your own.

**Added: hover a mode to see it before you commit to it.** Moving the pointer down the menu previews the mode live on the page behind. Leaving the menu puts your saved mode back, so browsing costs you nothing.

**Added: hold Shift and press an arrow key to select a range.** In a folder, the entry you start from becomes the anchor; every further Shift+arrow extends the selection from that anchor, and Shift+arrow back towards the anchor shrinks it again. A plain arrow key without Shift moves on to the next entry and selects only that one, as it always did.

**Added: the colour picker in Appearance settings is no longer hidden.** Choosing "Blend with fill colour" now always reveals the palette and the custom colour input, instead of only showing them once you had already picked a blending mode. The custom colour that was there is now findable.

**Fixed: an extension download could be aimed at a computer on your own network.** When Alpha File Manager fetches an extension, it now checks the address it actually connects to -- not just the name that was written down. If that address turns out to be on a private network, on this computer, or in a reserved range, the download is refused and the refusal is reported. The check happens at the moment of connecting, so it holds for the first request, for a retry, for a fallback mirror, and for every redirect along the way.

**Fixed: an extension could run a program without having asked permission to.** Whether an extension may run a program is now decided by its own description file, read from disk by the application, before the program is allowed to start. Asking on behalf of a different extension, or asking without asking at all, is refused. The command that renames files in bulk had no such check at all; it does now.

**Fixed: the "sandbox" for extension code was not one.** It ran extension code in the same place as the application and hid a list of names from it, but the code could reach around that list in a single step. It is gone. Extension code already runs somewhere else entirely -- its own worker, or a sandboxed frame -- and that is where the separation genuinely comes from.

**Fixed: a long press could still bring the window to the front after the file list re-sorted.** The gesture was judged by which element the mouse event happened to land on. When the list re-ordered, the browser delivered one more "mouse left" event for an entry that was still under the pointer, and the hold gesture lost its suppression -- the window jumped forward mid-gesture. Whether the pointer is over a draggable entry is now decided by where the pointer actually is, so re-ordering the list no longer changes the answer.

**Fixed: a file on a network drive could be deleted permanently without asking.** The Recycle Bin only exists on a local disk, so a file on a network share or a mapped drive has nowhere to go. Previously the attempt simply failed, and the file was removed for good -- without a word. Alpha File Manager now asks first, and only removes the file permanently if you say yes. Files that can go to the Recycle Bin are unaffected.

**Fixed: the window could come back with its bottom edge off the screen.** The size and position of the window were restored in one step, from a size that may have been recorded while the window was in full screen. The frame is now restored in stages and then fitted to the work area, so it always comes back somewhere you can reach it.

**Fixed: double-clicking the top bar did not maximize the window.** The blank part of the top bar was not a real drag region, so the double-click never reached the window manager. It is now, and the window maximizes and restores on a double-click as you would expect.

**Fixed: the maximize button could leave the window in full screen and maximized at the same time.** The button now leaves full screen before it maximizes, and the top bar stops acting as a drag handle while the window is in full screen, where dragging it means nothing.

### Notes for people upgrading from 3.2.12-beta

**The four beta rounds in between were never published on their own.** If you were on 3.2.12-beta, this release contains everything that was being prepared as 3.2.13, 3.2.14, 3.2.15 and 3.2.16, plus the beta-to-stable step itself. There is nothing to install twice and nothing to do in between.

**Modes that are no longer on the blend menu are migrated, not lost.** Hue and Saturation used to be offered; with a fill colour they flatten the picture to that colour and look the same as Color, and over the interface they are almost invisible, so both have been dropped. If you had one of them saved, it is switched to Color. A mode that was saved but is not on the list at all falls back to Normal.

**Nothing about the background effect changes until you pick a mode.** Blend target and fill colour are new settings that did not exist before, so they start on the interface with a blue fill -- the same picture you saw before. Your existing blur, opacity, noise and background are untouched.

**An extension that runs a program now has to say so.** If an extension used the shell without listing the `shell` permission in its description file, it will be refused until it does. The two extensions bundled with Alpha File Manager do not use the shell and are unaffected.

**An ordinary click still behaves exactly as before.** Clicking a file in a background window still brings the window forward and still gives it keyboard focus -- only the press-and-hold gesture holds the window back. Moving the pointer even a little while you press turns the gesture into an ordinary drag, so nothing changes for people who drag files the way they always have.

## [3.2.16-beta] - October 2026

**Summary:** You can now hold down a file in Alpha File Manager and drag it straight into another program -- WeChat, DingTalk, a browser -- without the window jumping to the front and covering the place you were trying to drop it.

### What changed

**Added: holding a file or folder starts a drag you can finish in another program.** Press and hold a file or folder for a moment and a real Windows drag begins; carry it to another program and let go. The same gesture still works inside Alpha File Manager, where dropping onto a folder moves the file as before.

**Added: the window no longer comes to the front while you start that drag.** Windows normally brings a window forward the instant you click it, which meant that reaching for a file in a background window immediately covered the program you were about to drop into. Alpha File Manager now stays where it is while you press and hold, so the target stays visible and reachable.

**Added: the program you drag over comes to the front.** While you are carrying the file, whichever application the pointer is over is brought forward for you. Dropping an attachment into a chat in WeChat or DingTalk now shows you the conversation, and you can see where the file is going to land.

**Changed: the colour picker in Appearance settings is no longer hidden.** Choosing "Blend with fill colour" now always reveals the palette and the custom colour input, instead of only showing them once you had already picked a blending mode. The custom colour that was there is now findable.

### This is a beta

**An ordinary click still behaves exactly as before.** Clicking a file in a background window still brings the window forward and still gives it keyboard focus -- only the press-and-hold gesture holds the window back.

**A hold has to be a hold.** Moving the pointer even a little while you press turns the gesture into an ordinary drag, so nothing changes for people who drag files the way they always have.

## [3.2.15-beta] - October 2026

**Summary:** The background visual effect can now be blended the way Photoshop blends layers. Pick a mode from a grouped menu, watch it preview while you hover, and choose whether the background mixes with the interface or with a fill color of your own.

### What changed

**Added: blend modes for the background visual effect.** The effect layer -- the blurred, grained wash that sits behind the app -- can now be combined with the interface using the familiar layer modes: Darken, Multiply, Color Burn, Lighten, Screen, Color Dodge, Linear Dodge (Add), Overlay, Soft Light, Hard Light, Difference, Exclusion, Color and Luminosity. The menu is grouped the way Photoshop groups them, and a mode the WebView cannot actually draw is hidden instead of offered and then ignored.

**Added: blend the background with a fill color instead of the interface.** Every mode except Normal can be told what to mix with. Leave it on Interface and the effect blends with the window underneath, exactly as before. Switch it to Fill color and the effect blends with a color you choose -- eight ready-made swatches, or a custom color of your own.

**Added: hover a mode to see it before you commit to it.** Moving the pointer down the menu previews the mode live on the page behind. Leaving the menu puts your saved mode back, so browsing costs you nothing.

### This is a beta

**Modes that are no longer on the menu are migrated, not lost.** Hue and Saturation used to be offered; with a fill color they flatten the picture to that color and look the same as Color, and over the interface they are almost invisible, so both have been dropped. If you had one of them saved, it is switched to Color. A mode that was saved but is not on the list at all falls back to Normal.

**Nothing about the effect changes until you pick a mode.** Blend target and fill color are new settings that did not exist before, so they start on the interface with a blue fill -- the same picture you saw before. Your existing blur, opacity, noise and background are untouched.

## [3.2.14-beta] - October 2026

**Summary:** The file browser can now select a range with the keyboard. A file on a network drive is no longer deleted behind your back when it cannot go to the Recycle Bin. And the window stops losing track of whether it is maximized or in full screen.

### What changed

**Added: hold Shift and press an arrow key to select a range.** In a folder, the entry you start from becomes the anchor; every further Shift+arrow extends the selection from that anchor, and Shift+arrow back towards the anchor shrinks it again. A plain arrow key without Shift moves on to the next entry and selects only that one, as it always did.

**Fixed: a file on a network drive could be deleted permanently without asking.** The Recycle Bin only exists on a local disk, so a file on a network share or a mapped drive has nowhere to go. Previously the attempt simply failed, and the file was removed for good -- without a word. Alpha File Manager now asks first, and only removes the file permanently if you say yes. Files that can go to the Recycle Bin are unaffected.

**Fixed: the window could come back with its bottom edge off the screen.** The size and position of the window were restored in one step, from a size that may have been recorded while the window was in full screen. The frame is now restored in stages and then fitted to the work area, so it always comes back somewhere you can reach it.

**Fixed: double-clicking the top bar did not maximize the window.** The blank part of the top bar was not a real drag region, so the double-click never reached the window manager. It is now, and the window maximizes and restores on a double-click as you would expect.

**Fixed: the maximize button could leave the window in full screen and maximized at the same time.** The button now leaves full screen before it maximizes, and the top bar stops acting as a drag handle while the window is in full screen, where dragging it means nothing.

### This is a beta

**A range selection stays anchored to where it started.** Shift+arrow always extends from the anchor, not from wherever the cursor happens to be -- so a range that grows past the anchor and then shrinks back lands on the same entries it did before. Picking an entry with the mouse and then pressing Shift+arrow starts a new anchor at that entry.

**A network file that cannot be recycled is never removed without a confirmation.** If you decline, the file stays where it is. If you picked a mix -- some that can go to the Recycle Bin and some that cannot -- the ones that can are still trashed, and the confirmation covers only the rest.

## [3.2.13-beta] - October 2026

**Summary:** Extensions are now much harder to steer somewhere they should not reach. A download that turns out to land on a private network is refused, even when it gets there through a redirect. An extension can no longer run a program unless its own description file asked for that. And the "sandbox" that only appeared to contain extension code is gone, because it never really did.

### What changed

**Fixed: an extension download could be aimed at a computer on your own network.** When Alpha File Manager fetches an extension, it now checks the address it actually connects to -- not just the name that was written down. If that address turns out to be on a private network, on this computer, or in a reserved range, the download is refused and the refusal is reported. The check happens at the moment of connecting, so it holds for the first request, for a retry, for a fallback mirror, and for every redirect along the way. Previously only the name was checked, and only at the start, so a name that resolved to an internal address -- or a redirect that pointed somewhere else -- slipped through.

**Fixed: an extension could run a program without having asked permission to.** Whether an extension may run a program is now decided by its own description file, read from disk by the application, before the program is allowed to start. Asking on behalf of a different extension, or asking without asking at all, is refused. The command that renames files in bulk had no such check at all; it does now.

**Fixed: the "sandbox" for extension code was not one.** It ran extension code in the same place as the application and hid a list of names from it, but the code could reach around that list in a single step. It is gone. Extension code already runs somewhere else entirely -- its own worker, or a sandboxed frame -- and that is where the separation genuinely comes from.

**Changed: the extension code check catches two more shapes of escape.** Reaching for `constructor` or `__proto__` through square brackets rather than a dot is now refused as well. The check also keeps the behaviour it already had of ignoring ordinary English in comments, which is what lets a normal extension load in the first place -- and it now catches the `constructor` escape it was supposed to catch but was not, because the text it inspects no longer contained the quoted word it looks for.

**Added: the extension lifecycle is covered by tests.** Installing, activating, tearing down, and the permission checks around them now have regression tests that run on every build, so a change that quietly loosens one of them turns the build red instead of shipping.

### This is a beta

**An extension that runs a program now has to say so.** If an extension used the shell without listing the `shell` permission in its description file, it will be refused until it does. The two extensions bundled with Alpha File Manager do not use the shell and are unaffected.

**A download that is redirected has to land somewhere public.** An extension hosted on a service that redirects elsewhere is fine as long as that destination is an ordinary public address. A redirect into a private network is refused, and the refusal is reported rather than tried again.

## [3.2.12-beta] - October 2026

**Summary:** Remote directories can now be written to, not just read. A folder can be created on the server, and a remote file or folder can be renamed in place. "New file" stays out of a remote folder entirely -- and the shortcut that used to open it anyway now says so, instead of letting you fill in a form that could never work.

### What changed

**Added: folders can be created on a remote server.** "New folder" and its shortcut now work in a remote pane as well as a local one, and the new folder shows up in the list as soon as the server confirms it. If the server refuses -- the account cannot write there, or something of that name is already there -- the refusal is reported as it is, and the dialog stays open so the name can be corrected.

**Added: remote files and folders can be renamed.** Select a remote entry and press F2, or use "Rename" in the right-click menu, and the name becomes editable. The new name applies **within the same folder**; moving an entry to another folder is a different thing and is not part of this. SFTP renames with the standard SSH rename, which fails when the target name is already taken rather than quietly replacing what was there; FTP and FTPS rename over the control connection. A renamed directory keeps its contents.

**Fixed: "New file" could still be reached in a remote folder.** Every visible entry for it is hidden in a remote folder -- the toolbar's "+", the right-click "New" submenu, and the "⋯" menu -- but the keyboard shortcut went straight past all of them, so a remote pane still opened a "New file" dialog -- one that could not possibly succeed, because creating an empty file on a remote server is not something these protocols can do. Nothing looked wrong until the form was filled in and "Create" pressed, which is a bad way to find out. The shortcut now says straight away that remote folders do not support it, and no dialog opens at all.

### This is a beta

**A remote write that loses its connection is not repeated.** If the connection drops while a folder is being created or a name is being changed, the operation fails and is reported. It is not retried on a fresh connection, because a retry cannot tell "the server never got it" from "the server did it and the answer was lost" -- and creating a second folder under the same name, or renaming something twice, is worse than an error message.

**Renaming stays inside one folder.** A remote entry can be given a new name, but not moved elsewhere. That is a separate operation with rules of its own, and it is not here yet.

**Creating an empty file on a remote server is never going to happen.** SFTP has no `CREATE`, and FTP's `STOR` needs a local file to send. This is a decision rather than a gap, and the entry is gone from a remote folder for good.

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

## [3.2.1-beta] - October 2026

**Summary:** Alpha File Manager can now be driven by AI assistants. Turn on the built-in MCP server in Settings → Experimental, pick a permission level, and assistants such as Claude Code or Minimax Code can read your drives, browse folders, and search files through a standard interface. This beta ships six read-only tools; nothing can be moved, renamed, or deleted.

### Connecting an AI assistant

The server listens on this computer only (127.0.0.1), on a port picked automatically when it starts. Settings → Experimental → MCP server shows the exact address and a ready-to-paste configuration snippet for each assistant, so there is nothing to type by hand.

Three safeguards are on by default and are not optional:

- **Bound to localhost.** Other devices on your network cannot reach it, even if they know the address.
- **A random access key.** A fresh four-part key is generated the first time you turn the server on. Requests without it are turned away.
- **Web requests from unknown sites are refused.** Only addresses served from this computer are accepted.

### Permission levels

Four levels, switchable at any time — a change takes effect on the very next tool call, without reconnecting:

| Level | What an assistant can do |
| --- | --- |
| Off (default) | Nothing. The server does not start at all. |
| Read-only | The six tools listed below. |
| Writable | Reserved for a later release. |
| Ask every time | Each call raises a confirmation in the app before it runs. |

### The six tools

- **List drives** — every drive on this computer, with names and free space.
- **List removable devices** — USB drives and network shares that can be connected or disconnected.
- **List a folder** — the contents of any folder you name. Large folders are cut off and say so.
- **Search files** — by name, across the indexed drive or inside one folder, with the same options as the search box in the app.
- **Folder size** — how much space a folder and its subfolders use, with the slowest case capped at two minutes.
- **Favorites** — the categories and paths you have starred in the app.

### Recording what was asked

Every call is written to a plain-text log next to the app's settings, including which tool, when, and whether it was allowed or turned down. Open it with any text editor if you want to review what an assistant has been doing.

### One click per assistant

Hand-copying a JSON snippet into someone else's config file is where this usually
goes wrong — a missing comma and the assistant simply reports "no servers
configured". Settings → Experimental → MCP server now lists the assistants it can
find on this computer — Codex, Cursor, Claude Code, Claude Desktop, OpenClaw,
Minimax Code — names **which file each one reads**, and writes the entry for you.
The same screen removes it again, so undoing it does not mean hunting for the line
you added.

Three rules the writing obeys, because this is your configuration file:

- **It only ever merges.** The file is parsed, exactly one entry is added or
  removed, and it is written back. Anything else in the file — including the
  comments in Codex's `config.toml` — is left as it was.
- **It refuses to write if it cannot read the file.** A config that fails to parse
  is left untouched and reported, rather than replaced with something that looks
  right and is not.
- **It backs the file up first,** as `<that file>.alpha-mcp.bak`, every time.

An entry does not take effect until the assistant restarts, so the panel keeps a
notice on screen naming the file that changed and the backup that was taken.

### This is a beta

Only read operations are available. Anything that could change or remove your files is deliberately absent. The permission model and the configuration panel may still change before the final release, and the interface text may not be final in every language yet.

## [3.1.3] - October 2026

**Summary:** Directory search had two defects that made recursion look unimplemented; both are fixed. Search options now sit where you can watch results change, split view keeps directories on the left, and default search depth moves to 9 levels.

### Directory search: recursion genuinely was not working

The most important fix here, caused by **two independent problems** stacked on top of each other — fixing only one of them would still leave most directories unable to reach deep files.

- **The traversal cap counted the wrong thing.** The recursive walk had a "stop once we have seen enough" limit, but it counted **entries scanned**, not entries matched, and the limit was 20× the result limit (50 × 20 = 1000 by default). In a photo directory with 43,167 entries the walk therefore stopped at entry 1000 — indistinguishable from "current layer only". It now stops on match count, with the scan-volume safety valve widened separately, so the two no longer constrain each other.
- **Short queries were discarded by the score threshold.** After a filename substring matched, a score gate still applied, and three-character queries demanded 0.9: searching `095` against `20251009_0095_27.jpg` scores only 0.82, so it was **thrown away on the spot**. This was independent of directory size — small directories failed the same way. The score now only ranks results; it no longer gates them.

The previous release note claiming "directory search is now recursive" was therefore **not true at the time**. If you ran into "searching the current directory can't find files in subdirectories", this release is the fix for exactly that.

### Search options moved above the results

Show files / show directories / exact match / typo tolerance / result limit used to live in a button plus popover inside the filter box — but the point of adjusting options is to **watch the results change**, and hiding them behind a popover means opening and closing a floating layer on every adjustment. They are now permanently visible above the search results, so ticking one box updates the list below in view. They are not rendered when you are not searching, so they take up no room.

**Typo tolerance now actually does something** rather than being decoration: the recursive scan also computes a similarity score when the substring misses. With it off, a misspelled query still finds nothing; with it on, it matches — both directions are covered by tests.

Directory search and global search now **use the same set of options**, instead of each behaving its own way.

### Split view after search: directories on the left, search on the right

Opening global search previously pushed the search UI to the left and shoved directories to the right. It is now the other way round: **the left pane keeps the directory view and the right pane switches to search**, matching the "open containing directory" layout. In single-pane mode there is no left/right split, so nothing changes there.

### Default search depth 7 → 9 levels

Existing installations are migrated to 9 as well — changing only the default has no effect on people who already have 7 written in their local settings. **A depth you set yourself is never overwritten.**

### Right-click "Add to favorites" now asks for a category

Right-clicking a file or folder to favorite it now lets you pick a category first: an existing one, or one you create on the spot. **There is no text field** — just a choice. A new name that collides with an existing category lands in "Uncategorized" instead of interrupting the operation, and entries that are already favorited are skipped rather than asked again.

---

This release is search fixes and interaction polish: no new settings, nothing breaking.

## [3.1.2] - October 2026

**Summary:** Stops rows and cards growing for content that has no thumbnail, centres the list columns vertically, and delivers the folder tree, sidebar and favourites work.

### Rows And Cards Stop Growing For Content Without A Thumbnail

Changing the thumbnail size used to make every row taller, including rows that hold no thumbnail at all, so the extra height was pure whitespace.

- **Grid**: directory cards and non-media file cards now keep a **fixed height** across all four sizes. Non-media cards still change width, which decides how many fit per row;
- **List**: directory rows and non-media file rows likewise keep a fixed height, the default one. **Image and video rows still scale** with the setting, so thumbnails are never cropped;
- The **small** step moved up a notch so card content is no longer clipped.

All four steps now read their pixel and height values from **one table**, so the virtual scroller, the CSS variables and the rendered cards can no longer disagree with each other.

### List Columns Are Vertically Centred

**Item, Modified, Created, Type and Link status** were pinned to the top of the row while Name, Size, Tags and Link count sat centred. All of them are centred now.

This also fixed a stylesheet rule that **had never matched**: the link-status column's class name was spelled differently in the component and in the CSS, so that column was receiving no styling at all.

### Folder Tree, Sidebar And Favourites

- **The folder tree scrolls properly.** It used to overflow the panel with no way to scroll, hiding the last folders;
- **The sidebar panel groups things** — Frequent and History get their own sections, the redundant headings are gone, and clicking a section title jumps to the dashboard. Favourites and Tagged default to expanded, Frequent and History to collapsed;
- **Dashboard favourites are grouped by category and can be edited**, and the favourites area distinguishes categories, directories and files by icon. The sidebar mirrors the grouping.

### Open Containing Directory Splits The Window

Right-clicking a search result and choosing *Open containing directory in Alpha* used to open a new tab. It now splits the window: **the containing folder on the left, the search results on the right**, with the results list preserved.

### Fixed

- **A newly created favourite category no longer disappears after a restart.** The new top-level field was silently dropped by a field allow-list — the UI looked correct and the data was simply gone;
- **The home button opens This PC** instead of the user folder;
- **Search inside a folder now recurses** into subfolders;
- **Box selection follows the grid column width** at every thumbnail size;
- The settings **external-links menu is branded**, and the dead Discussions entry is removed.

## [3.1.1] - October 2026

**Summary:** Makes path following work when uploading a file, not just when saving one, stops dialogs from flickering, and fixes upgrades dying halfway through.

### Path Following Now Works When Uploading

With the Focus Sync extension enabled, a file dialog follows the folder you are browsing in Sigma FM. Until now that worked for **download and Save As** dialogs only. The picker a browser opens when you **upload** a file never moved.

Those two are not the same control. Edge and Chrome draw their Save As dialog themselves, but when they need you to pick an existing file they hand the job to Windows, which draws a different one. Both report themselves as the same kind of window, so the extension could not tell them apart and skipped the navigation step on the Windows-drawn ones. That step now runs on every dialog.

The path is also never written into the **file name** box any more. If the dialog has not put the keyboard into its address bar, the extension gives up instead of typing the path into the field where you are naming your file.

### Dialogs Stopped Flickering

A dialog could flash and re-sort dozens of times in a single minute. The extension was reading the name of the **first file in the list** instead of the folder the dialog was showing, so it believed the folder had changed and wrote the same path again, and again. One dialog went from 205 reads over four and a half minutes to a single read.

### Upgrades No Longer Die Halfway

Installing over an existing copy could stop part-way through with no error shown. The installer's own cleanup step was killing the installer itself. This is fixed, and an upgrade now runs to completion.

## [3.1.0] - October 2026

**Summary:** Makes the folder tree, the layout switch and thumbnail sizes behave the way people expect, and fixes the Focus Sync extension being unable to start at all.

### Folder Tree Context Menu

Right-clicking any node in the folder tree -- a drive, a folder or a file -- now offers six actions.

- **Copy / Cut / Paste / Rename**: all four work on the node you right-clicked. Previously the clipboard commands were wired to the wrong signatures, so they appeared in the menu but did nothing, and the interface showed the raw translation key instead of the action name;
- **Open containing folder**: reveals the file in Windows Explorer;
- **Properties**: opens the Windows property sheet for that node.

### Layout Is Per Folder

The layout switch moved from the window toolbar to the tab toolbar, next to the refresh button.

- **It now applies to the current folder only**, not globally. Two folders in two tabs can each keep their own layout, and switching tabs no longer resets the other tab's view;
- **Still reachable from the collapsed toolbar** via the overflow menu, for narrow windows;
- **Global scope moved to the settings page**, under the file view section, for anyone who does want one layout everywhere.

### Four Thumbnail Sizes

Thumbnail size is now selectable with four steps: **small 24 / medium 32 / large 48 / extra large 54 pixels**.

- Reachable from the tab toolbar, and from *View > File thumbnails > Thumbnail size* in the main menu;
- **The row height follows the thumbnail**, so a larger thumbnail no longer shifts the row out of alignment;
- Thumbnails are only generated once a file scrolls into the visible area, and a directory with 1000 images loads about 30 on the first screen and fills in the rest as you scroll.

### Drives Show Free Space

Under *Locations*, the drive row no longer shows only the entry count. It now shows `147.1 GB / 931.3 GB` -- free space and total capacity in one glance.

### Home And Settings

- **The home page title moved out of the theme image** and is now large enough to read, and clicking the theme image itself opens background management;
- **The settings page now links the official site and the source repository**, and the top of the page was rewritten: this build is *Alpha File Manager*, a file manager built on Sigma File Manager, not a generic one.

### Fixed

- **Focus Sync no longer gives up after a single rejected write.** Previously the sidecar marked a dialog as "already written" even when the write had been refused, so its own retry channel was permanently disabled and the dialog stayed out of sync until you closed and reopened it. A refused write is now treated as a refusal, and a failed write is never recorded as a success;
- **The Focus Sync extension can now load at all.** The extension code scanner treated a `self` occurrence inside an English *comment* as a direct `self` access, so the whole extension was rejected before its worker was created -- which made path sync look entirely broken. The scanner now strips comments, strings, template literals and regular expressions, and only inspects executable code;
- **Fixed Copy/Cut in the folder tree context menu**, which raised a signature error and never applied;
- **Fixed: installing over an existing version no longer kills the installer.** When an upgrade ran the previous version's uninstaller, that uninstaller's process-kill step treated the installer itself as a leftover process and terminated it mid-install. The install then failed with no readable error. Any process named `*setup.exe` or `uninstall.exe` is now excluded from that kill, regardless of where it sits in the process tree, while the application itself is still terminated so its executable is not held open;
- **The update dialog now matches the installed version.** `CHANGELOG.md` had not been updated since 2.2.0, so every release from 3.0.0 onward silently displayed the oldest entry in the file. The lookup now falls back to the English entry when a translation predates the running version, and a `verify-changelog` check fails the build if the changelog does not cover the current version;
- The settings intro text now uses the wording you supplied instead of the upstream placeholder.

## [3.0.2] - October 2026

**Summary:** Thumbnails reach the list view, the layout switch becomes a toolbar button, and thumbnail cache storage becomes visible and clearable.

### Thumbnails In The List View

- **Images and videos now show a thumbnail directly in the list view**, instead of only being visible in the grid view. Folders, documents and PDFs keep their type icons, so the row height stays stable and the list does not shift when thumbnails change. Thumbnails are generated only once a file scrolls into the visible area;
- The switch lives under *View > File thumbnails* in the main menu, and in *Appearance > File view* on the settings page.

### Layout Switch In The Toolbar

The layout switch moved out of the gear menu into the toolbar, next to the refresh button: icon+text tells you where you are, and icons only stay as a tooltip and as a success signal for "you clicked me to go somewhere".

- **Layout is per folder.** The switch applies to the current folder, not globally, so the same folder can look different in two tabs. The global option is available under *Appearance*;
- The switch is still in the gear menu for *only this folder*, and also reachable from the toolbar button when the toolbar is collapsed.

### Thumbnail Cache Is Visible And Clearable

- *Settings > Data storage > Thumbnail cache* now shows how many files the cache holds and how much space it uses, plus a one-click clear button. Image and video thumbnails share one cache directory, and after clearing they are regenerated on the next browse.

### Also Adjusted

- **Folders show by default.** The folder toggle existed but defaulted to off; it now defaults to on since the release, and can still be turned off under *Appearance > File thumbnails*;
- **Files sort before folders.** The *Folders first* option moved from the sort settings into the *View > File thumbnails* menu and now sits at the top of the list view's context menu, so it is easier to reach.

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

**Summary:** System clipboard integration with other apps, box selection, linked split view, link handling, password-protected ZIP archives, native Properties on Windows, extension API expansions, Hebrew language support, and navigator polish.

- [New Features](#new-features)
  - [System Clipboard Integration](#system-clipboard-integration)
  - [Box Selection](#box-selection)
  - [Linked Split View](#linked-split-view)
  - [Link Handling](#link-handling)
  - [Native Properties Window](#native-properties-window)
  - [List View Column Resizing And Reordering](#list-view-column-resizing-and-reordering)
  - [Root Locations Address](#root-locations-address)
- [Extensions](#extensions)
  - [Extension APIs And Views](#extension-apis-and-views)
- [New Settings](#new-settings)
- [New Shortcuts](#new-shortcuts)
- [New Languages](#new-languages)
- [UX Improvements](#ux-improvements)
  - [Archive Extraction](#archive-extraction)
  - [Grid Sorting](#grid-sorting)
  - [Shell Extensions](#shell-extensions)
  - [Session Memory](#session-memory)
  - [Navigator Performance](#navigator-performance)
  - [Home Page And Context Menus](#home-page-and-context-menus)
- [UI Improvements](#ui-improvements)
- [Bug Fixes](#bug-fixes)

### New Features

#### System Clipboard Integration

Copy and paste files, folders, and images between Sigma File Manager and other apps through the system clipboard.

- **Cross-app file transfer**: copy or cut items in SFM and paste them into apps like File Explorer, or paste paths and files copied from other apps into the navigator with `Ctrl+V`;
- **Image paste**: paste images copied from browsers and other apps directly into a folder;
- **Conflict dialogs**: when pasted items already exist, choose `Rename` or `Merge`, and resolve individual file conflicts with Replace, Skip, Keep both, or Apply to all;
- **Clipboard toolbar**: optional toolbar preview for images and file paths copied in other apps;

Toolbar visibility can be controlled in `Settings > UI appearance > Clipboard`. Paste with `Ctrl+V` still works when the toolbar is hidden.

![system-clipboard](./public/changelog/assets/2.2.0/system-clipboard.webp)

#### Box Selection

Drag on empty space in the navigator to select multiple items with a selection box.

- **Modifiers**: hold `Ctrl` or `Shift` to add to the current selection; hold `Alt` to invert;
- **Easier targeting**: optionally increase list padding and grid gaps for more room to start a drag;

Enable in `Settings > General > File view > Enable box selection`.

![box-selection](./public/changelog/assets/2.2.0/box-selection.webp)

#### Linked Split View

New `Linked` split view mode for a simpler column-style workflow: clicking a folder in the first pane shows that folder's contents in the second pane.

The existing independent `Split` mode is unchanged. Choose the mode from the navigator options menu under `Split view mode`, or toggle split view with `Ctrl+S`.

The info panel icon was also updated so it is easier to tell apart from the split view icon.

![linked-split-view](./public/changelog/assets/2.2.0/linked-split-view.webp)

#### Link Handling

Create and inspect filesystem links from the navigator.

- **Create link**: create symbolic links, shortcuts, hard links, and junctions from the context menu (`Create link`);
- **Link columns**: optional list columns for Kind, Links, Link target, and Link status (`Valid`, `Broken`, `Unknown`, `Unsupported`);
- **Open behavior**: directory shortcuts and symlink folders navigate to their targets; other link targets open with the default app;

![link-handling](./public/changelog/assets/2.2.0/link-handling.webp)

#### Native Properties Window

On Windows, open the native system Properties dialog for selected items from the context menu, actions menu, `Alt+Enter`, or `Alt` + double-click.

![native-properties](./public/changelog/assets/2.2.0/native-properties.webp)

#### List View Column Resizing And Reordering

List view columns can be resized and reordered to match how you work.

- **Resize**: drag column edges to change widths;
- **Reorder and visibility**: manage order and visibility from the list header `Columns` popover;
- **Width options**: `Fill available width` and `Set minimum widths`;

![list-column-resize](./public/changelog/assets/2.2.0/list-column-resize.webp)

#### Root Locations Address

A root `Locations` address lists drives and virtual locations for faster switching.

- **Address bar**: go up from a drive root or open `Locations` from the address bar / address editor;
- **Favorites and tags**: Locations can be added to favorites and tagged like other directories;
- **Split view**: especially useful for switching drives between panes without leaving the navigator;

![root-locations-address](./public/changelog/assets/2.2.0/root-locations-address.webp)

### Extensions

#### Extension APIs And Views

Extensions gain more host capabilities and UI building blocks.

- **Local binaries**: configure extension dependencies with auto setup or manually chosen local binaries (`Extensions > Dependencies`);
- **HTTP requests**: extensions can make HTTP requests to hosts allowed by their manifest;
- **View control**: extensions can apply navigator layout and sorting preferences (with the view permission);
- **Clipboard API**: extensions can read and write the clipboard (with permission);
- **List-detail view**: new extension UI pattern with a searchable list and a detail pane;

![extension-local-binaries](./public/changelog/assets/2.2.0/extension-local-binaries.webp)

![extension-dependency-config](./public/changelog/assets/2.2.0/extension-dependency-config.webp)

![extension-list-detail](./public/changelog/assets/2.2.0/extension-list-detail.webp)

![extension-http-api](./public/changelog/assets/2.2.0/extension-http-api.webp)

### New Settings

- **Enable box selection**: drag empty space to multi-select;
  `Settings > General > File view > Enable box selection`
- **Increase file view gaps**: add list padding and larger grid gaps for easier targeting;
  `Settings > General > File view > Increase file view gaps`
- **Keep Quick View window in memory**: keep Quick View loaded so it opens instantly (uses about 200 MB);
  `Settings > General > Performance > Keep Quick View window in memory`
- **Keep Print window in memory**: keep the Print window loaded so it opens instantly (uses about 200 MB);
  `Settings > General > Performance > Keep Print window in memory`
- **Clipboard toolbar for external images**: show the clipboard toolbar for images copied in other apps;
  `Settings > UI appearance > Clipboard`
- **Clipboard toolbar for external paths**: show the clipboard toolbar for file paths copied in other apps;
  `Settings > UI appearance > Clipboard`
- **Dynamic info panel size**: let the info panel size adapt, or turn this off by resizing manually;
  `Settings > UI appearance > Info panel > Dynamic info panel size`
- **Show full-size image in info panel preview**: show full-resolution images in the info panel;
  `Settings > UI appearance > Info panel > Show full-size image in info panel preview`
- **Mute video preview by default**: mute info panel video previews while browsing;
  `Settings > UI appearance > Info panel > Mute video preview by default`
- **Automatically play video previews**: autoplay videos in the info panel when selected;
  `Settings > UI appearance > Info panel > Automatically play video previews`

### New Shortcuts

- **Native Properties** (`Alt+Enter`): open the native Properties window for selected items on Windows;

### New Languages

- **Hebrew** (`עברית`): full translation with right-to-left layout support (`Settings > General > Language`);

### UX Improvements

#### Archive Extraction

ZIP extraction now supports encrypted archives and non-UTF-8 file names.

- **Password-protected ZIP**: enter an archive password when extraction requires it;
- **File name encoding**: choose encoding in `Archive extraction options`, with auto-detect preferred and grouped regional encodings as fallbacks;

![archive-extraction-options](./public/changelog/assets/2.2.0/archive-extraction-options.webp)

![archive-extraction-encoding](./public/changelog/assets/2.2.0/archive-extraction-encoding.webp)

#### Grid Sorting

Grid layout now has its own sort controls in the navigator options menu.

- **Sort by**: Name, Items, Size, Modified, Created, Tags, Kind, Links, and Link status;
- **Direction**: ascending or descending, stored separately from list-view sorting;

![grid-sorting](./public/changelog/assets/2.2.0/grid-sorting.webp)

#### Shell Extensions

The context menu can load modern shell extension actions registered by other apps under `Shell extensions`.

![shell-extensions](./public/changelog/assets/2.2.0/shell-extensions.webp)

#### Session Memory

Scroll positions and active tabs are restored when you switch away from a page or pane and come back during the same session.

#### Navigator Performance

Browsing large folders and media is faster and uses less memory.

- **Cold loading**: faster first load when opening directories;
- **Icon loading**: custom and system icons appear with less delay;
- **List scrolling**: smoother list scrolling in large directories;
- **Media previews**: image, GIF, and video previews are more responsive and use less memory;
- **Indexing**: more stable global search indexing;

#### Home Page And Context Menus

- **Disconnect**: disconnect network or removable mounts from the context menu when supported;
- **Close all duplicates**: tab menu `Close all duplicates` now closes every duplicate path in the workspace, not only duplicates of the current tab;
- **Right-click clear**: right-clicking empty navigator background clears the current selection before opening the background menu;
- **Home actions**: home page context menus close after action clicks, `Open in new tab` opens the navigator, and new tabs scroll into view;
- **Window drag region**: on Linux-style title bars, the drag region extends across toolbar buttons for easier window moving;

![window-drag-region](./public/changelog/assets/2.2.0/window-drag-region.webp)

### UI Improvements

- **Active pane indicator**: clearer active pane marker in the status bar when split view is on;
- **Resizable info panel**: drag to resize the info panel width and the preview/details split;
- **Compact info panel**: denser property layout in the info panel;
- **Context menu actions**: `Edit card` is shown as an action button, with smaller action buttons overall;
- **Navigator styling**: improved adaptive layout, tab active-state styles in split view, and command palette extension view design;
- **RTL layout**: cleaner alignment for right-to-left languages;

![resizable-info-panel](./public/changelog/assets/2.2.0/resizable-info-panel.webp)

![compact-info-panel](./public/changelog/assets/2.2.0/compact-info-panel.webp)

### Bug Fixes

- **Type-to-search**: fixed quick search not activating on non-Latin keyboard layouts;
- **Directory loading**: fixed entries reordering after a directory finishes loading;
- **Custom icons**: fixed custom icons loading with a noticeable delay;
- **Grid cards**: fixed grid layout cards changing size while loading;
- **Grid scrollbar**: fixed the grid scrollbar hiding behind sticky headers;
- **Quick selection**: fixed quick file selection sometimes opening the file;
- **Terminal shortcut**: fixed `Alt+T` opening a terminal for the current directory instead of the selected entry;
- **Open files**: fixed opened files launching from the wrong working directory;
- **SMB shares**: fixed inability to open files on SMB shares;
- **WSL paths**: fixed WSL host UNC path handling on Windows, including `//wsl.localhost` as a virtual distro list;
- **Default file manager**: kept the setting available for direct Windows installations; the Microsoft Store version now shows it as unavailable;
- **AppImage (Linux)**: fixed `Could not create default EGL display: EGL_BAD_PARAMETER`;
- **Extension install (Linux)**: fixed install failures for multi-file dist extensions;
- **Extension details**: fixed overview page alignment styles;
- **Device wake**: fixed the app getting stuck in a loading state after device wake-up;
- **Update notifications**: fixed update notifications appearing for unreleased versions;
- **RTL**: fixed right-to-left layout issues;
- **Translations**: fixed missing and incorrect translation strings;

---

## [2.1.0] - May 2026

**Summary:** Navigator performance improvements, generated thumbnails, extension themes, printing, file previews, new shortcuts, address editor improvements, status center redesign, and tab/navigation polish.

- [New Features](#new-features)
  - [Printing](#printing)
  - [File Drop To Tabs](#file-drop-to-tabs)
  - [File Preview In Info Panel](#file-preview-in-info-panel)
  - [Navigator List Columns](#navigator-list-columns)
- [Extensions](#extensions)
  - [App Themes From Extensions](#app-themes-from-extensions)
  - [Icon Themes From Extensions](#icon-themes-from-extensions)
- [New Settings](#new-settings)
- [New Shortcuts](#new-shortcuts)
- [UX Improvements](#ux-improvements)
  - [Large Directory Performance](#large-directory-performance)
  - [Quick Search](#quick-search)
  - [Address Editor](#address-editor)
  - [Status Center](#status-center)
  - [Navigation And Tabs](#navigation-and-tabs)
  - [Shortcut Management](#shortcut-management)
- [UI Improvements](#ui-improvements)
- [Bug Fixes](#bug-fixes)

### New Features

#### Printing

Print selected files directly from the navigator using the context menu, actions menu, or `Ctrl+O`.

- **Supported formats**: images, PDF, text formats;
- **Quick exit**: close the print view with `Escape`;

![printing](./public/changelog/assets/2.1.0/printing.webp)

#### File Drop To Tabs

Drag files or directories onto tabs to move or copy them into another tab's directory.

- **Drop target tabs**: tabs become drop targets while dragging files in the navigator;
- **Hover activation**: hovering over a tab while dragging can switch to that tab before dropping;
- **Split tabs**: directory tab groups keep their normal drop behavior while preserving split-view tab structure;

![file-drop-to-tabs](./public/changelog/assets/2.1.0/file-drop-to-tabs.webp)

#### File Preview In Info Panel

The info panel can now preview all Quick View-supported file types, not just images and videos.

- **Media previews**: images use generated thumbnails, videos and audio include native controls, and PDFs render inline;
- **Text previews**: text files show a compact decoded preview with a safe size limit;
- **Fallbacks**: unsupported files and folders keep simple icon placeholders;

![info-panel-file-preview](./public/changelog/assets/2.1.0/info-panel-file-preview.webp)

#### Navigator List Columns

List view has more optional columns and better inline metadata control.

- **Created column**: show and sort by creation date;
- **Tags column**: show tags directly in list view and add, remove, or edit tags from the column;

![navigator-list-columns](./public/changelog/assets/2.1.0/navigator-list-columns.webp)

### Extensions

#### App Themes From Extensions

Extensions can now contribute full app color themes. Installed theme extensions appear in the theme selector.

#### Icon Themes From Extensions

Extensions can now contribute navigator icon themes for folders and files.

- **Separate choices**: choose folder and file icon themes independently in `Settings > UI appearance > Icon Theme`;
- **Built-in and extension themes**: use the built-in default/system icon themes or any enabled extension-provided theme;
- **Theme matching**: contributed themes can define icons by file extension, file name, folder name, and expanded folder state;

### New Settings

- **Bold active tab text**: make the active tab title bold (`Settings > Tabs > Tab appearance > Bold active tab text`);

![bold-active-tab-text-setting](./public/changelog/assets/2.1.0/bold-active-tab-text-setting.webp)

### New Shortcuts

- **Toggle split view** (`Ctrl+S`): show or hide split view in the navigator;
- **Restore closed tab** (`Ctrl+Shift+T`): restore the most recently closed tab group;
- **Create file / directory** (`Ctrl+Shift+M` / `Ctrl+Shift+N`): create a new file or directory in the current directory;
- **Print selected file** (`Ctrl+O`): print the selected file;
- **Open copied path** (`Ctrl+Shift+V`): open a valid path from the clipboard;
- **Switch pages** (`Alt+1` - `Alt+5`): switch between Home, Navigator, Dashboard, Settings, and Extensions;
- **Navigate directory history** (`Alt+Left` / `Alt+Right`): go back or forward in navigator history;
- **Navigate to parent directory** (`Alt+Up`): go to the parent directory;
- **Mouse history buttons** (`Mouse Button 4` / `Mouse Button 5`): navigate back and forward with mouse side buttons;

![create-file-directory-shortcuts](./public/changelog/assets/2.1.0/create-file-directory-shortcuts.webp)

![navigator-shortcuts](./public/changelog/assets/2.1.0/navigator-shortcuts.webp)

### UX Improvements

#### Large Directory Performance

Navigation, quick search, and media-heavy folders are more responsive and use less memory.

- **Generated thumbnails**: image and video thumbnails are generated at smaller sizes instead of loading full media into every file card;
- **Progressive images**: grid image cards can show a blurred low-resolution thumbnail before the final thumbnail is ready;
- **Thumbnail cancellation**: thumbnail generation can be cancelled when the folder or visible entries change;
- **Rendering performance**: large directory entries use more efficient rendering and Quick View uses generated thumbnails with a virtual list;

![low-res-image-thumbnail-preview](./public/changelog/assets/2.1.0/low-res-image-thumbnail-preview.webp)

#### Quick Search

Quick search now has 2 modes: passive and active:

- **Passive mode**: acitvates automatically when you start typing. It filters entries without focusing search input and doesn't prevent navigation. 
- **Active mode**: activates with `Ctrl+F`. It focuses search input and prevents navigation but allows more fine-grained control over entered query.

Other changes:

- **Type to filter**: typing alphanumeric keys now always starts quick search (passive mode) in the active pane;
- **Keyboard navigation**: the first matching item is auto-selected;
- **Popover design**: the quick search popover is more compact and avoids covering directory items;

![quick-search](./public/changelog/assets/2.1.0/quick-search.webp)

#### Address Editor

The address editor can now be used as a broader path launcher.

- **Files and directories**: open files as well as directories from the address editor;
- **Frequent paths**: switch to a mode focused on quickly opening frequently used paths;
- **Suggestions**: browse directory entries, exact matches, recent paths, tagged items, user folders, and system drives;
- **Keyboard actions**: navigate backward, forward, upward, and reveal an entry in its parent directory from the editor;

![address-editor](./public/changelog/assets/2.1.0/address-editor.webp)

#### Status Center

The status center is now a compact toolbar widget with clearer operation groups.

- **Active count**: the toolbar button expands into a pill that shows active operation count;
- **Operation groups**: active and completed operations are separated, with completed operations in a collapsible section;
- **Cancel all**: cancel active operations in parallel from the section header;
- **Job cards**: operation cards show clearer type and status labels such as `Copy | Success` or `Archive | Error`;
- **Clipboard recovery**: paste clears the clipboard as soon as a job is queued and restores it if the job fails;

![status-center](./public/changelog/assets/2.1.0/status-center.webp)

#### Navigation And Tabs

Navigator movement and tab behavior are more predictable.

- **Sidebar drives**: clicking a drive in the navigation sidebar opens it in the current tab;
- **Current directory**: the current address part is more pronounced, and its context menu opens from right click on the last address part;
- **Closed tabs**: restored tabs return to their previous position, preserve renamed paths, and redirect deleted paths to home;
- **Responsive layout**: toolbar navigation buttons collapse earlier, split-view address bars move to a second row in very narrow panes, and compact tabs keep consistent height;

![nav-sidebar-drive-current-tab](./public/changelog/assets/2.1.0/nav-sidebar-drive-current-tab.webp)

![current-directory-address-bar](./public/changelog/assets/2.1.0/current-directory-address-bar.webp)

#### Shortcut Management

Shortcut editing now handles conflicts and customization more clearly.

- **Multiple bindings**: assign multiple shortcuts to one action;
- **Unassigned shortcuts**: unassign shortcuts;
- **Conflict replacement**: replace a conflicting shortcut directly from the conflict prompt;
- **Shortcut list menu**: manage shortcuts from a context menu in the shortcuts list;

![shortcut-editor](./public/changelog/assets/2.1.0/shortcut-editor.webp)

#### Drag-and-drop

Allow to start outbound drag by switching apps. Now files can be dragged out with Alt+Tab (not only by cursor leaving window);

### UI Improvements

- **Selection ring**: improved navigator selection ring opacity, offset, pane-header styling, and keyboard focus behavior;
- **Tab bar**: improved tab bar styles and active tab readability;
- **Theme selection**: improved theme selection design;
- **Quick access**: refined quick access panel styling;
- **Splash screen**: added an app splash screen during startup;
- **Popover visibility**: improved visibility for translucent popover elements;
- **Tooltips**: added tooltips to more toolbar buttons;
- **Translations**: improved Japanese and Vietnamese language strings and cleaned up locale structure;

![selection-ring](./public/changelog/assets/2.1.0/selection-ring.webp)

![tab-bar-styles](./public/changelog/assets/2.1.0/tab-bar-styles.webp)

![narrow-window-layout](./public/changelog/assets/2.1.0/narrow-window-layout.webp)

### Bug Fixes

- **Mapped drives**: fixed mapped network drive dnd out is not working;
- **Keyboard scrolling**: fixed the issue with the first row hiding behind the sticky header;
- **Startup freeze**: fixed rare multi-minute startup freezes on Windows caused by slow synchronous system calls during startup and update checks;
- **Archive extraction**: preserved Unix file modes when extracting archives;
- **Extension HTTP**: restored permanent non-2xx response handling and made retry waits cancellable;
- **Command palette**: fixed the command palette toolbar button when its shortcut is customized;
- **Grid range selection**: fixed range selection in grid view selecting entries outside its scope;
- **Context menus**: fixed selected-item and current-directory context menus staying open after action clicks;
- **Shortcut registration**: fixed shortcut registration errors after window reload;
- **Theme application**: fixed selected themes not applying in all windows;
- **macOS moves**: fixed cross-volume move handling on macOS and enabled bundle targets;
- **Default file manager**: made Windows default file manager registry restore safer when enabling fails or when restoring previous system values;

![keyboard-scroll-floating-header](./public/changelog/assets/2.1.0/keyboard-scroll-floating-header.webp)

---

## [2.0.0-beta.3] - April 2026

**Summary:** Extensions system with marketplace, LAN file sharing, quick access menu, zip archives, WSL drives, tag editing, enhanced quick view and search, visual effects improvements, and many UX and stability improvements.

- [New Features](#new-features)
  - [Extensions System](#extensions-system)
  - [Default file manager](#default-file-manager)
  - [LAN Sharing](#lan-sharing)
  - [Quick Access Menu](#quick-access-menu)
  - [Zip Archives](#zip-archives)
  - [WSL Drives Detection](#wsl-drives-detection)
  - [Tag Editing](#tag-editing)
  - [In-App Updates](#in-app-updates)
  - [Copy Path](#copy-path)
  - [Close Duplicate Tabs](#close-duplicate-tabs)
  - [Home & Dashboard Context Menus](#home--dashboard-context-menus)
  - [Visual Effects Mix Blend Mode](#visual-effects-mix-blend-mode)
- [New Settings](#new-settings)
- [New Shortcuts](#new-shortcuts)
- [New Languages](#new-languages)
- [UX Improvements](#ux-improvements)
  - [Quick View Enhancements](#quick-view-enhancements)
  - [Quick Search Enhancements](#quick-search-enhancements)
  - [File Operations](#file-operations)
  - [Visual Effects](#visual-effects)
- [UI Improvements](#ui-improvements)
- [Bug Fixes](#bug-fixes)

### New Features

#### Extensions System

Full extension system with open marketplace.

- **Marketplace**: browse, install, and manage extensions from the marketplace;
- **Local installation**: you can install extensions from local folder;
- **Command palette**: new way to activate app and extension commands;
- **Capabilities**: extensions can register local and global shortcuts, context menu items, settings, whole pages, and commands;
- **Versioning**: you can install different versions of extensions and enable auto update;
- **Localization**: extensions can provide translations for different langauges;
- **Binary management**: extensions can use binaries (ffmpeg, deno, node, yt-dlp, 7z, and any other existing binary);
- **Sandboxed execution**: extensions run in isolated ESM sandboxes with granular permissions;

![extensions-1](./public/changelog/assets/beta-3/extensions.jpg)

#### Default file manager

You can now make SFM the default file manager on Windows (`Settings > Experimental`). When this setting is enabled, most system file actions will be routed to SFM:

- File Explorer app icon;
- `Ctrl+E` shortcut;
- Reveal file in folder;
- Show downloads (when you download a file in browser);
- Terminal commands: "start {path}", "code {path}", etc.
- And more;

Native system views like "Recycle Bin", "Control panel", and such deeply integrated programs are delegated back to native File Explorer. 

#### LAN Sharing

Share and stream files and directories over your local network directly from the app.

Access LAN sharing from the toolbar button in the navigator or from the context menu on any file or directory. When a share is active, a QR code and shareable URLs are displayed. Two modes are available:

- **Stream**: stream files and directories to any device on your network via a web browser;
- **FTP**: share files over FTP for direct access from other apps. You can both download and upload files from and to the computer from other device;

![lan-sharing](./public/changelog/assets/beta-3/lan-sharing.jpg)

#### Quick Access Menu

The "Dashboard" button in the sidebar now acts as a quick access menu. Hovering over it opens a panel showing your Favorites and Tagged items.

All items in the panel are real directory entries - you can drag and drop items in and out, open context menus with right click, and perform any standard file operations.

Can be disabled in `Settings > UI appearance > Open quick access panel on hover`.

![quick-access.jpg](./public/changelog/assets/beta-3/quick-access.jpg)

#### Zip Archives

Compress and extract zip archives directly from the file browser actions menu:

- **Extract**: extract a `.zip` file to the current directory or to a named folder;
- **Compress**: compress selected files and directories into a `.zip` archive;

![archiver.jpg](./public/changelog/assets/beta-3/archiver.jpg)

#### WSL Drives Detection

On Windows, the app now automatically detects installed WSL distributions and displays their drives in the navigator, allowing you to browse WSL file systems natively.

![wsl.jpg](./public/changelog/assets/beta-3/wsl.jpg)

#### Tag Editing

You can now edit tag names and colors. Open the tag selector on any file or directory to rename tags, change their color, or delete them.

![tag-editor.jpg](./public/changelog/assets/beta-3/tag-editor.jpg)

#### In-App Updates

You can now download and install updates directly from the update notification without leaving the app.

#### Copy Path

Added "Copy path" option to the file and directory context menu.

#### Close Duplicate Tabs

Added the ability to close duplicate tabs from the tab bar, removing all tabs that point to the same directory.

#### Home & Dashboard Context Menus

Items on the home page and dashboard now have full context menus, matching the functionality available in the navigator.

### New Settings

- **Show home media banner**: show or hide the home page media banner (`Settings > UI appearance > Home page media banner`);
- **Tooltip delay**: configure the delay before tooltips appear (`Settings > UI appearance > Tooltips`);
- **Relative time**: display recent timestamps in relative format, e.g. "5 min ago" (`Settings > General > Date / time`);
- **Date and time format**: configure month format, regional format, 12-hour clock, seconds, and milliseconds (`Settings > General > Date / time`);
- **Dialog backdrop blur**: set the blur intensity for dialog backdrops (`Settings > UI appearance > Style settings`);
- **Brightness and contrast filters**: adjust brightness and contrast style filters for the app UI (`Settings > UI appearance > Style settings`);
- **Overlay media brightness**: adjust brightness of the visual effects overlay media (`Settings > UI appearance > Visual effects`);
- **Visual Effects Mix Blend Mode**: adjust mix blend mode for visual effects, letting you choose how background media blends with the app UI (`Settings > UI appearance > Visual effects`);
- **Pause background video**: pause the home banner and background video when the app is idle or minimized (`Settings > UI appearance > Visual effects`);
- **Default file manager**: set Sigma File Manager as the default file explorer on Windows (`Settings > Experimental`);
- **Launch on system login**: automatically launch the app when you log into your system (`Settings > General > Startup behavior`);

### New Shortcuts

- **Copy current directory path** (`Ctrl+Shift+C`): copy the current directory path to clipboard;
- **Reload current directory** (`F5`): refresh the navigator file list;
- **Zoom in / out** (`Ctrl+=` / `Ctrl+-`): increase or decrease UI zoom;
- **Fullscreen** (`F11`): toggle full screen mode;

### New Languages

- **Hindi**;
- **Urdu**;

### UX Improvements

#### Quick View Enhancements

- **Media navigation**: navigate between files in the current directory without closing quick view;
- **Text file preview**: improved text file preview with proper encoding detection, inline editing, and parsed markdown rendering;

![quick-view.jpg](./public/changelog/assets/beta-3/quick-view.jpg)

#### Quick Search Enhancements

- **All properties**: search by any file property - name, size, item count, modified, created, accessed, path, or MIME type (e.g. `modified: today`, `mime: image`);
- **Size ranges**: filter by size using comparisons and ranges (e.g. `size: >=2mb`, `size: 1mb..10mb`);

![quick-search.jpg](./public/changelog/assets/beta-3/quick-search.jpg)

#### File Operations

- **Conflict resolution safety**: improved file safety within the conflict resolution modal to prevent accidental data loss;
- **Single-use paste**: copied items can only be pasted once, preventing accidental duplicate pastes;
- **Copy text**: allow copying UI text with `Ctrl+C` when no files are selected;

#### Visual Effects

- **Background manager**: added background manager to the settings page for centralized background customization;
- **Background effects reset**: added a reset button to background effects settings;

#### Other

- **App size reduction**: reduced app bundle size from 32 MB to 12 MB;
- **Global search**: display a "show settings" button in empty state and increased default search depth;
- **Windows shortcuts**: `.lnk` files now open their target in the navigator instead of launching externally;
- **Dashboard**: improved tagged section layout;
- **Address bar context menu**: added context menu to address bar items;
- **Navigator context menu**: show context menu when clicking empty area in the navigator;
- **Open in new tab**: open directories in a new tab with middle mouse click;
- **Tab scroll**: scroll newly added tabs into view automatically;
- **Menu focus**: menus no longer return focus to their trigger button when closed with a click outside;
- **Close search**: close global search with `Escape`;
- **Faster launch**: slightly improved app launch speed by preloading settings in Rust;
- **User directories**: added ability to add and remove user directories on the home page;
- **List limits**: decreased limits for frequent and history list entries to improve performance;

### UI Improvements

- **Toolbar icons**: unified toolbar icon colors across the app;
- **Card animations**: added stagger and fade-in effects to cards;
- **Light theme**: improved light theme colors and contrast;
- **Launch stability**: improved visual stability during app launch to reduce flickering;
- **Notifications**: improved notification design for better consistency;
- **Tab auto-scroll**: auto scroll the selected tab into view when opening the navigator page;
- **Root path labels**: normalized root path labels across tabs and info panel;
- **Translations**: improved translations across the app;

### Bug Fixes

- Fixed copying or moving many items freezing the UI; added file operation progress to the status center;
- Fixed deleting many items freezing the UI; added deletion progress to the status center;
- Fixed context menu in grid layout not opening for the current directory when another item already has a menu open;
- Fixed info panel not displaying all information for the current directory;
- Fixed app shortcuts being registered on the quick view window instead of only the main window;
- Fixed files dragged from web browsers not being handled;
- Fixed filenames from external URL drops not keeping valid segments;
- Fixed home banner being draggable;
- Fixed system icon cache not being keyed by file path, causing incorrect icons;
- Fixed inaccessible Windows root entries showing in the navigator;
- Fixed custom shortcuts being unidentified on some keyboard layouts;
- Fixed SSHFS connections on Linux;
- Fixed address bar creating duplicate history entries on breadcrumb click;
- Fixed global search results not responding to keyboard navigation;
- Fixed global search results not opening on click;
- Fixed global search status not syncing after incremental indexing;
- Fixed outbound file drag-and-drop not working in some applications;
- Fixed inconsistent shortcut badge design across the app;
- Fixed navigator column visibility in narrow panes;

---

## [2.0.0-beta.2] - February 2026

**Summary:** Global shortcuts, new settings, new features, improved file filtering, improved address bar, home banner improvements, and bug fixes.

### Global Shortcuts

You can now use keyboard shortcuts to interact with the app even when it's not in focus.

Added shortcuts:

- `Win+Shift+E` to show and focus the app window;

### New settings

Added setting to choose what happens when the last tab is closed.

![Setting close last tab](./public/changelog/assets/beta-2/setting-close-last-tab.png)

### New features

Added new early preview features:

- Network locations: allows you to connect a network location (SSHFS (SSH) / NFS / SMB / CIFS);
- [Linux] Drive mounting: allows you to unmount locations;

### File Filter

The file filter was improved:
- Now when you change directory, it clears and closes automatically;
- The "filter on type" feature activates in the selected pane, not the first one; 

### Address Bar

- Improved design and autocomplete logic;
- The path dividers are now dropdown menus that provide quick navigation to any parent directory;

![Divider menus](./public/changelog/assets/beta-2/divider-menus.png)

### Home Banner / Background effects

- Improved media banner editor design: 
  - Media banner options menu now opens to the bottom to avoid obscuring the view; 
  - You can now click outside to close the background position editor;
  - URL input moved above custom backgrounds; 
- Custom images/videos can be used in background visual effects;
- Removed some default media banner images;
- Added new banner image "Exile by Aleksey Hoffman";

### UX Improvements

- App restores previous window position on launch;
- The current tab can now be closed with shortcut `Ctrl+W` or middle mouse click;
- Increased file icon size in grid layout view;

### Bug Fixes

- Fixed moving files between tabs sometimes moving them to the wrong location;
- Fixed navigator sometimes showing wrong system icons for directories;
- Fixed multiple app and tray instances being created;
- Fixed shell extensions menu refetching data periodically which was forcing the list to scroll top all the time;

## [2.0.0-beta.1] - February 2026

**Summary:** Major usability and design improvements including keyboard navigation, new shortcuts, open in terminal, directory auto-refresh, drag and drop, and enhanced search and list views.

### Keyboard Navigation

Navigate files using the keyboard with full support for grid and list layouts and split view.

- Arrow keys for spatial navigation in grid view and sequential navigation in list view;
- Enter to open selected directory or file, Backspace to navigate back;
- Ctrl+Left / Ctrl+Right to switch focus between split view panes;
- Ctrl+T to open the current directory in a new tab;
- All navigation shortcuts are customizable in Settings > Shortcuts;

### Directory Auto-Refresh

The navigator view automatically refreshes when files are created, deleted, renamed, or modified in the current directory.

- File sizes update automatically when changed by external applications;
- Efficient file system watching with debouncing to avoid excessive refreshes;
- Smart diff-based updates only change affected items, preserving scroll position and selection;

### Drag and Drop

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/beta-1/drag-and-drop.mp4"></video>

You can now drag files and folders around to copy/move them with ease. Drag between panes, from or to search results lists, from or to external apps.

### Copy conflicts

Added modal window for easy copy/move conflict resolution.

### Auto Update

Added automatic checking for updates (can be controlled from settings).

### Home Banner Media Editor

Added editor for home page banner customization. You can now upload custom images and videos (both local and remote URL files are supported) 

### List View Enhancements

- Improved design and fixed little annoyances;
- Added column visibility customization: choose which columns to display;
- Added column sorting: click column headers to sort entries;
- Default navigator layout changed to list view;

### Global Search Improvements

- Updated layout and design with drag and drop support;
- Search is now available while drives are still being indexed;

### Open in Terminal

Open directories in your preferred terminal directly from the context menu.

- Automatic detection of installed terminals on Windows, macOS, and Linux;
- Windows Terminal shows all configured shell profiles with executable icons;
- Linux default terminal auto-detected and shown first;
- Includes normal and admin/elevated modes;
- Default shortcut: Alt+T;

### Localization

- Added Slovenian language (thanks to: @anderlli0053);

### UI / UX Improvements

- Added font selector: choose UI font from installed system fonts;
- Added "Create new" menu for quickly creating files or directories;
- Showing empty state view when navigating to empty directories;
- Status bar shows total items with hidden count when list is filtered;
- Newly created, copied, and moved items auto-scroll into view;
- Clipboard toolbar displayed once below panes instead of in each pane;
- Simplified rename modal design;
- Responsive toolbar icons that collapse into dropdown on small window sizes;
- Removed empty "Navigation" tab from settings;
- Renaming a directory now updates its path across all tabs, workspaces, favorites, tags, history, and frequent items;
- Deleting a file or directory now removes it from all stored lists and navigates affected tabs to home;
- Non-existent paths in favorites, tags, history, and frequent items are now auto-cleaned on startup;

### Bug Fixes

- Fixed global search indexing status not updating in real-time;
- Fixed split view pane not updating when its directory is deleted or renamed from the other pane;
- Fixed tabs loading with an error when their stored path no longer exists;
- Fixed system icons showing the same icon for all files of the same type instead of unique per-file icons;
- Fixed keyboard shortcuts not working in the second pane of split view;
- Fixed keyboard shortcuts stopping to work after page navigation;
- Fixed memory leak with filter keydown listeners not cleaned up on unmount;
- Linux: added support for default app retrieval in "open with" menu;

---

## [2.0.0-alpha.6] - January 2026

**Summary:** What's New window, Quick View, context menu enhancements, and new settings.

### What's New window

A changelog window that shows new features and improvements for each release.

- Automatically appears after updates (can be disabled);
- Browse through all releases;
- See detailed descriptions and screenshots for each feature;

### Quick View

Preview files without fully opening them using a lightweight preview window.

- Press `Space` or "Quick view" option in the context menu to quickly view files;
- Close instantly with `Space` or `Escape`.
- Supports images, videos, audio, text files, PDFs, and more;

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/alpha-6/quick-view.mp4"></video>

### Directory Size Calculation

- The size of directories is now auto calculated;
- You can see the total size of all directories, including all subdirectories and files, as soon as you open any directory;

![Open With](./public/changelog/assets/alpha-6/size.png)

### New Context Menu Options

#### Open With

- Choose which application to open a file with;
- Setup custom presets to open files in applications with flags;
- View all compatible applications for any file type;
- Set default applications for specific file types;

![Open With](./public/changelog/assets/alpha-6/open-with.png)

#### Shell Extensions

- Access Windows shell context menu items;
- Access third-party shell extensions (7-Zip, Git, etc.);

![Shell Extensions](./public/changelog/assets/alpha-6/shell-extensions.png)

### New Settings

#### Drive Detection

- Focuses the app when removable drives are connected (can be disabled);
- Control Windows Explorer auto-open behavior for removable drives;

#### Filter on Typing

Start typing anywhere in the navigator to instantly filter items in the current directory;

#### Settings Search Shortcut

New keyboard shortcut for quick access to settings search;

#### User Statistics Data

- Added statistics settings section;
- On dahsboard page you can see, navigate, clear history, favorites, and frequently used items;

### Search Improvements

Improved global search with a hybrid indexed + direct search system for more reliable and up-to-date results.

- Searches now consistently take less than 1 second (~1 TB fully filled drive), no matter where the files are on your drives; 
- When you search your "priority paths" (the ones that you open often), you get results instantly and it finds the files even if they were just created and weren't indexed yet.

#### Priority paths include: 
- User directories: Downloads, Documents, Desktop, Pictures, Videos, Music;
- Favorites;
- Recently opened;
- Frequently used;
- Tagged;

---

## [2.0.0-alpha.5] - January 2026

**Summary:** File operations, global search, and shortcut customization.

### Global Search

Powerful full-disk search that indexes and searches files across all your drives. Features fuzzy matching to find files even with typos, automatic periodic re-indexing, priority indexing for frequently used directories, and optional parallel scanning for faster indexing.

![Global Search](./public/changelog/assets/alpha-5/search.png)

### File Operations

Full file operation support with copy, move, and delete functionality including progress tracking. Also includes in-place file and folder renaming.

### Shortcut Editor

Customize all keyboard shortcuts in the app. View current bindings, detect conflicts, and reset to defaults.

### Navigator Enhancements

Added option to display native system icons for files and directories instead of minimalistic glyphs. Settings navigation tabs now stick to the page when scrolling.

---

## [2.0.0-alpha.4] - January 2026

**Summary:** Home page, visual effects, and user customization options.

### Home Page

A beautiful home page featuring an animated media banner, drive list, and quick access to common user directories like Documents, Downloads, Pictures, and more.

### Visual Effects

Customizable visual effects section in settings that adds blur, opacity, and noise effects to the app background. Supports different settings for each page.

### User Directories Editor

Customize your user directory cards with custom titles, icons, and paths. Personalize how your quick access directories appear on the home page.

### Banner Position Editor

Fine-tune the position of your home page banner backgrounds. Adjust zoom, horizontal and vertical positioning for the perfect look.

### Settings Improvements

- Settings search now works in any language, not just the current one;
- The app will restore the last visited settings tab on reload instead of opening the first one every time;

---

## [2.0.0-alpha.3] - December 2025

**Summary:** Navigator view with tabs, workspaces, and a new design system.

### Navigator View

The core file browsing experience with a modern tab system supporting workspaces, a new window toolbar design with integrated controls, and dual-pane navigation for efficient file management.

### Video Thumbnails

Added preview thumbnails for video files in the navigator.

### Design System Migration

Migrated the app from Vuetify to Sigma-UI for a more spacious, modern design with improved code quality.

---

## [2.0.0-alpha.1] - January 2024

**Summary:** Complete rewrite using modern technologies.

### Tauri Migration

Sigma File Manager v2 has been rebuilt from the ground up using Vue 3 Composition API, TypeScript, and Tauri v2. App installation size reduced from 153 MB to just 4 MB on Windows. Installed app size reduced from 419 MB to 12 MB.

### Resizable Panes

Added resizable panes feature which lets you split the navigator view in half and work with 2 directories side by side.

### Initial Features

Basic file navigation with directory listing, window management with minimize, maximize, and close controls, and an initial settings page structure.
