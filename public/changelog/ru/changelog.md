# Список изменений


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

**Кратко:** Глобальный поиск теперь ищет ровно по тем облачным дискам, которые вы отметили. В каждой записи облачного индекса теперь указывается, с какого диска она получена, а результаты фильтруются по дискам, отмеченным в момент поиска, - поэтому снятие отметки действует сразу, даже если перестроение прервалось на полпути. После этого обновления облачный индекс перестраивается один раз, потому что в сохранённом формате теперь есть указание, какому диску принадлежит запись.

### What changed

**Исправлено** **Ищется только по тем дискам, которые вы отметили** - Облачный индекс поиска не записывал, с какого диска получена каждая запись, поэтому приложение, отвечая на запрос, не могло понять, отмечен ли этот диск по-прежнему. Если перестроение обрывалось на полпути, записи диска, отметку с которого вы сняли, всё ещё могли попадать в результаты. Теперь каждая запись несёт сведения о своём диске, а результаты фильтруются по вашему текущему выбору прямо во время поиска - снятие отметки убирает диск из поиска немедленно, не дожидаясь следующего перестроения. Индекс ваших собственных дисков не затрагивается, поэтому повторно сканировать их не нужно.

**Исправлено** **Неудачное перестроение облачного индекса повторяется один раз, а не при каждой смене страницы** - После сбоя перестроения следующий заход в *Настройки* -> *Поиск* уже запускал его снова. Так как *Поиск* и *Удалённый доступ* пользуются одной процедурой, одна неудача могла запустить её дважды. Теперь она выполняется один раз; если и эта попытка не удастся, кнопка перестроения в *Настройки* -> *Поиск* позволит сделать это вручную.

**Изменено** **Облачный индекс перестраивается один раз после этого обновления** - В сохранённом формате облачного индекса поиска теперь указывается, какому диску принадлежит запись, поэтому имеющийся у вас индекс новая версия прочитать не может. Приложение перестроит его за вас при первом открытии настроек поиска или удалённого доступа. При этом один раз обходятся только отмеченные вами диски, и на это тратятся вызовы API облачного диска; неотмеченные диски не обходятся, а индекс ваших собственных дисков остаётся нетронутым.

## [3.21.1] - November 2026

**Кратко:** Продолжение раунда с облачными дисками. В *Настройки* -> *Поиск* индикатор индексирования теперь относится к тому диску, на кнопку которого вы действительно нажали, а не загорается сразу на всех; и он гаснет, как только эта перестройка закончится. Перестройка, которая сорвалась при закрытой странице, при следующем открытии запускается заново сама.

### What changed

**Исправлено** **Состояние индексирования больше не переливается на другие диски** - Раньше, когда вы перестраивали облачный индекс одного диска, надпись *Идёт индексирование облачных дисков* появлялась на каждом диске в списке и оставалась даже после того, как вы снимали галочку. Теперь каждая строка показывает только то, участвует ли *именно этот* диск в текущей перестройке; остальные строки по-прежнему выводят свою обычную кнопку. У дисков, которые вы вывели из глобального поиска, кнопка перестройки вообще больше не показывается, так что перепутать нечего. Перестройки по-прежнему идут по одной.

**Исправлено** **Неудавшаяся перестройка облачного индекса повторяется, когда вы возвращаетесь** - Облачный индекс перестраивается разом, всем набором целиком, поэтому перестройка, оборвавшаяся на середине, могла оставить его в рассогласовании с вашими галочками. Если это случается, следующий заход в *Настройки* -> *Поиск* сам доводит перестройку до конца, и диски, у которых галочку сняли, исчезают из результатов поиска без единого нажатия.

## [3.21.0] - November 2026

**Кратко:** Раунд с облачными дисками стал аккуратнее. Кнопки *Добавить облачный диск* теперь показывают, какого провайдера вы выбрали, *Настройки* -> *Поиск* перечисляет ваши облачные диски с группировкой по провайдеру, чтобы вы сами решали, что участвует в глобальном поиске, а при удалении облачного диска больше не мелькает чёрное окно консоли. OneDrive пока поставлен на паузу - он на время вышел из интерфейса, и его можно будет включить позже без пересборки.

### What changed

**Добавлено** **Кнопки *Добавить облачный диск* теперь показывают, какую вы выбрали** - Выбрав *Baidu Netdisk*, *Quark Netdisk* или *Aliyun Drive*, вы отмечаете соответствующую кнопку, так что сразу видно, какого провайдера собираетесь добавить. Отмеченная кнопка остаётся отмеченной, пока вы не выберете другую или не закроете панель.

**Добавлено** **Облачные диски теперь перечислены по провайдерам в *Настройки* -> *Поиск*** - Раздел *Облачный поиск* в настройках *Поиска* теперь группирует ваши облачные диски по провайдеру - *Baidu Netdisk*, *Aliyun Drive*, *Quark Netdisk* и любой тип облачного диска, который появится позже. Под каждым провайдером вы отмечаете подключения, которые должны участвовать в глобальном поиске, а индекс поиска перестраивается за вас. Провайдер, к которому вы ещё не подключились, тоже остаётся в списке, чтобы было видно, какие типы облачных дисков знает приложение.

**Исправлено** **Удаление облачного диска больше не вызывает вспышку чёрного окна консоли** - При удалении облачного диска на рабочем столе ненадолго появлялось чёрное окно консоли. Инструмент, ограничивающий сохранённые учётные данные вашей собственной учётной записью Windows, теперь работает без открытия окна, так что удаление облачного диска снова проходит тихо.

**Изменено** **OneDrive пока поставлен на паузу** - На время из списка *Добавить облачный диск* убран вариант OneDrive. Всё, что нужно OneDrive, по-прежнему на месте за одним переключателем, поэтому его можно будет вернуть позже, без пересборки, а уже имеющиеся подключения останутся нетронутыми.

## [3.20.1] - November 2026

**Кратко:** Теперь папки в OneDrive действительно создаются. Приложение отправляло запрос в том виде, в котором диск его не принимает: каждая попытка отклонялась с HTTP 400, и ничего не создавалось. Теперь запрос отправляется так, как диск его ожидает.

### What changed

**Исправлено** **Создание папки в OneDrive завершалось ошибкой HTTP 400** - Приложение помечало новую папку типом, который Microsoft не принимает в таком запросе, и диск отклонял каждую попытку, поэтому папка никогда не создавалась. Теперь папка создаётся, а при других сбоях приложение показывает ошибку, сообщённую самим диском.

## [3.20.0] - November 2026

**Кратко:** OneDrive больше не только для чтения. Соединение, добавленное в 3.18.0, теперь пишет на диск: загрузка файла, создание папки, переименование и удаление - как у остальных сетевых дисков. При входе теперь запрашиваются права на чтение и запись, а *Проверка подключения* наконец распознаёт сеанс, с которым вы уже вошли.

### What changed

**Добавлено: OneDrive теперь пишет на диск** Загрузка файла, создание папки, переименование и удаление действительно применяются к диску; удалённое попадает в корзину, а не исчезает навсегда. Новая папка никогда не заменяет папку с тем же именем - при совпадении имени приложение отказывает.
**Добавлено: Большие файлы тоже можно загружать** До 250 МБ одним запросом, крупнее - частями по 5 МБ, с показом уже загруженного объёма.
**Добавлено: *Проверка подключения* использует уже имеющийся сеанс** Раньше она сообщала об отсутствии учётных данных, хотя в форме стояло *разрешено*. Теперь используется сохранённый сеанс, просроченный токен обновляется автоматически, а об отсутствии учётных данных сообщается только если сеанса действительно нет.
**Добавлено: Старые сеансы продолжают работать** Сеансы, созданные до этого обновления, по-прежнему обновляются, читают, скачивают и индексируются. Чтобы писать, нужно войти ещё раз: Microsoft выдаёт расширенный доступ только при авторизации.
**Исправлено: Столбец *Свободное место* в списке *Места* теперь выровнен по остальным столбцам.** Раньше текст в этом столбце прижимался к верхнему краю ячейки, а в остальных столбцах он стоял по центру, из-за чего строки выглядели неровно. Теперь этот столбец центрирует текст по вертикали так же, как остальные.

## [3.18.0] - November 2026

**Кратко:** OneDrive теперь подключается как четвёртый облачный диск: в разделе *Настройки* он стоит под заголовком *Добавить облачный диск* рядом с *Baidu Drive*, *Quark Drive* и *Aliyun Drive*. Вход выполняется в системном браузере вашей учётной записью Microsoft, вручную копировать токен не нужно, а сессия остаётся в зашифрованном хранилище учётных данных самого приложения. В этой версии только чтение: папки можно просматривать, файлы - читать и скачивать, а подключение - включать в глобальный поиск, но загрузки, создания папок, переименования и удаления пока нет.

### What changed

**Добавлено: OneDrive - четвёртый облачный диск** В разделе *Настройки* под заголовком *Добавить облачный диск* теперь четыре кнопки: *Baidu Drive*, *Quark Drive*, *Aliyun Drive* и *OneDrive*. При выборе *OneDrive* открывается форма подключения, где нужно указать client id вашего собственного приложения Azure - того, которое вы зарегистрировали в Microsoft Entra для OneDrive. Встроенного client_id у приложения нет, вводить его нужно самому.
**Добавлено: OneDrive выполняет вход в вашем собственном браузере** После запуска входа страница входа Microsoft открывается в системном браузере по умолчанию, и там вы входите своей учётной записью Microsoft. Результат приложение принимает на локальном обратном адресе этой машины - *http://localhost* со случайным портом, - поэтому ни токен, ни код копировать вручную не нужно и вставлять в форму тоже нечего. Вход идёт по PKCE, у Microsoft запрашиваются только права чтения файлов и офлайн-вход (*Files.Read* и *offline_access*), и client secret не используется нигде.
**Добавлено: сессия OneDrive хранится в зашифрованном хранилище учётных данных приложения** После завершения авторизации сессия записывается в хранилище учётных данных приложения и шифруется средствами Windows DPAPI, поэтому остаётся на этой машине. Сам токен обратно в интерфейс не возвращается: форма сообщает только, авторизованы ли вы и когда сессия истечёт.
**Добавлено: подключение OneDrive можно проверить заранее** Кнопка проверки соединения в форме спрашивает у самого OneDrive, доходит ли эта учётная запись. Если не доходит, вы узнаёте об этом здесь, а не потом, когда откроете папку.
**Добавлено: файлы на OneDrive находятся глобальным поиском** Как и с вашими другими облачными дисками, подключение OneDrive можно включить в глобальный поиск галочкой *Включить в глобальный поиск*; файлы этого диска индексируются и появляются в результатах рядом с локальными файлами. Индекс по-прежнему перестраивается только по вашему запросу - *Настройки* -> *Глобальный поиск* -> *Пересобрать облачный индекс* -.
**Добавлено: что OneDrive умеет в этой версии, а что нет** Перечислить папки, прочитать файл и скачать его в локальную папку - это работает. Загрузки файлов, создания папок, переименования и удаления в этой версии нет; и у картинок на OneDrive пока нет миниатюр, они показывают обычный значок файла.

## [3.17.0] - November 2026

**Кратко:** Теперь файлы на ваших облачных дисках можно находить глобальным поиском приложения - вы сами решаете для каждого подключения, участвует ли оно в поиске, так что ничего не уходит в сеть за вашей спиной. Добавляемый облачный диск сразу получает своё название, а избранное может получить в меню собственное имя, не затрагивая лежащий под ним настоящий файл или папку.

### What changed

**Добавлено: Файлы на облачных дисках теперь находятся глобальным поиском** Раньше глобальный поиск обходил только ваши локальные диски, поэтому файл на Baidu Netdisk, Quark Netdisk или Aliyun Drive никогда не попадал в кандидаты. Теперь при добавлении облачного диска можно поставить галочку *Включить в глобальный поиск*, и файлы этого диска индексируются и появляются в результатах рядом с локальными файлами. Решение принимается для каждого подключения отдельно, и галочка изначально снята: помещение диска в индекс означает выход в сеть и расход API-квоты этого диска, а такое решение приложение не должно принимать за вас. Индекс перестраивается только по вашему запросу - *Настройки* -> *Глобальный поиск* -> *Перестроить облачный индекс* -, поэтому приложение никогда само не обходит облачный диск. Если в этот момент какой-то диск не читается, это сообщается, а остальные подключения индексируются как обычно.
**Добавлено: Добавляемый облачный диск теперь сразу со своим именем** При добавлении облачного диска поле имени раньше оставалось пустым, и каждому диску приходилось давать имя вручную. Теперь имя провайдера подставляется за вас - *Baidu Netdisk*, *Quark Netdisk* или *Aliyun Drive* -, и вы можете изменить его, если хотите назвать диск по-своему. Переименование уже существующего подключения не меняется: то имя, которое вы дали, сохраняется.
**Добавлено: Избранное может получить собственное имя** Раньше избранное показывалось под именем файла или папки, которые за ним стоят, а это не всегда то имя, которое вы хотите видеть в меню. Теперь избранному можно задать собственное имя отображения - при добавлении или позже через *Изменить имя отображения* в меню карточки. Меняется только имя в меню: файл и папка за ним сохраняют свои настоящие имена, а избранное по-прежнему открывает то же место.

## [3.16.1] - November 2026

**Кратко:** Теперь Aliyun Drive можно подключить прямо из приложения: окно входа открывается внутри приложения, вы сканируете QR-код телефоном, и диск становится панелью, которую можно просматривать и читать. Больше это не только чтение: на диске можно создавать папки, загружать файлы, удалять их и переименовывать - так же, как с вашими другими облачными дисками. Изображения на диске теперь показывают миниатюру и в режиме миниатюр, и в режиме списка, а щелчок по файлу выделяет только этот самый файл, даже если в папке лежит несколько файлов с одинаковым именем, а диск, который не удаётся прочитать, теперь сообщает об этом вместо того, чтобы молча ничего не делать.

### What changed

**Добавлено: Aliyun Drive можно добавить как третий провайдер облачных дисков.** На вкладке *Netdisks* раздела *Remote* в настройках в списке *Add netdisk* теперь есть *Aliyun Drive* рядом с *Baidu Netdisk* и *Quark Netdisk*. Окно входа открывается внутри приложения, достаточно отсканировать QR-код телефоном, и сессия сохраняется в собственном зашифрованном хранилище учётных данных приложения: никакой токен копировать руками не нужно. После сохранения подключение ведёт себя как любое другое удалённое подключение: диск показывается с настоящими именами файлов, а файл можно прочитать в локальную папку.
**Добавлено: Aliyun Drive теперь умеет и писать на ваш диск.** Кроме перечисления папки и чтения файла провайдер теперь создаёт папки, загружает файлы, удаляет их и переименовывает. Перемещение в другую папку и публикация по-прежнему не предлагаются: приложение не предлагает ни то ни другое ни для одного облачного диска. Хранилище-сейф распознаётся, но не открывается.
**Исправлено: Aliyun Drive больше не висит двадцать секунд и не сообщает о разрыве соединения.** Шлюз перед Aliyun Drive отправляет тело ответа только тогда, когда запрос требует gzip-сжатое содержимое. Без этого заголовка запроса он отвечал одними заголовками, удерживал тело около двадцати секунд и затем обрывал соединение, и до вас это доходило как *соединение с Aliyun Drive прервано*. Теперь HTTP-клиент согласовывает gzip так, как положено, поэтому перечисление папки занимает миллисекунды вместо тайм-аута.
**Исправлено: Сбой удалённого подключения теперь описывается словами, подходящими именно для этого диска.** Запасное сообщение, которое показывалось, когда облачный диск был недоступен, называло одного и того же фиксированного провайдера. Теперь оно называет провайдера, который действительно не ответил, так что проблема с Aliyun Drive больше не говорит о другом диске.
**Исправлено: Подключённый телефон появляется в дереве папок, а его цепочка навигации ведёт внутрь.** Путь телефона в пространстве имён оболочки Windows нельзя разбить во фронтенде: в нём есть разделители, которые не являются разделителями каталогов, поэтому уровни внутри телефона схлопывались в одну расплывчатую запись *Устройство*. Теперь иерархия берётся у самой оболочки, по одному уровню: дерево показывает и корни устройств, у которых нет буквы диска, а адресная строка ведёт вниз по настоящим именам каждого уровня.
**Исправлено: QR-код для входа теперь озвучивается программами чтения с экрана.** У картинки не было подписи, поэтому она считалась украшением, и программы чтения с экрана молча её пропускали. Теперь у неё есть подпись, и она объявляется так же, как любой именованный элемент.
**Добавлено: Изображения на облачном диске Aliyun Drive теперь показывают миниатюру.** Раньше миниатюра создавалась чтением изображения с диска, а у файла на облачном диске нет пути на диске, поэтому ни одно изображение в облачном диске не могло показывать предпросмотр. Теперь приложение само просит у облачного диска нужное изображение, само скачивает байты и строит миниатюру из полученных байтов - точно так же, как обрабатывается локальное изображение -, поэтому ссылка, которая устаревает или отказывается от прямой загрузки, больше не может сломать предпросмотр. Удалённые миниатюры хранятся в собственном кэше в отдельной папке, поэтому они никогда не смешиваются с локальными. Сегодня так может отдавать изображения Aliyun Drive; Baidu Netdisk и Quark Netdisk по-прежнему оставляют обычный значок файла.
**Исправлено: Удалённые изображения теперь показывают миниатюру и в режиме миниатюр (сетка).** Раньше удалённые изображения показывал только режим списка; сетка оставалась пустой, хотя приложение уже получило само изображение. Размер, который запрашивала сетка, колебался между несколькими очень близкими значениями, и каждое колебание считалось другим изображением, поэтому ни одно из них никогда не переиспользовалось; теперь размер округляется до фиксированных шагов. Неудавшийся предпросмотр тоже считался окончательным ответом и больше не повторялся, а прерванный проход оставлял после себя пометки «в процессе», так что следующий проход даже не начинался. Все три исправлены: сетка показывает удалённые изображения, неудавшийся предпросмотр повторяется несколько раз, а смена папки больше не блокирует следующий проход.
**Исправлено: Облачный диск, который не удаётся прочитать, теперь сообщает об этом вместо того, чтобы ничего не делать.** Когда диск прочитать не удавалось, приложение молча возвращалось в папку по умолчанию, так что щелчок по удалённому подключению выглядел так, будто ничего не произошло - ни содержимого, ни сообщения. Теперь ошибка остаётся там, где возникла: панель держит подключение открытым и показывает причину рядом.
**Исправлено: Щелчок по одному файлу на облачном диске больше не выделяет два файла.** В папке облачного диска могут лежать несколько файлов с одинаковым именем, но всем им задавался один и тот же путь, потому что путь строится из родительской папки плюс имени файла. Приложение сравнивало этот путь, решая, что выбрано, поэтому щелчок по одному подсвечивал оба. Теперь у каждой удалённой записи есть собственная идентичность, полученная от диска, и выделение сравнивает именно её - выделяется ровно тот файл, по которому вы щелкнули. Переименование, удаление и копирование сразу нескольких файлов в папке облачного диска по-прежнему работает по имени файла, поэтому два файла с одинаковым именем этими действиями пока не различить.
**Изменено:** **У заголовка облачного диска во всплывающей панели удалённых подключений больше нет ряда кнопок добавления.** Когда указатель задерживался над *Удалённым* на боковой панели, рядом с заголовком облачного диска стояли три кнопки - *Добавить облачный диск*, *Quark Netdisk* и *Aliyun Drive*. Теперь их нет: панель нужна, чтобы открыть уже имеющиеся подключения, а новые добавляются в *Настройках* в разделе *Удалённое*, где все три облачных диска собраны рядом. У раздела *Удалённое подключение* осталась своя кнопка добавления.
## [3.15.0] - November 2026

**Кратко:** Телефон или USB-накопитель, который вы подключаете к компьютеру, теперь появляется в разделе *Места*, а если открыть его через проводник Windows, вы попадаете внутрь устройства, а не на пустую страницу.

### What changed

**Исправлено: подключённый телефон или USB-накопитель теперь появляется в разделе *Места*.** Раздел *Места* показывал только те диски, которые Windows сообщает как обычные дисковые тома. Подключённый по MTP телефон таким томом не является, поэтому он не появлялся вообще, и USB-накопитель тоже мог выпасть, пока Windows ещё не сообщил его размер. Теперь список устройств собирается самой оболочкой Windows, поэтому подключённый телефон показывается под своим именем, а диски без размера больше не отбрасываются. Подключённые телефоны и USB-накопители показываются в отдельном разделе *Устройства*.

**Исправлено: открытие телефона из проводника Windows теперь действительно открывает телефон.** Когда Alpha File Manager назначен файловым менеджером по умолчанию, двойной щелчок по телефону в Windows передавал путь проводнику Windows, а приложение к тому моменту уже выбрасывало этот путь, поэтому оставалась только страница *Места*. Теперь путь сохраняется и открывается внутри приложения, а по папкам внутри телефона можно ходить как по любым другим.

**Добавлено: устройство можно вернуть проводнику Windows.** Если устройство не открывается внутри приложения, сообщение об этом теперь предлагает открыть его в проводнике Windows, так что вы больше не останетесь в тупике.

**Исправлено: устройство, которое не читается, больше не опустошает всю страницу *Места*.** Диски и подключённые устройства теперь запрашиваются рядом друг с другом, поэтому устройство, которое не отвечает, больше не мешает появиться и дискам.

## [3.14.1] - November 2026

**Кратко:** Focus Sync снова может подставить папку, которую вы просматриваете, в диалоги «Открыть» и «Сохранить как» других программ, а установочный файл теперь содержит помощник, относящийся к этому выпуску, а не к старому.

### What changed

**Исправлено: Focus Sync снова заполняет диалоги открытия и сохранения в других программах.** Проверка, решавшая, можно ли передать папку другой программе, стала слишком строгой, поэтому любая попытка отклонялась, и папка, которую вы просматривали, никогда не доходила до диалога. Папки, которые действительно есть на диске, снова пропускаются, а папка передаётся, как только вы в неё входите, поэтому следующий диалог открытия или сохранения сразу начинается с нужного места.

**Исправлено: Focus Sync больше не заполняет журнал одной и той же строкой.** Помощник отвечал на собственную проверку состояния, каждый раз записывая в журнал новую строку, из-за чего журнал разрастался сам по себе и вытеснял из виду важные сообщения. Теперь проверка состояния молчит, и записываются только реальные события.

**Исправлено: установочный файл теперь содержит текущего помощника вместо старого.** Установщик всё ещё поставлял помощника из более ранней сборки, поэтому установка возвращала на машину прежнее поведение. Теперь установочный файл содержит помощника, относящегося к этому выпуску, и установщик заменяет им копию в вашей папке пользовательских данных.

**Исправлено: Focus Sync сохраняет диагностику читаемой и перестаёт передавать папки, которых нет на диске.** Проверка состояния выполнялась каждые пятнадцать секунд и отодвигала журнал в сторону, поэтому нужные записи уходили из поля зрения. Теперь проверка состояния не участвует в диагностике, а папки, существующие только в виртуальном месте — например, подключение к сетевому диску, — больше не передаются помощнику как обычные папки.

**Исправлено: одна и та же папка больше не помещается в диалог дважды.** Помощник мог дважды задать папку в диалоге: один раз, когда приложение сообщало ему, какую папку вы смотрите, и ещё раз, когда сам диалог открывался. Теперь папка задаётся только один раз. Если вы перейдёте на другую папку или сами переместите диалог, синхронизация будет работать как прежде.

## [3.14.0] - November 2026

**Кратко:** Теперь кроме Baidu Netdisk можно подключить Quark Netdisk - добавьте его на вкладке сетевого диска в *Настройках* в разделе *Удалённый доступ*, войдите один раз во встроенном окне, а просмотр, скачивание и копирование работают так же, как с Baidu Netdisk.

### What changed

**Добавлено: Quark Netdisk можно добавить как второй провайдер сетевого диска.** На вкладке *Сетевой диск* в *Настройках* в разделе *Удалённый доступ* раздел *Добавить сетевой диск* предлагает *Baidu Netdisk* и *Quark Netdisk*. Выберите нужный - окно входа откроется сразу внутри приложения. После входа появится диалог, в котором нужно указать имя подключения, локальную папку и начальный каталог; он сообщит, что вы вошли, а сохранение добавит подключение. Сохранённое подключение ведёт себя как любое другое удалённое подключение: показывает корневой каталог, заходит во вложенные папки, скачивает файл на компьютер, копирует удалённый файл в локальную папку и остаётся на месте после перезапуска. Подключения Quark и Baidu могут существовать одновременно и не мешают друг другу, а если сохранённая сессия истекла, приложение сообщает, что нужно войти снова, вместо того чтобы тихо ничего не делать.

**Изменено: страница удалённых настроек теперь начинается с вкладок.** Введение, которое раньше стояло над вкладками *Сетевой диск* и *Удалённые подключения*, перенесено внутрь самих вкладок: вкладка сетевого диска объясняет, что такое подключение к сетевому диску, а вкладка удалённых подключений - какие бывают другие типы подключений.

**Исправлено: файл из папки сетевого диска снова можно скопировать.** По щелчку правой кнопкой по файлу в папке сетевого диска снова появляется *Копировать*, а при вставке в локальную папку файл оказывается там, а не ничего не происходит.

## [3.13.7] - November 2026

**Кратко:** теперь приложение сообщает, если сочетание клавиш уже занято Windows или другой программой — команда, которая молча не срабатывала, больше не загадка.

### What changed

**Добавлено: сочетания клавиш, уже занятые другой программой, теперь помечаются.** Комбинация вроде `Ctrl+Shift+P` может быть зарегистрирована на системном уровне другой программой ещё до того, как Alpha File Manager её увидит. Тогда нажатие поглощается операционной системой, команда просто не выполняется, и на экране нет ни слова о причине. Теперь список сочетаний в *Настройках* сверяет каждое назначение с операционной системой и помечает уже занятые; редактор сочетаний показывает то же предупреждение при записи новой комбинации. Назначения по умолчанию не меняются, и предупреждение никогда не блокирует сохранение — оно лишь говорит, что клавиша сработает, пока другая программа не запущена.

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

**Summary:** Теперь изображения можно поворачивать и отражать прямо из контекстного меню, и изменение сохраняется сразу; значок, закреплённый на панели задач, переживает обновление; а контекстное меню глобального поиска вернулось вместе с пунктом «Открыть содержащую папку».

### What changed

**Новое:** Поворачивать и отражать изображение прямо из его контекстного меню. Когда выбран один файл изображения, в контекстном меню появляются пункты *Повернуть влево*, *Повернуть вправо*, *Отразить по горизонтали* и *Отразить по вертикали*. Выбор любого из них правит изображение и сразу же записывает его обратно в тот же файл: без диалогов, без «Сохранить как» и без второго подтверждения. Поворот и отражение — взаимно обратные операции, поэтому исходный вид всегда можно вернуть, повторив противоположное действие. Четыре пункта показываются только для одного изображения: не для папок, не при выборе нескольких файлов и не для SVG.

**Исправлено:** Закреплённый на панели задач значок больше не исчезает после обновления. При установке новой версии старый деинсталлятор запускался так, будто вы собирались удалить программу, и заодно снимал закрепление на панели задач. Теперь при установке поверх существующей версии старый деинсталлятор передаёт программу, а не прибирается: закрепление, ярлык в меню «Пуск» и запись автозапуска остаются на месте. Намеренная деинсталляция по-прежнему удаляет их.

**Исправлено:** У результатов глобального поиска снова есть контекстное меню. Список результатов переписали в облегчённый вид, и вместе с ним исчезло меню: щелчок правой кнопкой по результату ничего не делал, а пункт «Открыть содержащую папку» — тот, что переходит в папку файла и выделяет его, — тоже пропал. Меню вернулось, в нём тот элемент, на который вы реально нажали правой кнопкой, и оно понимает, что перед ним результаты поиска: «Открыть в содержащей папке» открывает папку в панели навигации рядом и выделяет там файл, а «Открыть папку с файлом» передаёт расположение Проводнику Windows. Пункты, которые в панели работать не могут, опускаются, а не показываются вхолостую.

**Улучшено:** редактирование большого изображения больше не подвешивает окно. Работа идёт в фоне, уведомление показывает прогресс до повторного сохранения, а повреждённый файл сообщает о проблеме вместо того, чтобы уронить приложение.

## [3.8.0] - October 2026

**Summary:** Облик «архивной бумаги» прошёл второй круг работы. В двух темах *Warm Paper* основная область стала светлее и менее насыщенной, все значки нарисованы светлым бежевым штрихом, у значков папок появился приглушённый зелёный акцент, неактивные вкладки потемнели и получили светлую бежево-серую кромку, заголовок списка лёг на более тёмную основу с линиями сверху и снизу, а папки и файлы больше не делят одну подложку. В теме *Яркая энергия* кнопки панели инструментов окрашены по назначению, вкладки подстраиваются под заголовок, а значок приложения перерисован в палитре тёплой бумаги. Расширение *Следить за путями* снова работает после обновления.

### What changed

**Улучшено: темы *Warm Paper* подправлены во второй раз.** Основная область светлее и менее насыщена, чем раньше. Все значки нарисованы одним светлым бежевым штрихом, у значков папок есть приглушённый зелёный акцент, неактивные вкладки потемнели и получили светлую бежево-серую кромку, заголовок списка лежит на более тёмной подложке с линиями сверху и снизу, а полоса значков слева — тёмная краска со светлыми значками поверх.

**Улучшено: кнопки панели инструментов окрашены по назначению.** В теме *Яркая энергия* у каждой кнопки в правом верхнем углу свой цвет — разделённый вид, дерево папок, сведения, сравнение, ещё, расширения, поиск, создать, фильтр — и кнопки слева в адресной строке (назад, вперёд, вверх, домой) тоже получают по своему цвету. Каждый цвет рассчитан по строке заголовка своей темы, поэтому ни один значок не опускается ниже 3 : 1, которых требуют графические элементы без текста.

**Улучшено: вкладка занимает ровно столько ширины, сколько нужно её заголовку.** Раньше все вкладки были одной ширины: короткое название оставляло пустоту, а длинное сжималось. Теперь вкладка растёт вместе с заголовком до предела, и всё ещё слишком длинный заголовок обрезается многоточием.

**Улучшено: строка папки и строка файла больше не лежат на одной подложке.** В режиме списка строка папки получает собственный, чуть более тёплый оттенок, а файлы остаются на ровной поверхности, так что длинный список читается по форме, а не построчно.

**Изменено: значок приложения перерисован в палитре тёплой бумаги.** Для тёмной полосы в интерфейсе это светлая папка с тёмной краской альфа поверх; для установщика и панели задач — тёмная папка со светлой альфой.

**Исправлено: расширение *Следить за путями* снова работает после установки или обновления.** Шаг удаления в установщике отключал запланированную задачу расширения, а шаг установки только запускал её — для отключённой задачи это не может сработать. Теперь установщик сначала включает задачу, а потом запускает, так что после обновления расширение возвращается само. Если оно всё же не отвечает, перезапустите приложение один раз.

**Исправлено: скрипт установки расширения больше не пишет испорченное название.** Тире в названии хранилось как обычный символ и читалось в кодовой странице системы, поэтому в Windows с другим языком название в списке расширений превращалось в кашу. Теперь скрипт — чистый ASCII, тире создаётся во время выполнения, а уже испорченное название он чинит.

## [3.7.0] - October 2026

**Summary:** Фирменные темы получили глубину. *Warm Paper* больше не читается как один ровный кремовый лист: полоса значков слева, вкладки открытых каталогов, активная вкладка, дерево каталогов, панель сведений справа и столбец навигации на странице настроек — у каждого своя тонкая грань, а дерево каталогов чередует их построчно. *Яркая энергия* теперь красит значки панели инструментов в разные цвета вместо одного серого, а режим списка показывает ту же цветную полосу слева у каждой записи, которую режим миниатюр уже имел. *Как в системе* сохранён как постоянная холодная тема под названием *Холодная сосна*, прозрачность наложения по умолчанию теперь равна 5 %, а весь набор переработан так, что и светлый, и тёмный держатся вместе.

### What changed

**Улучшено: у тем появилась глубина вместо одного ровного цвета.** Окно было единым кремовым полем, и различать всё приходилось только по тексту. Теперь у каждой области своя грань, так что глаз различает их, не читая: полоса значков слева — самая тёмная поверхность, вкладки каталогов, которые вы открыли, проходят через второй и третий тон, активная вкладка поднята над ними, дерево каталогов чередует два оттенка построчно, панель сведений справа отступает на шаг назад, а столбец навигации на странице настроек имеет собственный оттенок. Полосы прокрутки дерева каталогов окрашены в семейство цветов тёплой бумаги, а не в системный серый.

**Улучшено: значки панели инструментов в *Яркая энергия* получили разные цвета.** Значки на панели инструментов обозревателя файлов были нарисованы одним и тем же оттенком серого, из-за чего ряд читался как одна размытая полоса. В *Яркая энергия* они теперь окрашиваются в разные цвета по тому, что делают, так что нужную кнопку можно найти с одного взгляда. Две темы *Warm Paper* сохраняют свой спокойный серый — в этом их смысл.

**Улучшено: режим списка показывает цветную полосу слева.** В режиме миниатюр у каждой записи уже была цветная полоса вдоль левого края. В режиме списка она была лишь меткой для записей, помеченных для копирования или перемещения. Теперь тип записи — каталог, изображение, видео, аудиофайл, документ, архив — показан цветом этой полосы в обоих режимах, так что оба режима читаются одинаково.

**Изменено: *Как в системе* теперь постоянная холодная тема под названием *Холодная сосна*.** Следование операционной системе делало приложение разным на каждой машине, а для фирменной темы это не то, что нужно. Окно выбора темы больше не предлагает её; вместо неё там *Холодная сосна* — спокойная сине-зелёная тема, которая везде выглядит одинаково и уверенно стоит в списке рядом с тёплыми. Новая установка открывается в *Тёплая бумага · Светлая*. Если сохранённая тема была *Как в системе*, при следующем запуске приложение перенесёт вас в *Холодная сосна*, а остальные настройки оставит как есть.

**Изменено: прозрачность наложения по умолчанию — 5 %.** Визуальные эффекты в настройках можно было сделать настолько сильными, насколько хотелось, но значение по умолчанию было слишком сильным, чтобы спокойно читать текст поверх них. Теперь они начинаются с 5 % — эффект остаётся заметным и не мешает.
## [3.6.7] - October 2026

**Summary:** Окно выбора темы стало короче, а оформление по умолчанию изменилось. Шесть тем в стиле macOS Finder и недоделанная встроенная *Светлая* удалены; теперь приложение запускается в *Тёплой бумаге (светлой)* — одной из новых фирменных тем. *Тёмная* и *Как в системе* остались без изменений.

### What changed

**Изменено: меньше тем и новая тема по умолчанию.** Раньше окно выбора предлагало двенадцать встроенных оформлений. Шесть тем в стиле macOS Finder (macOS Native, Refined Modern и Translucent Glass, каждая в светлом и тёмном варианте) удалены, как и встроенная *Светлая*, всё ещё помеченная как находящаяся в разработке. Остались *Тёмная*, *Как в системе* и три фирменные темы: *Тёплая бумага (светлая)*, *Тёплая бумага (тёмная)* и *Vivid*. *Тёплая бумага (светлая)* теперь используется по умолчанию: свежая установка запускается именно в ней, а Ctrl+T переключает между ней и *Тёмной*. Если сохранённая тема была одной из удалённых, при следующем запуске приложение перенесёт вас в *Тёплую бумагу (светлую)* и не тронет остальные настройки.

## [3.6.6] - October 2026

**Summary:** Обновление больше не срывается, пока приложение ещё запущено. При установке новой версии поверх старой установка могла остановиться с сообщением «Uninstall was not successfully» — даже после того, как вы нажимали «ОК» в запросе закрыть работающее приложение: старый деинсталлятор просил приложение закрыться, но никогда не ждал, пока оно действительно завершится, а затем спрашивал у операционной системы, не используется ли ещё установленная программа, — ответ по-прежнему был «да», и он сдавался. Теперь установщик закрывает приложение сам и ждёт, пока файл программы действительно освободится, и только потом вызывает старый деинсталлятор, так что этот вопрос даже не возникает.

### What changed

**Исправлено: Путь обновления запускает деинсталлятор, опубликованный вместе с предыдущей версией, и этот деинсталлятор уже нельзя изменить — он как раз и находится на тех самых машинах, которые обновляются. Он просил работающее приложение закрыться, сразу возвращался, а примерно через две секунды спрашивал у операционной системы, не используется ли ещё установленная программа. Ответ по-прежнему был «да», поэтому он показывал «Приложение запущено, нажмите ОК, чтобы завершить»; даже после нажатия «ОК» завершение могло не удаться, деинсталлятор прерывался с ошибкой, а установщик сообщал об ошибке удаления. Теперь установщик закрывает приложение сам и ждёт, пока файл программы можно будет открыть монопольно — это доказательство того, что его больше не держит ни один процесс, — и только затем вызывает старый деинсталлятор. Ожидание происходит в обе стороны: один раз перед установкой и один раз перед удалением. В результате вопрос даже не задаётся, и обновление продолжается само.**

**Новое: три фирменные темы.** В окне выбора темы появились ещё три оформления. *Тёплая бумага (светлая)* заливает всё окно кремовым фоном, карточки почти без скруглений, разделители — как волосок, а мелкие заголовки набраны антиквой. *Тёплая бумага (тёмная)* — та же идея в темноте: вместо привычного холодного серого тёплый почти чёрный. *Vivid* — самая громкая: карточки с более круглыми углами, слева тёмно-стальная полоса значков, у левого края каждой карточки — цветная полоса, акцент — электрический фиолетовый. Ни одна из трёх не меняет разметку: полоса значков остаётся ровно такой же ширины, панели сохраняют свои размеры, ни один элемент управления не сдвигается. Стальной синий марки, которого не было ни в одной из шести встроенных тем, теперь виден в строке состояния и в панели сведений.

## [3.6.5] - October 2026

**Summary:** Два видимых изменения. Теперь все стандартные фоны входят в установочный пакет и переключаются мгновенно: обложка домашней страницы перерисовывается сразу, как только вы выбрали картинку, вместо ожидания загрузки, которая могла бы так и не закончиться. И в списке тем теперь шесть оформлений в духе Finder из macOS - светлых и тёмных, рядом с теми, что были и раньше.

### What changed

**Исправлено: обложка домашней страницы меняется сразу после выбора фона.** Щелчок по обложке открывал менеджер фонов, но выбор картинки в нём не давал никакого видимого результата: снимок оставался прежним. Причина была в том, что все стандартные фоны всё ещё загружались из сети в момент щелчка, поэтому смена либо занимала долгое время, либо не происходила вовсе. Теперь все они внутри установочного пакета (21 изображение, около 24 МБ), список открывается без единого сетевого запроса, а обложка перерисовывается за долю секунды: около 240 мс на тестовой машине.

**Добавлено: шесть тем в духе Finder из macOS.** В списке тем теперь три новых оформления, каждое в светлой и тёмной версии, и их можно в любой момент менять местами с уже существующими. *macOS Native* - самое сдержанное: белое окно, светло-серая боковая панель, системный синий, волосяные разделители. *Refined Modern* сохраняет почти чёрный акцент, который всегда был у приложения, и меняет саму многослойность: больше скруглений, мягче тени, больше воздуха. *Translucent Glass* позволяет видеть изображение за окном сквозь меню и всплывающие панели. Три темы, которые были и раньше - Светлая, Тёмная и Как в системе, - остались ровно такими же.

## [3.6.4] - October 2026

**Summary:** Три вещи, одна из них невидима. Приложение теперь занимает заметно меньше памяти - на той же машине, той же учётной записи и том же диске рабочее множество при холодном старте падает с 961,2 МБ до 742,8 МБ (-22,7 %), а кэш на диске - с 805,58 МБ до 66,21 МБ (-91,8 %). Падение процесса отрисовки WebView2 больше не оставляет белое окно: сторож перезагружает страницу сам и просит перезапустить программу, только если страница не вернулась. И глобальный поиск больше не пуст на коротких запросах: «pdf», «doc» или «095» раньше часто не находили ничего.

### What changed

**Улучшено: приложение занимает заметно меньше памяти.** Кэш миниатюр в интерфейсе больше не пересобирается с нуля при каждом изменении вида (процесс отрисовки отдаёт 68 МБ - почти всё уменьшение отсюда), скрытое окно Quick View больше не запускается заранее (целый процесс отрисовки WebView2 меньше), а ряд структурных изменений (индекс поиска, наблюдение за каталогами, виртуализированный список) закрывает остальное. Накопившийся кэш миниатюр и индекса поиска тоже очищен: 739 МБ освобождено на диске, при необходимости они собираются заново.

**Добавлено: падение WebView2 восстанавливается само.** Когда процесс отрисовки умирал, окно оставалось белым, и единственный выход был - запустить программу заново. Теперь за ним следит сторож: если процесс отрисовки исчезает или интерфейс не отправляет сигнал жизни дольше 20 секунд, страница перезагружается. Если она вернулась - ничего не происходит. Если нет - системный диалог предлагает перезапустить программу, один раз за сбой.

**Исправлено: короткие запросы в глобальном поиске ничего не находили.** Поиск по «pdf», «doc» или «095» обычно возвращал пустой список. Подсчёт очков выходил рано по условию «имя содержит запрос», поэтому сравнение по токенам не происходило: попадание настолько очевидное, как «doc» в «report.docx», набирало лишь 0,845, тогда как порог для трёхсимвольного запроса равен 0,9 - и совпадение отбрасывалось, поиск по расширениям оказывался почти пустым. Теперь оба пути сохраняют больший из двух баллов, поэтому совпадение, не стоящее в начале имени, проходит порог. Сам порог не меняется: нечёткий поиск по коротким запросам остаётся столь же строгим.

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

**Краткое описание:** Интеграция с системным буфером обмена, рамочное выделение, связанный режим разделённого просмотра, работа со ссылками, ZIP-архивы с паролем, системное окно «Свойства» в Windows, новые возможности API расширений, поддержка иврита и улучшения навигатора.

- [Новые функции](#новые-функции)
  - [Интеграция системного буфера обмена](#интеграция-системного-буфера-обмена)
  - [Рамочное выделение](#рамочное-выделение)
  - [Связанный режим разделённого просмотра](#связанный-режим-разделённого-просмотра)
  - [Работа со ссылками](#работа-со-ссылками)
  - [Системное окно «Свойства»](#системное-окно-свойства)
  - [Изменение размера и порядка столбцов списка](#изменение-размера-и-порядка-столбцов-списка)
  - [Корневой адрес «Места»](#корневой-адрес-места)
- [Расширения](#расширения)
  - [API и интерфейсы расширений](#api-и-интерфейсы-расширений)
- [Новые настройки](#новые-настройки)
- [Новые сочетания клавиш](#новые-сочетания-клавиш)
- [Новые языки](#новые-языки)
- [Улучшения UX](#улучшения-ux)
  - [Распаковка архивов](#распаковка-архивов)
  - [Сортировка в сетке](#сортировка-в-сетке)
  - [Расширения оболочки](#расширения-оболочки)
  - [Состояние сеанса](#состояние-сеанса)
  - [Производительность навигатора](#производительность-навигатора)
  - [Главная страница и контекстные меню](#главная-страница-и-контекстные-меню)
- [Улучшения интерфейса](#улучшения-интерфейса)
- [Исправления ошибок](#исправления-ошибок)

### Новые функции

#### Интеграция системного буфера обмена

Копируйте и вставляйте файлы, папки и изображения между Sigma File Manager и другими приложениями через системный буфер обмена.

- **Обмен файлами между приложениями**: копируйте или вырезайте элементы в SFM и вставляйте их, например, в Проводник либо вставляйте в навигатор с помощью `Ctrl+V` пути и файлы, скопированные в других приложениях;
- **Вставка изображений**: вставляйте изображения, скопированные из браузеров и других приложений, прямо в папку;
- **Разрешение конфликтов**: если вставляемые элементы уже существуют, выберите `Переименовать` или `Объединить`; для отдельных файлов доступны варианты Заменить, Пропустить, Оставить оба и Применить ко всем;
- **Панель буфера обмена**: при желании показывайте на панели инструментов изображения и пути к файлам, скопированные в других приложениях;

Видимость панели можно настроить в `Настройки > Внешний вид интерфейса > Буфер обмена`. Вставка через `Ctrl+V` работает и при скрытой панели.

![system-clipboard](./public/changelog/assets/2.2.0/system-clipboard.webp)

#### Рамочное выделение

Протяните рамку по пустой области навигатора, чтобы выделить несколько элементов.

- **Клавиши-модификаторы**: удерживайте `Ctrl` или `Shift`, чтобы добавить элементы к текущему выделению; удерживайте `Alt`, чтобы изменить выделение на противоположное;
- **Удобное начало выделения**: при необходимости увеличьте отступы в списке и сетке, чтобы рамку было проще начать с пустого места;

Включите в `Настройки > Общие > Вид файлов > Включить рамочное выделение`.

![box-selection](./public/changelog/assets/2.2.0/box-selection.webp)

#### Связанный режим разделённого просмотра

Новый режим разделённого просмотра `Связанный` упрощает работу со столбцами: при выборе папки в первой панели её содержимое отображается во второй.

Независимый режим `Разделённый` работает как прежде. Режим можно выбрать в меню параметров навигатора, в пункте `Режим разделённого вида`, а сам разделённый просмотр включается сочетанием `Ctrl+S`.

Значок информационной панели также обновлён, чтобы его было легче отличить от значка разделённого вида.

![linked-split-view](./public/changelog/assets/2.2.0/linked-split-view.webp)

#### Работа со ссылками

Создавайте ссылки файловой системы и просматривайте сведения о них прямо в навигаторе.

- **Создание ссылок**: создавайте символические ссылки, ярлыки, жёсткие ссылки и точки соединения из контекстного меню (`Создать ссылку`);
- **Сведения о ссылках**: добавляйте в список столбцы Тип, Ссылки, Цель ссылки и Состояние ссылки (`Действительна`, `Повреждена`, `Неизвестно`, `Не поддерживается`);
- **Открытие ссылок**: ярлыки каталогов и символические ссылки на папки открывают целевые каталоги в навигаторе; остальные цели открываются приложением по умолчанию;

![link-handling](./public/changelog/assets/2.2.0/link-handling.webp)

#### Системное окно «Свойства»

В Windows системное окно «Свойства» для выбранных элементов теперь можно открыть из контекстного меню, меню действий, сочетанием `Alt+Enter` или двойным щелчком с зажатой клавишей `Alt`.

![native-properties](./public/changelog/assets/2.2.0/native-properties.webp)

#### Изменение размера и порядка столбцов списка

Ширину и порядок столбцов списка теперь можно настроить под свои задачи.

- **Изменение размера**: перетаскивайте края столбцов, чтобы менять ширину;
- **Порядок и видимость**: настраивайте порядок и видимость во всплывающем меню `Столбцы` в заголовке списка;
- **Параметры ширины**: `Заполнить доступную ширину` и `Задать минимальные ширины`;

![list-column-resize](./public/changelog/assets/2.2.0/list-column-resize.webp)

#### Корневой адрес «Места»

Новый корневой адрес `Места` объединяет диски и виртуальные расположения, чтобы между ними было проще переключаться.

- **Адресная строка**: перейдите на уровень выше из корня диска либо откройте `Места` из адресной строки или редактора адреса;
- **Избранное и теги**: адрес `Места` можно добавить в избранное и пометить тегами, как обычный каталог;
- **Разделённый вид**: особенно удобно для переключения дисков между панелями, не покидая навигатор;

![root-locations-address](./public/changelog/assets/2.2.0/root-locations-address.webp)

### Расширения

#### API и интерфейсы расширений

Расширениям теперь доступно больше возможностей приложения и компонентов интерфейса.

- **Локальные исполняемые файлы**: настройте автоматическую установку зависимостей расширения или выберите локальные исполняемые файлы вручную (`Расширения > Зависимости`);
- **HTTP-запросы**: расширения могут выполнять HTTP-запросы к хостам, разрешённым их манифестом;
- **Управление видом**: расширения могут менять компоновку и сортировку навигатора, если им предоставлено соответствующее разрешение;
- **API буфера обмена**: расширения с соответствующим разрешением могут читать и изменять содержимое буфера обмена;
- **Представление «список и сведения»**: новый шаблон интерфейса расширения со списком, поиском и панелью сведений;

![extension-local-binaries](./public/changelog/assets/2.2.0/extension-local-binaries.webp)

![extension-dependency-config](./public/changelog/assets/2.2.0/extension-dependency-config.webp)

![extension-list-detail](./public/changelog/assets/2.2.0/extension-list-detail.webp)

![extension-http-api](./public/changelog/assets/2.2.0/extension-http-api.webp)

### Новые настройки

- **Включить рамочное выделение**: протяните рамку по пустому месту, чтобы выделить несколько элементов;
  `Настройки > Общие > Вид файлов > Включить рамочное выделение`
- **Увеличить промежутки в виде файлов**: увеличить отступы в списке и сетке, чтобы рамочное выделение было проще начать;
  `Настройки > Общие > Вид файлов > Увеличить промежутки в виде файлов`
- **Хранить окно быстрого просмотра в памяти**: не выгружать окно быстрого просмотра, чтобы оно открывалось мгновенно (используется около 200 МБ);
  `Настройки > Общие > Производительность > Хранить окно быстрого просмотра в памяти`
- **Хранить окно печати в памяти**: не выгружать окно печати, чтобы оно открывалось мгновенно (используется около 200 МБ);
  `Настройки > Общие > Производительность > Хранить окно печати в памяти`
- **Панель буфера обмена для внешних изображений**: показывать панель буфера обмена для изображений, скопированных в других приложениях;
  `Настройки > Внешний вид интерфейса > Буфер обмена`
- **Панель буфера обмена для внешних путей**: показывать панель буфера обмена для путей файлов, скопированных в других приложениях;
  `Настройки > Внешний вид интерфейса > Буфер обмена`
- **Динамический размер информационной панели**: автоматически подстраивать размер панели; ручное изменение размера отключает эту возможность;
  `Настройки > Внешний вид интерфейса > Информационная панель > Динамический размер информационной панели`
- **Полноразмерные изображения в информационной панели**: показывать в области предпросмотра изображения в полном разрешении;
  `Настройки > Внешний вид интерфейса > Информационная панель > Показывать изображение в полном размере в области предпросмотра информационной панели`
- **Отключать звук предпросмотра видео по умолчанию**: воспроизводить видео без звука при просмотре файлов в информационной панели;
  `Настройки > Внешний вид интерфейса > Информационная панель > Отключать звук предпросмотра видео по умолчанию`
- **Автоматически воспроизводить предпросмотр видео**: запускать видео в информационной панели сразу после выбора;
  `Настройки > Внешний вид интерфейса > Информационная панель > Автоматически воспроизводить предпросмотр видео`

### Новые сочетания клавиш

- **Системное окно «Свойства»** (`Alt+Enter`): открыть системное окно «Свойства» для выбранных элементов в Windows;

### Новые языки

- **Иврит** (`עברית`): полный перевод с поддержкой интерфейса справа налево (`Настройки > Общие > Язык`);

### Улучшения UX

#### Распаковка архивов

Теперь можно распаковывать зашифрованные ZIP-архивы и архивы с именами файлов в кодировках, отличных от UTF-8.

- **ZIP с паролем**: если архив зашифрован, при распаковке появится запрос пароля;
- **Кодировка имён файлов**: выберите кодировку в окне `Параметры распаковки архива`; сначала используется автоопределение, а региональные кодировки сгруппированы в списке запасных вариантов;

![archive-extraction-options](./public/changelog/assets/2.2.0/archive-extraction-options.webp)

![archive-extraction-encoding](./public/changelog/assets/2.2.0/archive-extraction-encoding.webp)

#### Сортировка в сетке

В меню параметров навигатора появились отдельные настройки сортировки для сетки.

- **Сортировать по**: Имя, Элементы, Размер, Изменён, Создан, Теги, Тип, Ссылки и Статус ссылки;
- **Направление**: порядок по возрастанию или убыванию сохраняется отдельно от сортировки списка;

![grid-sorting](./public/changelog/assets/2.2.0/grid-sorting.webp)

#### Расширения оболочки

В разделе `Расширения оболочки` контекстного меню теперь доступны современные команды оболочки, зарегистрированные другими приложениями.

![shell-extensions](./public/changelog/assets/2.2.0/shell-extensions.webp)

#### Состояние сеанса

При возвращении к странице или панели в рамках одного сеанса восстанавливаются положения прокрутки и активные вкладки.

#### Производительность навигатора

Просмотр больших папок и каталогов с медиафайлами стал быстрее и требует меньше памяти.

- **Первое открытие**: каталоги быстрее загружаются при первом открытии;
- **Загрузка значков**: пользовательские и системные значки появляются с меньшей задержкой;
- **Прокрутка списка**: списки в больших каталогах прокручиваются плавнее;
- **Предпросмотр медиафайлов**: изображения, GIF и видео отображаются отзывчивее и требуют меньше памяти;
- **Индексация**: глобальный поисковый индекс создаётся стабильнее;

#### Главная страница и контекстные меню

- **Отключить**: отключайте сетевые или съёмные точки монтирования из контекстного меню, когда это поддерживается;
- **Закрыть все дубликаты**: пункт меню вкладки `Закрыть все дубликаты` теперь закрывает в рабочей области все вкладки с повторяющимися путями, а не только копии текущей вкладки;
- **Очистка правым щелчком**: щелчок правой кнопкой по пустому фону навигатора очищает текущее выделение перед открытием фонового меню;
- **Действия на главной странице**: контекстное меню закрывается после выбора действия, команда `Открыть в новой вкладке` открывает навигатор, а новая вкладка автоматически появляется в видимой области;
- **Область перетаскивания окна**: в заголовках в стиле Linux область перетаскивания теперь проходит через кнопки панели инструментов, поэтому окно проще перемещать;

![window-drag-region](./public/changelog/assets/2.2.0/window-drag-region.webp)

### Улучшения интерфейса

- **Индикатор активной панели**: более заметный маркер активной панели в строке состояния при включённом разделённом виде;
- **Изменяемая информационная панель**: перетаскивайте границы, чтобы менять ширину панели и соотношение областей предпросмотра и сведений;
- **Компактная информационная панель**: более плотная компоновка свойств в информационной панели;
- **Действия контекстного меню**: команда `Редактировать карточку` теперь отображается отдельной кнопкой, а все кнопки действий стали компактнее;
- **Оформление навигатора**: улучшены адаптивная компоновка, оформление активных вкладок в разделённом виде и представление расширений в палитре команд;
- **Интерфейс справа налево**: улучшено выравнивание элементов для языков с письмом справа налево;

![resizable-info-panel](./public/changelog/assets/2.2.0/resizable-info-panel.webp)

![compact-info-panel](./public/changelog/assets/2.2.0/compact-info-panel.webp)

### Исправления ошибок

- **Поиск при вводе**: исправлена ошибка, из-за которой быстрый поиск не включался при нелатинской раскладке клавиатуры;
- **Загрузка каталогов**: устранено изменение порядка элементов после завершения загрузки каталога;
- **Пользовательские значки**: сокращена заметная задержка при загрузке пользовательских значков;
- **Карточки сетки**: исправлено изменение размера карточек сетки во время загрузки;
- **Полоса прокрутки сетки**: исправлено скрытие полосы прокрутки сетки за фиксированными заголовками;
- **Быстрое выделение**: устранена ошибка, из-за которой быстрое выделение иногда открывало файл;
- **Сочетание для терминала**: `Alt+T` теперь открывает терминал для выбранного элемента, а не для текущего каталога;
- **Открытие файлов**: файлы больше не запускаются с неверным рабочим каталогом;
- **Общие ресурсы SMB**: восстановлено открытие файлов в общих папках SMB;
- **Пути WSL**: исправлена обработка UNC-путей WSL в Windows; адрес `//wsl.localhost` теперь распознаётся как виртуальный список дистрибутивов;
- **Файловый менеджер по умолчанию**: настройка остаётся доступной для прямых установок Windows; в версии из Microsoft Store она теперь отмечена как недоступная;
- **AppImage (Linux)**: исправлено `Could not create default EGL display: EGL_BAD_PARAMETER`;
- **Установка расширений (Linux)**: исправлена установка пакетов расширений, состоящих из нескольких файлов;
- **Сведения о расширении**: исправлено выравнивание страницы обзора;
- **Пробуждение устройства**: исправлено зависание приложения в состоянии загрузки после пробуждения устройства;
- **Уведомления об обновлениях**: устранено появление уведомлений о ещё не выпущенных версиях;
- **Интерфейс справа налево**: исправлены ошибки компоновки;
- **Переводы**: исправлены отсутствующие и неверные строки перевода;

---

## [2.1.0] - May 2026

**Краткое описание:** Повышенная производительность навигатора, создаваемые миниатюры, темы из расширений, печать, предпросмотр файлов, новые сочетания клавиш, улучшенный редактор адреса, обновлённый центр состояния и более удобная работа с вкладками и навигацией.

- [Новые функции](#новые-функции)
  - [Печать](#печать)
  - [Перетаскивание файлов на вкладки](#перетаскивание-файлов-на-вкладки)
  - [Предпросмотр файлов в информационной панели](#предпросмотр-файлов-в-информационной-панели)
  - [Столбцы списка навигатора](#столбцы-списка-навигатора)
- [Расширения](#расширения)
  - [Темы приложения из расширений](#темы-приложения-из-расширений)
  - [Темы значков из расширений](#темы-значков-из-расширений)
- [Новые настройки](#новые-настройки)
- [Новые сочетания клавиш](#новые-сочетания-клавиш)
- [Улучшения UX](#улучшения-ux)
  - [Производительность больших каталогов](#производительность-больших-каталогов)
  - [Быстрый поиск](#быстрый-поиск)
  - [Редактор адреса](#редактор-адреса)
  - [Центр состояния](#центр-состояния)
  - [Навигация и вкладки](#навигация-и-вкладки)
  - [Управление сочетаниями клавиш](#управление-сочетаниями-клавиш)
- [Улучшения интерфейса](#улучшения-интерфейса)
- [Исправления ошибок](#исправления-ошибок)

### Новые функции

#### Печать

Печатайте выбранные файлы прямо из навигатора через контекстное меню, меню действий или `Ctrl+O`.

- **Поддерживаемые форматы**: изображения, PDF, текстовые форматы;
- **Быстрый выход**: закройте вид печати клавишей `Escape`;

![printing](./public/changelog/assets/2.1.0/printing.webp)

#### Перетаскивание файлов на вкладки

Перетаскивайте файлы или папки на вкладки, чтобы переместить или скопировать их в каталог другой вкладки.

- **Перетаскивание на вкладки**: во время перетаскивания файлов вкладки становятся доступными местами назначения;
- **Активация при наведении**: удерживайте файл над вкладкой, чтобы переключиться на неё перед отпусканием;
- **Разделённые вкладки**: группы вкладок каталогов принимают файлы как прежде, не нарушая структуру вкладок разделённого вида;

![file-drop-to-tabs](./public/changelog/assets/2.1.0/file-drop-to-tabs.webp)

#### Предпросмотр файлов в информационной панели

Информационная панель теперь показывает все типы файлов, поддерживаемые быстрым просмотром, а не только изображения и видео.

- **Предпросмотр медиафайлов**: для изображений используются созданные миниатюры, для видео и аудио доступны системные элементы управления, а PDF отображаются прямо в панели;
- **Предпросмотр текста**: текстовые файлы показываются в компактном декодированном виде с безопасным ограничением размера;
- **Неподдерживаемые форматы**: для неподдерживаемых файлов и папок по-прежнему отображаются простые значки-заглушки;

![info-panel-file-preview](./public/changelog/assets/2.1.0/info-panel-file-preview.webp)

#### Столбцы списка навигатора

В списке появились новые дополнительные столбцы и более удобное управление метаданными.

- **Столбец «Создан»**: показывать и сортировать по дате создания;
- **Столбец «Теги»**: показывать теги прямо в виде списка и добавлять, удалять или редактировать теги из столбца;

![navigator-list-columns](./public/changelog/assets/2.1.0/navigator-list-columns.webp)

### Расширения

#### Темы приложения из расширений

Расширения теперь могут добавлять полноценные цветовые темы приложения. Установленные темы появляются в списке выбора.

#### Темы значков из расширений

Расширения теперь могут добавлять темы значков папок и файлов в навигатор.

- **Отдельный выбор**: выбирайте темы значков папок и файлов независимо в `Настройки > Внешний вид > Тема значков`;
- **Встроенные темы и темы расширений**: используйте стандартную или системную тему значков либо любую тему из включённого расширения;
- **Правила выбора значков**: темы могут назначать значки по расширению и имени файла, имени папки и состоянию её раскрытия;

### Новые настройки

- **Полужирный текст активной вкладки**: выделить заголовок активной вкладки полужирным шрифтом (`Настройки > Вкладки > Внешний вид вкладок > Полужирный текст активной вкладки`);

![bold-active-tab-text-setting](./public/changelog/assets/2.1.0/bold-active-tab-text-setting.webp)

### Новые сочетания клавиш

- **Переключить разделённый вид** (`Ctrl+S`): показать или скрыть разделённый вид в навигаторе;
- **Восстановить закрытую вкладку** (`Ctrl+Shift+T`): восстановить последнюю закрытую группу вкладок;
- **Создать файл / каталог** (`Ctrl+Shift+M` / `Ctrl+Shift+N`): создать новый файл или каталог в текущем каталоге;
- **Печать выбранного файла** (`Ctrl+O`): напечатать выбранный файл;
- **Открыть скопированный путь** (`Ctrl+Shift+V`): открыть допустимый путь из буфера обмена;
- **Переключение страниц** (`Alt+1` - `Alt+5`): переключаться между Главной, Навигатором, Панелью управления, Настройками и Расширениями;
- **История каталога** (`Alt+Left` / `Alt+Right`): назад или вперёд по истории навигатора;
- **Перейти в родительский каталог** (`Alt+Up`): перейти в родительский каталог;
- **Кнопки истории мыши** (`Mouse Button 4` / `Mouse Button 5`): навигация назад и вперёд боковыми кнопками мыши;

![create-file-directory-shortcuts](./public/changelog/assets/2.1.0/create-file-directory-shortcuts.webp)

![navigator-shortcuts](./public/changelog/assets/2.1.0/navigator-shortcuts.webp)

### Улучшения UX

#### Производительность больших каталогов

Навигация, быстрый поиск и папки с большим количеством медиафайлов стали отзывчивее и требуют меньше памяти.

- **Создаваемые миниатюры**: для изображений и видео создаются уменьшенные миниатюры, поэтому каждой карточке файла больше не приходится загружать исходный медиафайл целиком;
- **Прогрессивные изображения**: карточки изображений в сетке могут показывать размытую миниатюру низкого разрешения, пока не готова итоговая;
- **Отмена создания миниатюр**: обработка прекращается при смене папки или набора видимых элементов;
- **Производительность отрисовки**: содержимое больших каталогов отрисовывается эффективнее, а быстрый просмотр использует созданные миниатюры и виртуальный список;

![low-res-image-thumbnail-preview](./public/changelog/assets/2.1.0/low-res-image-thumbnail-preview.webp)

#### Быстрый поиск

У быстрого поиска теперь два режима: пассивный и активный:

- **Пассивный режим**: включается автоматически при вводе текста, фильтрует элементы без перехода к полю поиска и не мешает навигации.
- **Активный режим**: включается сочетанием `Ctrl+F`, переводит фокус в поле поиска и приостанавливает навигацию, но позволяет точнее редактировать запрос.

Другие изменения:

- **Фильтрация при вводе**: буквенно-цифровые клавиши всегда запускают быстрый поиск в пассивном режиме на активной панели;
- **Навигация с клавиатуры**: первый найденный элемент выбирается автоматически;
- **Всплывающее окно**: окно быстрого поиска стало компактнее и меньше перекрывает содержимое каталога;

![quick-search](./public/changelog/assets/2.1.0/quick-search.webp)

#### Редактор адреса

Редактор адреса теперь служит универсальным средством быстрого перехода к файлам и папкам.

- **Файлы и каталоги**: открывайте файлы, а также каталоги из редактора адреса;
- **Частые пути**: используйте отдельный режим для быстрого открытия часто посещаемых расположений;
- **Подсказки**: выбирайте элементы каталога, точные совпадения, недавние пути, элементы с тегами, пользовательские папки и системные диски;
- **Действия с клавиатуры**: переходите назад, вперёд и вверх, а также показывайте выбранный элемент в родительском каталоге;

![address-editor](./public/changelog/assets/2.1.0/address-editor.webp)

#### Центр состояния

Центр состояния теперь представлен компактным виджетом на панели инструментов с более понятной группировкой операций.

- **Счётчик активных операций**: кнопка на панели инструментов разворачивается в компактный индикатор с числом выполняемых операций;
- **Группы операций**: активные и завершённые операции разделены, а завершённые собраны в сворачиваемом разделе;
- **Отменить все**: все активные операции можно одновременно отменить из заголовка раздела;
- **Карточки операций**: тип и состояние отображаются понятнее, например `Копирование | Успех` или `Архив | Ошибка`;
- **Восстановление буфера обмена**: после постановки операции вставки в очередь буфер обмена очищается, а при сбое его содержимое восстанавливается;

![status-center](./public/changelog/assets/2.1.0/status-center.webp)

#### Навигация и вкладки

Навигация и поведение вкладок стали предсказуемее.

- **Диски боковой панели**: щелчок по диску в боковой панели навигации открывает его в текущей вкладке;
- **Текущий каталог**: последний сегмент адреса стал заметнее, а щелчок по нему правой кнопкой открывает контекстное меню текущего каталога;
- **Закрытые вкладки**: восстановленные вкладки возвращаются на прежнее место, учитывают переименованные пути, а при удалённом пути открывают главную страницу;
- **Адаптивная компоновка**: кнопки навигации на панели инструментов сворачиваются раньше, адресные строки разделённого вида переходят на вторую строку в очень узких панелях, а компактные вкладки сохраняют одинаковую высоту;

![nav-sidebar-drive-current-tab](./public/changelog/assets/2.1.0/nav-sidebar-drive-current-tab.webp)

![current-directory-address-bar](./public/changelog/assets/2.1.0/current-directory-address-bar.webp)

#### Управление сочетаниями клавиш

Настройка сочетаний клавиш и разрешение конфликтов стали понятнее.

- **Несколько привязок**: назначайте несколько сочетаний одному действию;
- **Снятие назначения**: оставляйте действия без сочетаний клавиш;
- **Замена при конфликте**: заменяйте конфликтующее сочетание прямо в предупреждении о конфликте;
- **Контекстное меню**: управляйте сочетаниями из контекстного меню списка;

![shortcut-editor](./public/changelog/assets/2.1.0/shortcut-editor.webp)

#### Перетаскивание

Файлы теперь можно перетаскивать в другие приложения после переключения через Alt+Tab; больше не нужно сначала выводить указатель за пределы окна;

### Улучшения интерфейса

- **Рамка выделения**: улучшены её прозрачность и отступы, оформление заголовка панели и поведение фокуса при работе с клавиатурой;
- **Панель вкладок**: улучшены стили панели вкладок и читаемость активной вкладки;
- **Выбор темы**: улучшен дизайн выбора темы;
- **Быстрый доступ**: доработано оформление панели быстрого доступа;
- **Экран запуска**: при запуске приложения теперь отображается заставка;
- **Видимость всплывающих окон**: улучшена видимость полупрозрачных элементов всплывающих окон;
- **Подсказки**: добавлены подсказки к большему числу кнопок панели инструментов;
- **Переводы**: улучшены строки японского и вьетнамского языков и упорядочена структура локалей;

![selection-ring](./public/changelog/assets/2.1.0/selection-ring.webp)

![tab-bar-styles](./public/changelog/assets/2.1.0/tab-bar-styles.webp)

![narrow-window-layout](./public/changelog/assets/2.1.0/narrow-window-layout.webp)

### Исправления ошибок

- **Подключённые диски**: восстановлено перетаскивание файлов из подключённых сетевых дисков в другие приложения;
- **Прокрутка с клавиатуры**: первая строка больше не скрывается за закреплённым заголовком;
- **Зависание при запуске**: устранены редкие многоминутные зависания в Windows, вызванные медленными синхронными системными вызовами при запуске и проверке обновлений;
- **Распаковка архивов**: при распаковке теперь сохраняются права доступа к файлам Unix;
- **HTTP-запросы расширений**: восстановлена обработка постоянных ответов с кодами, отличными от 2xx, а ожидание перед повторной попыткой теперь можно отменить;
- **Палитра команд**: кнопка палитры команд на панели инструментов снова работает после изменения сочетания клавиш;
- **Выделение диапазона в сетке**: диапазон больше не захватывает элементы за своими границами;
- **Контекстные меню**: меню выбранного элемента и текущего каталога теперь закрываются после выбора действия;
- **Регистрация сочетаний**: исправлены ошибки регистрации сочетаний после перезагрузки окна;
- **Применение темы**: выбранная тема теперь применяется во всех окнах;
- **Перемещение в macOS**: исправлено перемещение между томами и добавлена поддержка пакетов в качестве места назначения;
- **Файловый менеджер по умолчанию**: восстановление параметров реестра Windows стало безопаснее при сбое назначения приложения по умолчанию или возврате прежних системных значений;

![keyboard-scroll-floating-header](./public/changelog/assets/2.1.0/keyboard-scroll-floating-header.webp)

---

## [2.0.0-beta.3] - April 2026

**Краткое описание:** Система расширений с маркетплейсом, обмен файлами по локальной сети, меню быстрого доступа, zip-архивы, диски WSL, редактирование тегов, улучшенный быстрый просмотр и поиск, улучшения визуальных эффектов, а также множество улучшений UX и стабильности.

- [Новые функции](#новые-функции)
  - [Система расширений](#система-расширений)
  - [Файловый менеджер по умолчанию](#файловый-менеджер-по-умолчанию)
  - [Обмен по локальной сети](#обмен-по-локальной-сети)
  - [Меню быстрого доступа](#меню-быстрого-доступа)
  - [Zip-архивы](#zip-архивы)
  - [Обнаружение дисков WSL](#обнаружение-дисков-wsl)
  - [Редактирование тегов](#редактирование-тегов)
  - [Обновления в приложении](#обновления-в-приложении)
  - [Копирование пути](#копирование-пути)
  - [Закрытие дубликатов вкладок](#закрытие-дубликатов-вкладок)
  - [Контекстные меню главной страницы и панели управления](#контекстные-меню-главной-страницы-и-панели-управления)
  - [Режим наложения визуальных эффектов](#режим-наложения-визуальных-эффектов)
- [Новые настройки](#новые-настройки)
- [Новые сочетания клавиш](#новые-сочетания-клавиш)
- [Новые языки](#новые-языки)
- [Улучшения UX](#улучшения-ux)
  - [Улучшения быстрого просмотра](#улучшения-быстрого-просмотра)
  - [Улучшения быстрого поиска](#улучшения-быстрого-поиска)
  - [Операции с файлами](#операции-с-файлами)
  - [Визуальные эффекты](#визуальные-эффекты)
- [Улучшения интерфейса](#улучшения-интерфейса)
- [Исправления ошибок](#исправления-ошибок)

### Новые функции

#### Система расширений

Полноценная система расширений с открытым маркетплейсом.

- **Маркетплейс**: просматривайте, устанавливайте и управляйте расширениями из маркетплейса;
- **Локальная установка**: вы можете устанавливать расширения из локальной папки;
- **Палитра команд**: новый способ активации команд приложения и расширений;
- **Возможности**: расширения могут регистрировать локальные и глобальные сочетания клавиш, элементы контекстного меню, настройки, целые страницы и команды;
- **Версионирование**: вы можете устанавливать разные версии расширений и включать автообновление;
- **Локализация**: расширения могут предоставлять переводы для разных языков;
- **Управление бинарными файлами**: расширения могут использовать бинарные файлы (ffmpeg, deno, node, yt-dlp, 7z и любые другие существующие бинарные файлы);
- **Изолированное выполнение**: расширения запускаются в изолированных ESM-песочницах с детальными разрешениями;

#### Файловый менеджер по умолчанию

Теперь вы можете сделать SFM файловым менеджером по умолчанию в Windows (`Настройки > Экспериментальные`). Когда эта настройка включена, большинство системных действий с файлами будут перенаправляться в SFM:

- Значок приложения Проводник;
- Сочетание клавиш `Ctrl+E`;
- Показать файл в папке;
- Показать загрузки (при скачивании файла в браузере);
- Команды терминала: "start {путь}", "code {путь}" и т.д.
- И другое;

Встроенные системные представления, такие как «Корзина», «Панель управления» и другие глубоко интегрированные программы, делегируются обратно встроенному Проводнику.

#### Обмен по локальной сети

Делитесь и транслируйте файлы и каталоги по локальной сети прямо из приложения.

Доступ к обмену по локальной сети осуществляется через кнопку на панели инструментов навигатора или через контекстное меню любого файла или каталога. Когда общий доступ активен, отображаются QR-код и ссылки для обмена. Доступны два режима:

- **Трансляция**: транслируйте файлы и каталоги на любое устройство в вашей сети через веб-браузер;
- **FTP**: обменивайтесь файлами по FTP для прямого доступа из других приложений. Вы можете как скачивать, так и загружать файлы с и на компьютер с другого устройства;

#### Меню быстрого доступа

Кнопка «Панель управления» на боковой панели теперь работает как меню быстрого доступа. При наведении на неё открывается панель с вашими Избранными и Отмеченными элементами.

Все элементы на панели являются реальными записями каталога — вы можете перетаскивать элементы, открывать контекстные меню правой кнопкой мыши и выполнять любые стандартные операции с файлами.

Можно отключить в `Настройки > Внешний вид > Открывать панель быстрого доступа при наведении`.

#### Zip-архивы

Сжимайте и распаковывайте zip-архивы прямо из меню действий файлового браузера:

- **Распаковка**: распакуйте `.zip` файл в текущий каталог или в именованную папку;
- **Сжатие**: сожмите выбранные файлы и каталоги в `.zip` архив;

#### Обнаружение дисков WSL

В Windows приложение теперь автоматически обнаруживает установленные дистрибутивы WSL и отображает их диски в навигаторе, позволяя вам просматривать файловые системы WSL нативно.

#### Редактирование тегов

Теперь вы можете редактировать названия и цвета тегов. Откройте селектор тегов на любом файле или каталоге, чтобы переименовать теги, изменить их цвет или удалить.

#### Обновления в приложении

Теперь вы можете скачивать и устанавливать обновления прямо из уведомления об обновлении, не покидая приложение.

#### Копирование пути

Добавлена опция «Копировать путь» в контекстное меню файлов и каталогов.

#### Закрытие дубликатов вкладок

Добавлена возможность закрывать дубликаты вкладок с панели вкладок, удаляя все вкладки, указывающие на один и тот же каталог.

#### Контекстные меню главной страницы и панели управления

Элементы на главной странице и панели управления теперь имеют полные контекстные меню, соответствующие функциональности навигатора.

### Новые настройки

- **Показывать медиа-баннер главной страницы**: показать или скрыть медиа-баннер главной страницы (`Настройки > Внешний вид > Медиа-баннер главной страницы`);
- **Задержка подсказок**: настройте задержку перед появлением подсказок (`Настройки > Внешний вид > Подсказки`);
- **Относительное время**: отображать недавние временные метки в относительном формате, например «5 мин назад» (`Настройки > Общие > Дата / время`);
- **Формат даты и времени**: настройте формат месяца, региональный формат, 12-часовой формат, секунды и миллисекунды (`Настройки > Общие > Дата / время`);
- **Размытие фона диалогов**: установите интенсивность размытия фона диалоговых окон (`Настройки > Внешний вид > Настройки стиля`);
- **Фильтры яркости и контрастности**: настройте фильтры яркости и контрастности для интерфейса приложения (`Настройки > Внешний вид > Настройки стиля`);
- **Яркость медиа наложения**: настройте яркость медиа наложения визуальных эффектов (`Настройки > Внешний вид > Визуальные эффекты`);
- **Режим наложения визуальных эффектов**: настройте режим смешивания для визуальных эффектов, позволяя выбрать, как фоновое медиа смешивается с интерфейсом приложения (`Настройки > Внешний вид > Визуальные эффекты`);
- **Пауза фонового видео**: приостановить баннер главной страницы и фоновое видео, когда приложение неактивно или свёрнуто (`Настройки > Внешний вид > Визуальные эффекты`);
- **Файловый менеджер по умолчанию**: установить Sigma File Manager файловым менеджером по умолчанию в Windows (`Настройки > Экспериментальные`);
- **Запуск при входе в систему**: автоматически запускать приложение при входе в систему (`Настройки > Общие > Поведение при запуске`);

### Новые сочетания клавиш

- **Копировать путь текущего каталога** (`Ctrl+Shift+C`): копировать путь текущего каталога в буфер обмена;
- **Обновить текущий каталог** (`F5`): обновить список файлов навигатора;
- **Увеличить / уменьшить масштаб** (`Ctrl+=` / `Ctrl+-`): увеличить или уменьшить масштаб интерфейса;
- **Полноэкранный режим** (`F11`): переключить полноэкранный режим;

### Новые языки

- **Хинди**;
- **Урду**;

### Улучшения UX

#### Улучшения быстрого просмотра

- **Навигация по медиа**: переключайтесь между файлами в текущем каталоге без закрытия быстрого просмотра;
- **Предпросмотр текстовых файлов**: улучшенный предпросмотр текстовых файлов с правильным определением кодировки, встроенным редактированием и рендерингом markdown;

#### Улучшения быстрого поиска

- **Все свойства**: поиск по любому свойству файла — имя, размер, количество элементов, дата изменения, создания, доступа, путь или MIME-тип (например, `modified: today`, `mime: image`);
- **Диапазоны размеров**: фильтрация по размеру с использованием сравнений и диапазонов (например, `size: >=2mb`, `size: 1mb..10mb`);

#### Операции с файлами

- **Безопасность разрешения конфликтов**: улучшена безопасность файлов в модальном окне разрешения конфликтов для предотвращения случайной потери данных;
- **Однократная вставка**: скопированные элементы можно вставить только один раз, предотвращая случайное дублирование;
- **Копирование текста**: разрешено копирование текста интерфейса с помощью `Ctrl+C`, когда файлы не выделены;

#### Визуальные эффекты

- **Менеджер фонов**: добавлен менеджер фонов на страницу настроек для централизованной настройки фона;
- **Сброс фоновых эффектов**: добавлена кнопка сброса в настройках фоновых эффектов;

#### Прочее

- **Уменьшение размера приложения**: уменьшен размер сборки приложения за счёт исключения встроенных фонов высокого разрешения и использования сжатых превью в редакторе медиа-баннера;
- **Глобальный поиск**: отображение кнопки «показать настройки» в пустом состоянии и увеличена глубина поиска по умолчанию;
- **Ярлыки Windows**: файлы `.lnk` теперь открывают свою цель в навигаторе вместо внешнего запуска;
- **Панель управления**: улучшена компоновка секции с тегами;
- **Контекстное меню адресной строки**: добавлено контекстное меню для элементов адресной строки;
- **Контекстное меню навигатора**: показ контекстного меню при нажатии на пустую область навигатора;
- **Открытие в новой вкладке**: открытие каталогов в новой вкладке средней кнопкой мыши;
- **Прокрутка вкладок**: новые вкладки автоматически прокручиваются в область видимости;
- **Фокус меню**: меню больше не возвращают фокус на свою кнопку при закрытии кликом вне области;
- **Закрытие поиска**: закрытие глобального поиска клавишей `Escape`;
- **Более быстрый запуск**: немного улучшена скорость запуска приложения за счёт предзагрузки настроек в Rust;
- **Пользовательские каталоги**: добавлена возможность добавлять и удалять пользовательские каталоги на главной странице;
- **Лимиты списков**: уменьшены лимиты для записей часто используемых и истории для улучшения производительности;

### Улучшения интерфейса

- **Значки панели инструментов**: унифицированы цвета значков панели инструментов по всему приложению;
- **Анимации карточек**: добавлены эффекты поочерёдного появления и плавного проявления для карточек;
- **Светлая тема**: улучшены цвета и контрастность светлой темы;
- **Стабильность запуска**: улучшена визуальная стабильность при запуске приложения для уменьшения мерцания;
- **Уведомления**: улучшен дизайн уведомлений для лучшей согласованности;
- **Авто-прокрутка вкладок**: автоматическая прокрутка выбранной вкладки в область видимости при открытии страницы навигатора;
- **Метки корневых путей**: нормализованы метки корневых путей во вкладках и информационной панели;
- **Переводы**: улучшены переводы по всему приложению;

### Исправления ошибок

- Исправлено зависание интерфейса при копировании или перемещении большого количества элементов; добавлен прогресс операций с файлами в центр состояния;
- Исправлено зависание интерфейса при удалении большого количества элементов; добавлен прогресс удаления в центр состояния;
- Исправлено контекстное меню в сеточном режиме, которое не открывалось для текущего каталога, когда у другого элемента уже было открыто меню;
- Исправлена информационная панель, не отображающая всю информацию для текущего каталога;
- Исправлены сочетания клавиш приложения, регистрирующиеся в окне быстрого просмотра вместо основного окна;
- Исправлена обработка файлов, перетащенных из веб-браузеров;
- Исправлены имена файлов из внешних URL-перетаскиваний, не сохраняющие допустимые сегменты;
- Исправлена возможность перетаскивания домашнего баннера;
- Исправлен кэш системных значков, не привязанный к пути файла, что приводило к неправильным значкам;
- Исправлены недоступные корневые записи Windows, отображающиеся в навигаторе;
- Исправлены пользовательские сочетания клавиш, не распознаваемые на некоторых раскладках клавиатуры;
- Исправлены подключения SSHFS на Linux;
- Исправлено создание дублирующихся записей истории в адресной строке при нажатии на хлебные крошки;
- Исправлены результаты глобального поиска, не реагирующие на навигацию с клавиатуры;
- Исправлены результаты глобального поиска, не открывающиеся при нажатии;
- Исправлен статус глобального поиска, не синхронизирующийся после инкрементальной индексации;
- Исправлено исходящее перетаскивание файлов, не работающее в некоторых приложениях;
- Исправлен несогласованный дизайн значков сочетаний клавиш по всему приложению;
- Исправлена видимость столбцов навигатора в узких панелях;

---

## [2.0.0-beta.2] - February 2026

**Краткое описание:** Глобальные сочетания клавиш, новые настройки, новые функции, улучшенная фильтрация файлов, улучшенная адресная строка, улучшения домашнего баннера и исправления ошибок.

### Глобальные сочетания клавиш

Теперь вы можете использовать сочетания клавиш для взаимодействия с приложением, даже когда оно не в фокусе.

Добавленные сочетания:

- `Win+Shift+E` для показа и фокусировки окна приложения;

### Новые настройки

Добавлена настройка выбора действия при закрытии последней вкладки.

![Настройка закрытия последней вкладки](./public/changelog/assets/beta-2/setting-close-last-tab.png)

### Новые функции

Добавлены новые функции в раннем предпросмотре:

- Сетевые расположения: позволяет подключать сетевые расположения (SSHFS (SSH) / NFS / SMB / CIFS);
- [Linux] Монтирование дисков: позволяет размонтировать расположения;

### Фильтр файлов

Фильтр файлов был улучшен:
- Теперь при смене каталога он автоматически очищается и закрывается;
- Функция «фильтрация при вводе» активируется в выбранной панели, а не в первой;

### Адресная строка

- Улучшен дизайн и логика автодополнения;
- Разделители пути теперь являются выпадающими меню, обеспечивающими быструю навигацию к любому родительскому каталогу;

![Меню разделителей](./public/changelog/assets/beta-2/divider-menus.png)

### Домашний баннер / Фоновые эффекты

- Улучшен дизайн редактора медиа-баннера:
  - Меню параметров медиа-баннера теперь открывается вниз, чтобы не закрывать обзор;
  - Теперь можно нажать за пределами редактора позиции фона, чтобы закрыть его;
  - Поле ввода URL перемещено над пользовательскими фонами;
- Пользовательские изображения/видео могут использоваться в фоновых визуальных эффектах;
- Удалены некоторые стандартные изображения медиа-баннера;
- Добавлено новое изображение баннера «Exile by Aleksey Hoffman»;

### Улучшения UX

- Приложение восстанавливает предыдущую позицию окна при запуске;
- Текущую вкладку теперь можно закрыть сочетанием `Ctrl+W` или средней кнопкой мыши;
- Увеличен размер значков файлов в сеточном режиме просмотра;

### Исправления ошибок

- Исправлено перемещение файлов между вкладками, иногда перемещавшее их в неправильное расположение;
- Исправлено некорректное отображение системных значков для каталогов в навигаторе;
- Исправлено создание нескольких экземпляров приложения и трея;
- Исправлено периодическое обновление данных в меню расширений оболочки, которое заставляло список прокручиваться вверх;

## [2.0.0-beta.1] - February 2026

**Краткое описание:** Значительные улучшения удобства использования и дизайна, включая навигацию с клавиатуры, новые сочетания клавиш, открытие в терминале, автообновление каталогов, перетаскивание и улучшенный поиск и просмотр списков.

### Навигация с клавиатуры

Навигация по файлам с помощью клавиатуры с полной поддержкой сеточного и списочного режимов, а также разделённого вида.

- Клавиши со стрелками для пространственной навигации в сеточном режиме и последовательной навигации в списочном режиме;
- Enter для открытия выбранного каталога или файла, Backspace для навигации назад;
- Ctrl+Left / Ctrl+Right для переключения фокуса между панелями разделённого вида;
- Ctrl+T для открытия текущего каталога в новой вкладке;
- Все сочетания навигации настраиваются в Настройки > Сочетания клавиш;

### Автообновление каталогов

Навигатор автоматически обновляется при создании, удалении, переименовании или изменении файлов в текущем каталоге.

- Размеры файлов обновляются автоматически при изменении внешними приложениями;
- Эффективное наблюдение за файловой системой с дебаунсингом для предотвращения чрезмерных обновлений;
- Умные обновления на основе сравнения изменяют только затронутые элементы, сохраняя позицию прокрутки и выделение;

### Перетаскивание

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/beta-1/drag-and-drop.mp4"></video>

Теперь вы можете перетаскивать файлы и папки для удобного копирования/перемещения. Перетаскивайте между панелями, из или в списки результатов поиска, из или во внешние приложения.

### Конфликты копирования

Добавлено модальное окно для удобного разрешения конфликтов при копировании/перемещении.

### Автообновление

Добавлена автоматическая проверка обновлений (можно управлять из настроек).

### Редактор медиа-баннера главной страницы

Добавлен редактор для настройки баннера главной страницы. Теперь вы можете загружать пользовательские изображения и видео (поддерживаются как локальные, так и удалённые URL-файлы).

### Улучшения режима списка

- Улучшен дизайн и исправлены мелкие недочёты;
- Добавлена настройка видимости столбцов: выбирайте, какие столбцы отображать;
- Добавлена сортировка по столбцам: нажимайте на заголовки столбцов для сортировки записей;
- Режим списка установлен как режим навигатора по умолчанию;

### Улучшения глобального поиска

- Обновлены макет и дизайн с поддержкой перетаскивания;
- Поиск теперь доступен, пока диски ещё индексируются;

### Открытие в терминале

Открывайте каталоги в предпочитаемом терминале прямо из контекстного меню.

- Автоматическое определение установленных терминалов на Windows, macOS и Linux;
- Windows Terminal показывает все настроенные профили оболочки со значками исполняемых файлов;
- Терминал по умолчанию в Linux определяется автоматически и показывается первым;
- Включены обычный и администраторский/повышенный режимы;
- Сочетание клавиш по умолчанию: Alt+T;

### Локализация

- Добавлен словенский язык (благодарность: @anderlli0053);

### Улучшения интерфейса и UX

- Добавлен выбор шрифта: выбирайте шрифт интерфейса из установленных системных шрифтов;
- Добавлено меню «Создать»: быстрое создание файлов или каталогов;
- Показ пустого состояния при навигации к пустым каталогам;
- Строка состояния показывает общее количество элементов со скрытым счётчиком при фильтрации списка;
- Только что созданные, скопированные и перемещённые элементы автоматически прокручиваются в область видимости;
- Панель буфера обмена отображается один раз под панелями вместо каждой панели;
- Упрощён дизайн модального окна переименования;
- Адаптивные значки панели инструментов, сворачивающиеся в выпадающее меню при малом размере окна;
- Удалена пустая вкладка «Навигация» из настроек;
- Переименование каталога теперь обновляет его путь во всех вкладках, рабочих пространствах, избранном, тегах, истории и часто используемых элементах;
- Удаление файла или каталога теперь удаляет его из всех сохранённых списков и перенаправляет затронутые вкладки на главную;
- Несуществующие пути в избранном, тегах, истории и часто используемых элементах теперь автоматически очищаются при запуске;

### Исправления ошибок

- Исправлен статус индексации глобального поиска, не обновляющийся в реальном времени;
- Исправлена панель разделённого вида, не обновляющаяся при удалении или переименовании каталога из другой панели;
- Исправлена загрузка вкладок с ошибкой, когда их сохранённый путь больше не существует;
- Исправлены системные значки, показывающие одинаковый значок для всех файлов одного типа вместо уникальных значков для каждого файла;
- Исправлены сочетания клавиш, не работающие во второй панели разделённого вида;
- Исправлены сочетания клавиш, переставшие работать после навигации по страницам;
- Исправлена утечка памяти из-за слушателей клавиш фильтра, не очищенных при размонтировании;
- Linux: добавлена поддержка получения приложения по умолчанию в меню «Открыть с помощью»;

---

## [2.0.0-alpha.6] - January 2026

**Краткое описание:** Окно «Что нового», быстрый просмотр, улучшения контекстного меню и новые настройки.

### Окно «Что нового»

Окно со списком изменений, показывающее новые функции и улучшения для каждого выпуска.

- Автоматически появляется после обновлений (можно отключить);
- Просматривайте все выпуски;
- Подробные описания и скриншоты для каждой функции;

### Быстрый просмотр

Предпросмотр файлов без полного их открытия с помощью облегчённого окна предпросмотра.

- Нажмите `Space` или выберите «Быстрый просмотр» в контекстном меню для быстрого просмотра файлов;
- Мгновенное закрытие с помощью `Space` или `Escape`.
- Поддерживаются изображения, видео, аудио, текстовые файлы, PDF и другое;

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/alpha-6/quick-view.mp4"></video>

### Вычисление размера каталогов

- Размер каталогов теперь вычисляется автоматически;
- Вы можете видеть общий размер всех каталогов, включая все подкаталоги и файлы, сразу при открытии любого каталога;

![Открыть с помощью](./public/changelog/assets/alpha-6/size.png)

### Новые пункты контекстного меню

#### Открыть с помощью

- Выберите, в каком приложении открыть файл;
- Настройте пользовательские пресеты для открытия файлов в приложениях с флагами;
- Просматривайте все совместимые приложения для любого типа файлов;
- Установите приложения по умолчанию для определённых типов файлов;

![Открыть с помощью](./public/changelog/assets/alpha-6/open-with.png)

#### Расширения оболочки

- Доступ к элементам контекстного меню оболочки Windows;
- Доступ к сторонним расширениям оболочки (7-Zip, Git и т.д.);

![Расширения оболочки](./public/changelog/assets/alpha-6/shell-extensions.png)

### Новые настройки

#### Обнаружение дисков

- Фокусирует приложение при подключении съёмных дисков (можно отключить);
- Управление поведением автоматического открытия проводника Windows для съёмных дисков;

#### Фильтрация при вводе

Начните вводить в любом месте навигатора для мгновенной фильтрации элементов в текущем каталоге;

#### Сочетание клавиш для поиска в настройках

Новое сочетание клавиш для быстрого доступа к поиску в настройках;

#### Данные статистики пользователя

- Добавлен раздел настроек статистики;
- На странице панели управления вы можете просматривать, переходить, очищать историю, избранное и часто используемые элементы;

### Улучшения поиска

Улучшен глобальный поиск с гибридной системой индексированного + прямого поиска для более надёжных и актуальных результатов.

- Поиск теперь стабильно занимает менее 1 секунды (~1 ТБ полностью заполненного диска), независимо от расположения файлов на дисках;
- При поиске по «приоритетным путям» (часто открываемые пути) результаты отображаются мгновенно, и файлы находятся, даже если они были только что созданы и ещё не проиндексированы.

#### Приоритетные пути включают:
- Пользовательские каталоги: Загрузки, Документы, Рабочий стол, Изображения, Видео, Музыка;
- Избранное;
- Недавно открытые;
- Часто используемые;
- Отмеченные;

---

## [2.0.0-alpha.5] - January 2026

**Краткое описание:** Операции с файлами, глобальный поиск и настройка сочетаний клавиш.

### Глобальный поиск

Мощный полнодисковый поиск, который индексирует и ищет файлы на всех ваших дисках. Включает нечёткое сопоставление для поиска файлов даже с опечатками, автоматическую периодическую переиндексацию, приоритетную индексацию часто используемых каталогов и опциональное параллельное сканирование для более быстрой индексации.

![Глобальный поиск](./public/changelog/assets/alpha-5/search.png)

### Операции с файлами

Полная поддержка операций с файлами — копирование, перемещение и удаление с отслеживанием прогресса. Также включает переименование файлов и папок на месте.

### Редактор сочетаний клавиш

Настройте все сочетания клавиш в приложении. Просматривайте текущие привязки, обнаруживайте конфликты и сбрасывайте к значениям по умолчанию.

### Улучшения навигатора

Добавлена возможность отображения нативных системных значков для файлов и каталогов вместо минималистичных глифов. Вкладки навигации настроек теперь закрепляются при прокрутке страницы.

---

## [2.0.0-alpha.4] - January 2026

**Краткое описание:** Главная страница, визуальные эффекты и параметры пользовательской настройки.

### Главная страница

Красивая главная страница с анимированным медиа-баннером, списком дисков и быстрым доступом к основным пользовательским каталогам: Документы, Загрузки, Изображения и другие.

### Визуальные эффекты

Настраиваемый раздел визуальных эффектов в настройках, добавляющий размытие, прозрачность и эффект шума к фону приложения. Поддерживает различные настройки для каждой страницы.

### Редактор пользовательских каталогов

Настройте карточки пользовательских каталогов с пользовательскими названиями, значками и путями. Персонализируйте отображение каталогов быстрого доступа на главной странице.

### Редактор позиции баннера

Точная настройка позиции фоновых изображений баннера главной страницы. Регулируйте масштаб, горизонтальное и вертикальное позиционирование для идеального вида.

### Улучшения настроек

- Поиск в настройках теперь работает на любом языке, а не только на текущем;
- Приложение восстанавливает последнюю посещённую вкладку настроек при перезагрузке вместо открытия первой;

---

## [2.0.0-alpha.3] - December 2025

**Краткое описание:** Вид навигатора с вкладками, рабочими пространствами и новой системой дизайна.

### Вид навигатора

Основной интерфейс просмотра файлов с современной системой вкладок, поддерживающей рабочие пространства, новым дизайном панели инструментов окна с интегрированными элементами управления и двухпанельной навигацией для эффективного управления файлами.

### Миниатюры видео

Добавлены миниатюры предпросмотра для видеофайлов в навигаторе.

### Миграция системы дизайна

Приложение перенесено с Vuetify на Sigma-UI для более просторного, современного дизайна с улучшенным качеством кода.

---

## [2.0.0-alpha.1] - January 2024

**Краткое описание:** Полная переработка с использованием современных технологий.

### Миграция на Tauri

Sigma File Manager v2 был полностью переписан с нуля с использованием Vue 3 Composition API, TypeScript и Tauri v2. Размер установки приложения уменьшен с 153 МБ до всего 4 МБ на Windows. Размер установленного приложения уменьшен с 419 МБ до 12 МБ.

### Изменяемые панели

Добавлена функция изменяемых панелей, позволяющая разделить вид навигатора пополам и работать с 2 каталогами одновременно.

### Начальные функции

Базовая навигация по файлам с отображением содержимого каталогов, управление окнами со сворачиванием, разворачиванием и закрытием, а также начальная структура страницы настроек.
