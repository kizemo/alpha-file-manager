# Değişiklik Günlüğü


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

**Özet:** Genel arama artık yalnızca işaretlediğiniz bulut sürücülerinde arama yapıyor. Bulut dizinindeki her kayıt artık hangi sürücüden geldiğini de taşıyor, sonuçlar da arama anında işaretli sürücülere göre süzülüyor; yani bir sürücünün işaretini kaldırdığınız anda etkisi hemen geçerli oluyor, hatta yeniden oluşturma yarı yolda başarısız olmuş olsa bile. Bu güncellemeden sonra bulut dizini bir kez yeniden oluşturuluyor, çünkü kayıtlı biçim artık her kaydın hangi sürücüye ait olduğunu da içeriyor.

### What changed

**Düzeltildi** **Yalnızca işaretlediğiniz sürücüler aranıyor** - Bulut arama dizini her kaydın hangi sürücüden geldiğini kaydetmiyordu; bu yüzden bir aramaya yanıt verirken uygulama o sürücünün hâlâ işaretli olup olmadığını anlayamıyordu. Yeniden oluşturma yarı yolda başarısız olduğunda, işaretini kaldırdığınız bir sürücünün kayıtları sonuçlarda görünmeye devam edebiliyordu. Artık her kayıt kendi sürücüsünü taşıyor ve sonuçlar arama sürerken anlık seçiminize göre süzülüyor; bir sürücünün işaretini kaldırmak onu bir sonraki yeniden oluşturmayı beklemeden aramadan kaldırıyor. Kendi sürücülerinizin dizinine dokunulmuyor, yani disklerinizi yeniden taramanız gerekmiyor.

**Düzeltildi** **Başarısız bir bulut yeniden oluşturması her sayfa değişiminde değil, yalnızca bir kez tekrarlanıyor** - Bir yeniden oluşturma başarısız olduğunda, *Ayarlar* -> *Arama* sayfasına bir sonraki girişte yeniden oluşturma zaten tekrar çalışıyordu. *Arama* ve *Uzak* aynı yordamı paylaştığı için tek bir hata onu iki kez çalıştırabiliyordu. Artık yalnızca bir kez çalışıyor; bu deneme de başarısız olursa, *Ayarlar* -> *Arama* içindeki yeniden oluşturma düğmesi işi elle yapmanız için duruyor.

**Değiştirildi** **Bulut dizini bu güncellemeden sonra bir kez yeniden oluşturuluyor** - Bulut arama dizininin kayıtlı biçimi artık her kaydın hangi sürücüye ait olduğunu içeriyor, bu yüzden elinizdeki dizini yeni sürüm okuyamıyor. Uygulama, arama veya uzak ayarlarını ilk kez açtığınızda onu sizin yerinize yeniden oluşturur. Bu sırada yalnızca işaretlediğiniz sürücüler bir kez taranır ve bulut sürücüsü API çağrıları harcanır; işaretlemediğiniz sürücüler taranmaz, kendi sürücülerinizin dizinine dokunulmaz.

## [3.21.1] - November 2026

**Özet:** Ağ diski turunun devamı. *Ayarlar* -> *Arama* içindeki indeksleme işareti artık gerçekten bastığınız diske ait, hepsinde birden yanmıyor; ve o yeniden derleme biter bitmez kayboluyor. Sayfa kapalıyken başarısız olan bir yeniden derleme, bir sonraki açılışta kendiliğinden tekrar deneniyor.

### What changed

**Düzeltildi** **İndeksleme durumu artık diğer disklerin üstüne taşmıyor** - Bir ağ diski için bulut dizinini yeniden derlediğinizde, listedeki her diskin üstünde *Bulut diskleri indeksleniyor* yazısı beliriyordu ve bir diskin işaretini kaldırdıktan sonra bile o yazı kalıyordu. Artık her satır yalnızca *o* diskin sürmekte olan yeniden derlemeye katılıp katılmadığını söylüyor; diğer satırlar kendi normal düğmesini göstermeye devam ediyor. Genel aramanın dışında bıraktığınız diskler artık yeniden derleme düğmesini hiç göstermiyor, dolayısıyla yanlış anlaşılacak bir şey kalmıyor. Yeniden derlemeler yine tek tek yürüyor.

**Düzeltildi** **Başarısız olan bulut yeniden derlemesi geri döndüğünüzde tekrarlanır** - Bulut dizini baştan sona tek bir demet için yeniden kurulur; bu yüzden yarıda başarısız olan bir yeniden derleme, dizini işaretlerinizle uyumsuz bırakabiliyordu. Bu olduğunda, *Ayarlar* -> *Arama* sayfasına bir sonraki girişinizde yeniden derleme kendiliğinden çalıştırılır, böylece işaretini kaldırdığınız diskler siz hiçbir şeye basmadan arama sonuçlarından çıkar.

## [3.21.0] - November 2026

**Özet:** Bulut diski turu daha derli toplu hale geldi. *Bulut diski ekle* düğmeleri artık hangi sağlayıcıyı seçtiğinizi gösteriyor, *Ayarlar* -> *Arama* ağ disklerinizi sağlayıcıya göre gruplayarak listeliyor, böylece genel aramaya hangilerinin katılacağına siz karar veriyorsunuz, ve bir ağ diskini kaldırmak artık siyah bir konsol penceresiyle flaş etmiyor. OneDrive şimdilik park edildi - şimdilik arayüzden çıktı ve sonra yeniden derlenmeden geri açılabilir.

### What changed

**Eklendi** ***Bulut diski ekle* düğmeleri artık hangisini seçtiğinizi gösteriyor** - *Baidu Netdisk*, *Quark Netdisk* ya da *Aliyun Drive* seçtiğinizde ilgili düğme işaretlenir, böylece hangi sağlayıcıyı eklemek üzere olduğunuzu bir bakışta görürsünüz. Seçtiğiniz düğme, başka birini seçene kadar ya da paneli kapatana kadar işaretli kalır.

**Eklendi** **Ağ diskleri artık *Ayarlar* -> *Arama* içinde sağlayıcıya göre listeleniyor** - *Arama* ayarlarındaki *Bulut araması* bölümü ağ disklerinizi artık sağlayıcıya göre grupluyor - *Baidu Netdisk*, *Aliyun Drive*, *Quark Netdisk* ve sonradan eklenebilecek her türlü ağ diski. Her sağlayıcının altında genel aramaya katılması gereken bağlantıları işaretlersiniz, arama dizini sizin için yeniden kurulur. Henüz bağlanmadığınız bir sağlayıcı da listede durur; böylece uygulamanın hangi tür ağ disklerini tanıdığını görürsünüz.

**Düzeltildi** **Ağ diskini kaldırmak artık siyah konsol penceresiyle flaş etmiyor** - Ağ diskini kaldırmak, masaüstünüzde kısa süreliğine siyah bir konsol penceresi açıyordu. Kayıtlı kimlik bilgilerini kendi Windows hesabınızla sınırlayan araç artık pencere açmadan çalışıyor, böylece ağ diskini kaldırmak yeniden sessiz hale geldi.

**Değiştirildi** **OneDrive şimdilik park edildi** - OneDrive seçeneği şimdilik *Bulut diski ekle* listesinden çıkarıldı. OneDrive'un ihtiyaç duyduğu her şey hâlâ tek bir anahtarın arkasında yerinde duruyor, bu yüzden sonra yeniden derlenmeden geri gelebilir, ve halihazırda kurduğunuz bağlantılara dokunulmuyor.

## [3.20.1] - November 2026

**Özet:** OneDrive’da klasör oluşturma artık gerçekten çalışıyor. Uygulama isteği sürücünün kabul etmediği bir biçimde gönderiyordu; her deneme HTTP 400 ile reddediliyor ve hiçbir şey oluşmuyordu. İstek artık sürücünün beklediği biçimde gönderiliyor.

### What changed

**Düzeltildi** **OneDrive’da klasör oluşturma HTTP 400 hatasıyla başarısız oluyordu** - Uygulama yeni klasörü, Microsoft’un bu istekte kabul etmediği bir türle işaretliyordu; sürücü her denemeyi reddediyor ve klasör hiçbir zaman oluşmuyordu. Artık klasör oluşuyor ve başka bir sorun çıkarsa uygulama sürücünün bildirdiği hatayı gösteriyor.

## [3.20.0] - November 2026

**Özet:** OneDrive artık yalnızca okunabilir değil. 3.18.0 ile eklenen bağlantı artık sürücüye de yazabiliyor: dosya yükleme, klasör oluşturma, yeniden adlandırma ve silme - diğer ağ sürücüleriyle aynı biçimde. Oturum açma artık hem okuma hem yazma izni istiyor ve *Bağlantıyı sına* düğmesi daha önce açtığınız oturumu artık tanıyor.

### What changed

**Eklendi: OneDrive artık sürücüye yazabiliyor** Dosya yükleme, klasör oluşturma, yeniden adlandırma ve silme işlemleri sürücüye gerçekten yansıyor; silinen öğe sürücünün çöp kutusuna gider, kalıcı olarak kaybolmaz. Yeni bir klasör aynı adlı klasörün yerini asla almaz - ad çakışırsa uygulama bu adı kabul etmez.
**Eklendi: Büyük dosyalar da yüklenebiliyor** 250 MB’a kadar tek istekte, daha büyükleri 5 MB’lık parçalar hâlinde, ne kadar yüklendiği gösterilerek.
**Eklendi: *Bağlantıyı sına* artık var olan oturumu kullanıyor** Önceden form *yetkili* gösterirken bile kimlik bilgisi eksik diyordu. Artık kayıtlı oturumu kullanıyor, süresi dolan jetonu kendisi yeniliyor ve oturum gerçekten yoksa kimlik bilgisi eksik diyor.
**Eklendi: Eski oturumlar çalışmaya devam ediyor** Bu sürümden önce oluşturulan oturumlar yenilenmeye, okumaya, indirmeye ve dizinlenmeye devam ediyor. Yazmak için bir kez daha oturum açmanız gerekiyor, çünkü Microsoft genişletilmiş izni yalnızca yetkilendirme sırasında veriyor.
**Düzeltildi: *Yerler* listesindeki *Kullanılabilir alan* sütunu artık diğer sütunlarla hizalı.** Bu sütundaki metin önce hücresinin üstüne yapışıktı, diğer sütunlar ise metni ortada gösteriyordu; bu yüzden satırlar düzensiz görünüyordu. Artık bu sütun da metnini diğer sütunlar gibi dikey olarak ortalıyor.

## [3.18.0] - November 2026

**Özet:** OneDrive artık dördüncü bulut diski olarak bağlanabiliyor: *Ayarlar* içinde *Bulut diski ekle* başlığının altında *Baidu Drive*, *Quark Drive* ve *Aliyun Drive* ile yan yana duruyor. Oturum sisteminizin varsayılan tarayıcısında kendi Microsoft hesabınızla açılıyor, elle token kopyalamanız gerekmiyor ve oturum uygulamanın kendi şifreli kimlik bilgileri deposunda kalıyor. Bu sürüm salt okunur: klasörleri gezebiliyor, dosyaları okuyup indirebiliyor ve bağlantıyı küresel aramaya ekleyebiliyorsunuz - yükleme, klasör oluşturma, yeniden adlandırma ve silme bu sürümde yok.

### What changed

**Eklendi: OneDrive artık dördüncü bulut diski** *Ayarlar* içinde *Bulut diski ekle* başlığının altında artık dört düğme var: *Baidu Drive*, *Quark Drive*, *Aliyun Drive* ve *OneDrive*. *OneDrive* seçildiğinde bağlantı formu açılıyor ve formda kendi Azure uygulamanızın client id'sini yazmanız gerekiyor - OneDrive için Microsoft Entra'da kaydettiğiniz uygulamanın kimliği. Uygulamanın hazır bir client_id'i yok, onu siz yazıyorsunuz.
**Eklendi: OneDrive girişi kendi tarayıcınızda yapılıyor** Oturumu başlattığınızda Microsoft'un giriş sayfası sisteminizin varsayılan tarayıcısında açılıyor ve orada kendi Microsoft hesabınızla giriş yapıyorsunuz. Sonucu uygulama bu makinenin yerel geri dönüş adresinden alıyor - *http://localhost* ve rastgele bir port ile -, dolayısıyla elle token ya da kod kopyalamanız, forma bir şey yapıştırmanız gerekmiyor. Giriş PKCE ile yapılıyor, Microsoft'dan yalnızca dosyaları okuma izni ve çevrimdışı giriş isteniyor (*Files.Read* ve *offline_access*), ve hiçbir aşamada client secret kullanılmıyor.
**Eklendi: OneDrive oturumu uygulamanın kendi şifreli kimlik bilgileri deposunda kalıyor** Yetkilendirme tamamlandığında oturum uygulamanın kimlik bilgileri deposuna yazılıyor ve Windows DPAPI ile şifreleniyor, böylece bu makinede kalıyor. Token'ın kendisi arayüze geri döndürülmüyor: form yalnızca yetkilendirilip edilmediğini ve oturumun ne zaman biteceğini söylüyor.
**Eklendi: OneDrive bağlantısı önceden test edilebilir** Formdaki bağlantı testi düğmesi OneDrive'a kendisine bu hesabın ulaşıp ulaşmadığını soruyor. Ulaşmıyorsa bunu burada öğreniyorsunuz, sonra bir klasör açtığınızda değil.
**Eklendi: OneDrive dosyaları da küresel aramayla bulunuyor** Diğer bulut disklerinizde olduğu gibi OneDrive bağlantısını *Genel aramaya dahil et* seçeneğiyle küresel aramaya alabilirsiniz; o sürücünün dosyaları dizine eklenir ve yerel dosyalarınızla birlikte arama sonuçlarında görünür. Dizin yalnızca siz istediğinizde yeniden kurulur - *Ayarlar* -> *Küresel arama* -> *Bulut dizinini yeniden oluştur* -.
**Eklendi: bu sürümde OneDrive neleri yapabiliyor, neleri yapamıyor** Klasörleri listelemek, dosya okumak ve onu yerel bir klasöre indirmek - bunlar var. Dosya yüklemek, klasör oluşturmak, yeniden adlandırmak ve silmek bu sürümde yok; OneDrive'daki resimlerin de henüz küçük resimleri yok, hâlâ sıradan dosya simgesi gösteriyorlar.

## [3.17.0] - November 2026

**Özet:** Ağ disklerinizdeki dosyalar artık uygulamanın genel aramasıyla bulunabiliyor - her bağlantı için aramaya katılıp katılmayacağına siz karar veriyorsunuz, böylece siz farkında olmadan hiçbir şey ağa çıkmıyor. Eklediğiniz ağ diski artık kendi adıyla geliyor, bir sık kullanılan da menüde kendine özel bir ad alabiliyor; arkasındaki gerçek dosya ya da klasöre dokunulmuyor.

### What changed

**Eklendi: Ağ diski dosyaları artık genel aramayla bulunuyor** Genel arama daha önce yalnızca yerel sürücülerinizi geziyordu, bu yüzden Baidu Netdisk, Quark Netdisk ya da Aliyun Drive üzerindeki bir dosya hiçbir zaman aday olamıyordu. Ağ diski eklerken artık *Genel aramaya dahil et* onay kutusunu işaretleyebilirsiniz; o sürücünün dosyaları dizine eklenir ve yerel dosyalarınızla birlikte arama sonuçlarında görünür. Karar bağlantı bazında verilir ve onay kutusu başta işaretli değildir: bir sürücüyü dizine almak ağa çıkmak ve o sürücünün API kotasını harcamak demektir, bu kararı uygulama sizin yerinize vermemelidir. Dizin yalnızca siz istediğinizde yeniden kurulur - *Ayarlar* -> *Genel arama* -> *Bulut dizinini yeniden kur* - böylece uygulama hiçbir zaman kendi kendine bir ağ diskini taramaz. O anda okunamayan bir sürücü varsa bu bildirilir ve diğer bağlantılar olağan şekilde dizine eklenir.
**Eklendi: Eklediğiniz ağ diski artık kendi adıyla geliyor** Ağ diski eklerken ad alanı daha önce boş kalıyordu, bu yüzden her sürücüyü elle adlandırmak gerekiyordu. Artık sağlayıcının adı sizin yerinize dolduruluyor - *Baidu Netdisk*, *Quark Netdisk* ya da *Aliyun Drive* - ve sürücüye farklı bir ad vermek isterseniz değiştirebilirsiniz. Var olan bir bağlantıyı yeniden adlandırma değişmedi: verdiğiniz ad korunur.
**Eklendi: Bir sık kullanılan kendi adını alabiliyor** Sık kullanılanlar, arkalarındaki dosyanın ya da klasörün adıyla gösteriliyordu ve bu her zaman menüde görmek istediğiniz ad olmuyordu. Artık bir sık kullanılana kendi görünen adını verebilirsiniz, ister eklerken ister sonra kart menüsündeki *Görünen adı düzenle* ile. Değişen yalnızca menüdeki addır: arkadaki dosya ve klasör gerçek adlarını korur ve sık kullanılan aynı yeri açar.

## [3.16.1] - November 2026

**Özet:** Aliyun Drive artık uygulamanın içinden bağlanabiliyor: uygulama içinde bir oturum açma penceresi açılıyor, telefonunla QR kodu okutuyorsun ve sürücü; gezebileceğin ve okuyabileceğin bir bölme oluyor. Artık yalnızca okuma değil: sürücüde klasör oluşturabilir, dosya yükleyebilir, silebilir ve yeniden adlandırabilirsin - diğer ağ disklerinde olduğu gibi. Sürücüdeki resimler artık hem küçük resim görünümünde hem de liste görünümünde küçük resim gösteriyor ve bir dosyaya tıklamak yalnızca o dosyayı seçiyor, klasörde aynı adda birkaç dosya olsa bile, ve okunamayan bir sürücü artık bunu açıkça söylüyor, sessizce hiçbir şey yapmıyor.

### What changed

**Eklendi: Aliyun Drive üçüncü ağ diski sağlayıcısı olarak eklenebiliyor.** *Ayarlar* içindeki *Remote* sekmesinin *Netdisks* sekmesinde, *Add netdisk* artık *Baidu Netdisk* ve *Quark Netdisk* yanında *Aliyun Drive* seçeneğini de sunuyor. Uygulama içinde bir oturum açma penceresi açılıyor, telefonunla QR kodu okutmak yeterli oluyor ve oturum uygulamanın kendi şifreli kimlik bilgisi deposuna kaydediliyor: elle kopyalanacak bir jeton yok. Kaydedildikten sonra bağlantı diğer her uzak bağlantı gibi davranıyor: sürücü gerçek dosya adlarıyla listeleniyor ve bir dosya yerel bir klasöre okunabiliyor.
**Eklendi: Aliyun Drive artık sürücüne de yazabiliyor.** Bir klasörü listelemenin ve bir dosyayı okumanın yanında sağlayıcı artık klasör oluşturuyor, dosya yüklüyor, siliyor ve yeniden adlandırıyor. Başka bir klasöre taşıma ve paylaşma hâlâ sunulmuyor; uygulama bu ikisini hiçbir ağ diskinde sunmuyor. Kasa sürücüsü tanınıyor ama açılmıyor.
**Düzeltildi: Aliyun Drive artık yirmi saniye takılıp kalmıyor ve sonra bağlantının koptuğunu bildirmiyor.** Aliyun Drive'in önündeki geçit, istek gzip ile sıkıştırılmış içerik istediğinde yanıtın gövdesini gönderiyor. Bu istek başlığı olmadan yalnızca başlıkları yanıtlıyor, gövdeyi yaklaşık yirmi saniye tutuyor ve sonra bağlantıyı kesiyordu; bu da sana *Aliyun Drive bağlantısı kesildi* olarak ulaşıyordu. HTTP istemcisi artık gzip'i doğru şekilde görüşüyor, böylece bir klasörü listelemek zaman aşımı yerine milisaniyeler sürüyor.
**Düzeltildi: Bir uzak bağlantı hatası artık olayın olduğu sürücüye uygun kelimelerle anlatılıyor.** Bir ağ diski erişilemediğinde gösterilen yedek mesaj hep aynı sabit sağlayıcının adını söylüyordu. Artık gerçekte başarısız olan sağlayıcının adını söylüyor; böylece bir Aliyun Drive sorunu başka bir sürücüden bahsetmiyor.
**Düzeltildi: Bağlı telefon klasör ağacında görünüyor ve gezinti yolu onun içine götürüyor.** Windows kabuğu ad alanındaki bir telefonun yolunu ön uç bölüntüleyemez: içinde dizin ayırıcısı olmayan ayırıcılar bulunur, bu yüzden telefonun içindeki katmanlar belirsiz bir *Cihaz* girdisine düzleştiriliyordu. Katmanlama artık kabuktan tek tek alınıyor: ağaç, sürücü harfi olmayan cihaz köklerini de gösteriyor ve adres çubuğu her katmanın gerçek adlarıyla aşağı iniyor.
**Düzeltildi: Oturum açma QR kodu artık ekran okuyucular tarafından okunuyor.** Görselin önceden açıklaması yoktu, bu yüzden dekor sayılıyor ve ekran okuyucular onu sessizce atlıyordu. Artık bir açıklaması var ve adı olan herhangi bir öğe gibi okunuyor.
**Eklendi: Aliyun Drive ağ diskindeki resimler artık küçük resim gösteriyor.** Küçük resimler önce resmi diskten okuyarak üretiliyordu, ağ diskindeki bir dosyanın disk yolu yok, bu yüzden ağ diskindeki hiçbir resim hiçbir zaman önizlenemiyordu. Artık uygulama resmin kendisini ağ diskinden istiyor, baytları kendisi indiriyor ve aldığı baytlardan küçük resmi oluşturuyor - tıpkı yerel bir resimde olduğu gibi -, böylece süresi dolan ya da doğrudan yüklemeyi reddeden bir bağlantı önizlemeyi artık bozamaz. Uzak küçük resimler kendi önbellek klasörlerinde tutulur, böylece yerel olanlarla hiçbir zaman karışmazlar. Bugün resimleri bu şekilde sunabilen ağ diski Aliyun Drive'dır; Baidu Netdisk ve Quark Netdisk sıradan dosya simgelerini koruyor.
**Düzeltildi: Uzak resimler artık küçük resim (ızgara) görünümünde de küçük resim gösteriyor.** Uzak resimleri yalnızca liste görünümü gösteriyordu; uygulama görüntüyü çoktan almış olsa bile ızgara görünümü boş kalıyordu. Izgaranın istediği boyut birkaç birbirine çok yakın değer arasında salınıyordu ve her salınım ayrı bir resim sayılıyordu, bu yüzden hiçbiri bir daha kullanılmıyordu; artık boyut sabit adımlara yuvarlanıyor. Bir kez başarısız olan bir önizleme de son bir cevap sayılıyor ve bir daha denenmiyordu, yarıda kalan bir tur da "devam ediyor" işaretlerini geride bırakıyordu, bu yüzden sonraki tur hiç başlamıyordu. Üçü de düzeltildi: ızgara görünümü uzak resimleri gösteriyor, başarısız bir önizleme birkaç kez yeniden deneniyor ve klasör değiştirmek sonraki turu artık engellemiyor.
**Düzeltildi: Okunamayan bir ağ diski artık bunu söylüyor, hiçbir şey yapmıyor.** Sürücü okunamadığında uygulama sessizce varsayılan klasöre geri dönüyordu, bu yüzden bir uzak bağlantıya tıklamak hiçbir şey olmamış gibi görünüyordu - ne içerik, ne mesaj. Hata artık olayın olduğu yerde kalıyor: bölme bağlantıyı açık tutuyor ve nedeni yanında gösteriyor.
**Düzeltildi: Ağ diskinde bir dosyaya tıklamak artık iki dosyayı da seçmiyor.** Bir ağ diski klasörü aynı adda birkaç dosya içerebilir, ama hepsine aynı yol veriliyordu, çünkü yol üst klasör ile dosya adından kuruluyor. Uygulama neyin seçili olduğuna karar verirken bu yolu karşılaştırıyordu, bu yüzden birine tıklamak ikisini de aydınlatıyordu. Artık her uzak öğe sürücüden gelen kendine ait bir kimlik taşıyor ve seçim bu kimliği karşılaştırıyor - tıkladığın dosya tam olarak seçilen oluyor. Bir ağ diski klasöründeki birden çok dosyayı aynı anda yeniden adlandırma, silme veya kopyalama hâlâ dosya adına göre çalışıyor, bu yüzden aynı adı paylaşan iki dosya bu işlemlerle henüz ayırt edilemiyor.
**Değiştirildi:** **Uzak bağlantılar açılır panelindeki ağ diski başlığının yanında artık ekleme düğmeleri sırası yok.** Kenar çubuğundaki *Uzak* öğesinin üzerine gelindiğinde ağ diski başlığının yanında üç düğme vardı - *Ağ diski ekle*, *Quark Netdisk* ve *Aliyun Drive*. Artık yok: bu panel halihazırda sahip olduğunuz bağlantıları açmak içindir; yeni bağlantılar *Ayarlar* içinde *Uzak* başlığı altında eklenir, üç ağ diski de orada yan yana durur. *Uzak bağlantı* bölümü kendi ekleme düğmesini koruyor.
## [3.15.0] - November 2026

**Özet:** Bilgisayara taktığınız bir telefon ya da USB bellek artık *Yerler* içinde görünüyor; Windows gezgininden birini açtığınızda da boş bir sayfada kalmak yerine cihazın içine giriyorsunuz.

### What changed

**Düzeltildi: takılan telefon ya da USB bellek artık *Yerler* içinde görünüyor.** *Yerler* daha önce yalnızca Windows'ın olağan disk birimi olarak bildirdiği sürücüleri listeliyordu. MTP üzerinden bağlanan telefon böyle bir birim değildir, bu yüzden hiç görünmüyordu; Windows henüz boyutunu bildirmediği sürece bir USB bellek de düşebiliyordu. Artık aygıt listesi doğrudan Windows kabuğundan toplanıyor, böylece takılan telefon kendi adıyla listeleniyor ve boyut bildirmeyen sürücüler artık atılmıyor. Bağlı telefonlar ve USB bellekler kendi *Aygıtlar* bölümünde gösteriliyor.

**Düzeltildi: Windows gezgininden bir telefonu açmak artık telefonu açıyor.** Alpha File Manager varsayılan dosya yöneticisi olarak ayarlandığında, Windows'ta bir telefona çift tıklamak yolu Windows gezginine veriyordu; uygulama da o yolu çoktan atmış olduğu için geriye yalnızca *Yerler* sayfası kalıyordu. Artık yol korunuyor ve uygulama içinde açılıyor; telefonun içindeki klasörler de herhangi bir klasör gibi gezilebiliyor.

**Eklendi: bir aygıt yeniden Windows gezginine verilebiliyor.** Bir aygıt uygulama içinde açılamıyorsa, bunu söyleyen mesaj artık onu Windows gezgininde açma seçeneğini sunuyor; yani hiçbir yerde takılıp kalmıyorsunuz.

**Düzeltildi: okunamayan bir aygıt artık *Yerler* sayfasının tamamını boşaltmıyor.** Sürücüler ve bağlı aygıtlar artık yan yana alınıyor, böylece yanıt vermeyen bir aygıt sürücülerin de görünmesini engellemiyor.

## [3.14.1] - November 2026

**Özet:** Focus Sync, izlediğiniz klasörü diğer programların «Aç» ve «Farklı Kaydet» iletişim kutularına yeniden yerleştirebiliyor ve kurulum dosyası artık eskisini değil, bu sürüme ait yardımcıyı içeriyor.

### What changed

**Düzeltildi: Focus Sync diğer programların açma ve kaydetme iletişim kutularını yeniden dolduruyor.** Bir klasörün başka bir programa devredilip devredilemeyeceğine karar veren kontrol fazla katı hale gelmişti, bu yüzden her deneme reddediliyor ve izlediğiniz klasör hiçbir zaman iletişim kutusuna ulaşamıyor. Diskte gerçekten bulunan klasörler yeniden geçiyor ve klasör siz içine girdiğiniz anda devrediliyor, böylece sonraki açma veya kaydetme iletişim kutusu zaten doğru yerden başlıyor.

**Düzeltildi: Focus Sync artık günlüğü aynı satırla doldurup durmuyor.** Yardımcı, kendine sağlık kontrolü sorulduğunda her seferinde günlüğe yeni bir satır yazarak yanıt veriyordu; bu da günlüğü kendi kendine büyütüyor ve önemli mesajları görüş alanından çıkarıyordu. Sağlık kontrolü artık sessiz kalıyor ve yalnızca gerçek olaylar kaydediliyor.

**Düzeltildi: kurulum dosyası artık eski yardımcı yerine güncel yardımcıyı içeriyor.** Kurulum programı hâlâ daha önceki bir derlemeden gelen yardımcıyı dağıtıyordu, bu yüzden onu kurmak makineye önceki davranışı geri getiriyordu. Kurulum dosyası artık bu sürüme ait yardımcıyı içeriyor ve kurulum programı kullanıcı verileri klasörünüzdeki kopyayı onunla değiştiriyor.

**Düzeltildi: Focus Sync tanılamalarını okunur tutuyor ve diskte olmayan klasörleri devretmeyi bırakıyor.** Sağlık kontrolü on beş saniyede bir çalışıyor ve günlüğü yana itiyordu, böylece ihtiyaç duyduğunuz kayıtlar görüş alanından çıkıyordu. Sağlık kontrolü artık tanılamalara katılmıyor ve yalnızca sanal bir yerde var olan klasörler — örneğin bir ağ diski bağlantısı — normal klasörlermiş gibi yardımcıya devredilmiyor.

**Düzeltildi: Aynı klasör artık bir iletişim kutusuna iki kez yerleştirilmiyor.** Yardımcı, iletişim kutusunun klasörünü iki kez ayarlayabiliyordu: bir kez uygulama size hangi klasörü izlediğinizi söylediğinde, bir kez de iletişim kutusu kendi kendine açıldığında. Artık klasör yalnızca bir kez ayarlanıyor. Başka bir klasöre geçtiğinizde ya da iletişim kutusunu kendiniz taşıdığınızda, eşitleme eskisi gibi çalışmaya devam ediyor.

## [3.14.0] - November 2026

**Özet:** Artık Baidu Netdisk’in yanına Quark Netdisk de ekleyebilirsiniz - *Ayarlar* içindeki *Uzak* bölümünün ağ diski sekmesinden ekleyin, uygulama içindeki pencerede bir kez oturum açın, sonra Baidu Netdisk ile aynı şekilde gezinin, indirin ve kopyalayın.

### What changed

**Eklendi: Quark Netdisk ikinci bir ağ diski sağlayıcısı olarak eklenebiliyor.** *Ayarlar* içindeki *Uzak* bölümünün *Ağ diski* sekmesinde, *Ağ diski ekle* bölümü *Baidu Netdisk* ve *Quark Netdisk* seçeneklerini sunar. Hangisini seçerseniz seçin, oturum açma penceresi uygulama içinde hemen açılır. Giriş tamamlandığında bağlantı adını, yerel klasörü ve başlangıç dizinini soran bir pencere açılır, oturum açtığınızı belirtir ve kaydettiğinizde bağlantı eklenir. Kaydedilen bağlantı diğer uzak bağlantılar gibi davranıyor: kök klasörü listeliyor, alt klasörlere giriyor, bir dosyayı bilgisayarına indiriyor, uzak bir dosyayı yerel bir klasöre kopyalıyor ve yeniden başlattıktan sonra da orada buluyor. Bir Quark bağlantısı ile bir Baidu bağlantısı aynı anda var olabilir ve birbirini engellemez; kayıtlı oturumun süresi dolarsa uygulama sessizce başarısız olmak yerine yeniden oturum açmanız gerektiğini söylüyor.

**Değişti: Uzak ayarlar sayfası artık sekmelerle başlıyor.** Daha önce *Ağ diski* ve *Uzak bağlantılar* sekmelerinin üzerinde duran tanıtım metni, artık sekmelerin kendi içine taşındı: ağ diski sekmesi bir ağ diski bağlantısının ne olduğunu, uzak bağlantılar sekmesi ise diğer bağlantı türlerini anlatıyor.

**Düzeltildi: Ağ diski klasöründeki dosyalar yeniden kopyalanabiliyor.** Ağ diski klasöründeki bir dosyaya sağ tıklandığında *Kopyala* yeniden görünüyor ve yerel bir klasöre yapıştırıldığında dosya gerçekten oraya yerleşiyor, hiçbir şey olmaktan kalmıyor.

## [3.13.7] - November 2026

**Özet:** Uygulama artık bir kısayol tuşunun Windows veya başka bir program tarafından zaten kullanılıp kullanılmadığını bildiriyor - nedeni belirsizce çalışmayan bir komut artık bir muamma olmaktan çıkıyor.

### What changed

**Eklendi: Başka bir programın hâlihazırda sahip olduğu kısayollar artık işaretleniyor.** `Ctrl+Shift+P` gibi bir bileşim, Alpha File Manager henüz fark etmeden önce başka bir program tarafından sistem düzeyinde kaydedilmiş olabilir. Bu durumda tuşa basma işletim sistemi tarafından yutulur, komut hiç çalışmaz ve ekranda nedenini açıklayan hiçbir şey görünmez. *Ayarlar* içindeki kısayol listesi artık her atamayı işletim sistemiyle karşılaştırıp zaten kullanılanları işaretliyor; yeni bir bileşim kaydederken kısayol düzenleyicisi de aynı uyarıyı gösteriyor. Varsayılan atamalar değişmiyor ve bir uyarı hiçbir zaman kaydı engellemiyor - yalnızca o tuşun, diğer program çalışmadığı sürece işe yarayacağını söylüyor.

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

**Summary:** Artık resimler doğrudan sağ tık menüsünden döndürülebilir ve çevrilebilir, değişiklik anında kaydedilir; görev çubuğuna sabitlenen simge güncellemeden sonra da kaybolmaz; ve genel arama sonuçlarının sağ tık menüsü, *İçeren klasörü aç* seçeneğiyle birlikte geri döndü.

### What changed

**Yeni:** Bir resmi sağ tık menüsünden döndürmek ve çevirmek. Tek bir resim dosyası seçildiğinde sağ tık menüsü *Sola döndür*, *Sağa döndür*, *Yatay çevir* ve *Dikey çevir* seçeneklerini sunar. Bunlardan biri seçildiğinde resim düzenlenir ve anında aynı dosyaya geri yazılır: onay penceresi yok, *Farklı Kaydet* yok, ikinci bir onay da yok. Döndürme ile çevirme birbirinin ters işlemidir; bu yüzden özgün görünüm her zaman karşıt işlemi bir kez daha uygulayarak geri getirilebilir. Bu dört seçenek yalnızca tek bir resim seçiliyken görünür — klasörlerde, birden çok dosya birlikte seçildiğinde ve düzenlenecek bitmap taşımayan SVG dosyalarında görünmez.

**Düzeltildi:** Görev çubuğuna sabitlenen simge güncellemeden sonra artık kaybolmuyor. Yeni bir sürüm kurulduğunda eski kaldırıcı, programı kaldırmak istiyormuş gibi çalıştırılıyor ve bu arada görev çubuğu sabitlemesini de kaldırıyordu. Artık var olan bir sürümün üzerine kurulum yapıldığında eski kaldırıcı temizlik yapmak yerine devri yapar: sabitlenen simge, Başlat menüsü kısayolu ve otomatik başlatma girdisi yerinde kalır. Bilerek yapılan kaldırma işlemi onları yine de kaldırır.

**Düzeltildi:** Genel arama sonuçları yeniden sağ tık menüsüne sahip. Sonuç listesi hafif bir liste olarak yeniden yazıldığında menü de onunla birlikte kaybolmuştu: bir sonuca sağ tıklamak hiçbir şey yapmıyordu ve dosyanın bulunduğu klasöre gidip dosyayı seçen *İçeren klasörü aç* seçeneği de ortadan kalkmıştı. Menü geri döndü; sağ tıkladığınız öğeyi taşıyor ve arama sonuçlarını gördüğünü biliyor: *İçeren klasörde aç* klasörü panelin yanındaki gezgin bölmesinde açar ve dosyayı orada seçer, *Dosyanın bulunduğu klasörü aç* ise konumu Windows Gezgini’ne devreder. Panelin içinde karşılığı bulunmayan seçenekler hiçbir işe yaramak yerine hiç gösterilmez.

**İyileştirildi:** büyük bir görseli düzenlemek artık pencereyi dondurmuyor. İş arka planda yapılır, görsel geri kaydedilene kadar bir bildirim ilerlemeyi gösterir ve bozuk bir dosya sorunu bildirir, uygulamayı da çökertmez.

## [3.8.0] - October 2026

**Summary:** Arşiv kâğıdı görünümü ikinci bir turdan geçti. İki *Warm Paper* temasının ana bölgesi daha aydın ve daha az doygun; tüm simgeler açık bej çizgi olarak çizildi, klasör simgelerine kısık yeşil bir vurgu eklendi, etkin olmayan sekmeler karartıldı ve açık bej-gri kenar aldı, liste başlığı üstü ve altı çizgili daha koyu bir zemine oturdu, klasörlerle dosyalar artık aynı arka planı paylaşmıyor. *Vivid* temasında araç çubuğu düğmeleri yaptıkları işe göre renk aldı, sekmeler başlıklarına göre genişlik kazandı ve uygulama simgesi sıcak kâğıt paletiyle yeniden çizildi. *Yol Takibi* eklentisi güncellemeden sonra yeniden çalışıyor.

### What changed

**İyileştirildi: *Warm Paper* temaları ikinci kez ayarlandı.** Ana bölge öncesine göre daha aydın ve daha az doygun. Tüm simgeler tek bir açık bej çizgi diliyle çizildi, klasör simgeleri kısık yeşil vurgu taşıyor, üzerinde olmadığınız sekmeler karartılıp açık bej-gri kenar aldı, liste başlığı üst ve alt çizgili daha koyu bir zemine oturdu ve soldaki simge rayı açık simgeler taşıyan derin bir mürekkep rengi.

**İyileştirildi: araç çubuğu düğmeleri yaptıkları işe göre renk alıyor.** *Vivid* temasında sağ üstteki her düğme kendi rengini alıyor — bölünmüş görünüm, klasör ağacı, ayrıntılar, karşılaştır, daha fazla, eklentiler, ara, yeni, süzgeç — ve adres çubuğunun solundaki düğmeler (geri, ileri, yukarı, ana sayfa) de her biri ayrı renk alıyor. Her renk kendi temasının başlık çubuğuna göre hesaplandı, böylece hiçbir simge metinsiz grafiklerin tutması gereken 3 : 1’in altına düşmüyor.

**İyileştirildi: sekme yalnızca başlığının gerektirdiği genişliği alıyor.** Önceden bütün sekmeler aynı genişlikteydi, kısa bir ad boşluk bırakıyor ve uzun bir ad sıkışıyordu. Artık sekme başlığıyla birlikte bir üst sınıra kadar büyüyor, hâlâ fazla uzun başlıklar üç nokta ile kırpılıyor.

**İyileştirildi: klasör satırı ile dosya satırı artık aynı zemin üzerinde değil.** Liste görünümünde klasör satırı kendi biraz daha sıcak tonunu alıyor, dosyalar ise düz yüzeyde kalıyor; böylece uzun bir liste her satırı okumak yerine biçiminden okunabiliyor.

**Değişti: uygulama simgesi sıcak kâğıt paletiyle yeniden çizildi.** Arayüzdeki derin ray için açık bir klasör ve üzerinde koyu mürekkep alfası, kurulum programı ve görev çubuğu için ise koyu mürekkep klasörü ve üzerinde açık alfa kullanılıyor.

**Düzeltildi: *Yol Takibi* eklentisi kurulumdan veya güncellemeden sonra yeniden çalışıyor.** Kurulum programının kaldırma adımı eklentinin zamanlanmış görevini devre dışı bırakıyor, kurulum adımı ise yalnızca başlatıyordu — devre dışı bırakılmış bir görev için bu başarılı olamaz. Kurulum programı artık görevi başlatmadan önce etkinleştiriyor, böylece eklenti güncellemeden sonra kendiliğinden geri geliyor. Hâlâ yanıt vermiyorsa uygulamayı bir kez yeniden başlatın.

**Düzeltildi: eklentinin kurulum betiği artık bozuk başlık yazmıyor.** Başlıktaki tire doğrudan bir karakter olarak saklanıyor ve sistemin kod sayfasıyla okunuyordu, bu yüzden başka dilli bir Windows’ta eklenti listesindeki başlık okunmaz bir hâle geliyordu. Betik artık saf ASCII, tireyi çalışma anında üretiyor ve hâlihazırda bozulmuş bir başlığı onarıyor.

## [3.7.0] - October 2026

**Summary:** Marka temalarına derinlik kazandırıldı. *Warm Paper* artık tek düz bir krem rengi sayfa gibi okunmuyor: soldaki simge şeridi, açılan klasörlerin sekmeleri, etkin sekme, klasör ağacı, sağdaki ayrıntı paneli ve ayarlar sayfasının gezinme sütunu artık her biri kendi tonunda, klasör ağacı da satır satır dönüşümlü. *Canlı enerji* araç çubuğu simgelerini artık tek bir gri yerine farklı renklerle boyuyor ve liste görünümü, küçük resim görünümünün zaten taşıdığı renkli sol kenarı her ögede gösteriyor. *Sistemi takip et* sabit bir soğuk tema olarak *Soğuk çam* adıyla korundu, varsayılan yer paylaşımı opaklığı artık %5 ve tüm set açık ve koyu görünümlerin bir arada durması için yeniden düzenlendi.

### What changed

**İyileştirildi: temalar tek düz bir renk yerine derinliğe sahip.** Pencere daha önce tek bir krem alandı; ayırt etmeyi yalnızca metin sağlıyordu. Artık her bölgenin kendi tonu var, böylece göz okumadan ayırt edebiliyor: soldaki simge şeridi en koyu yüzey, açtığınız klasörlerin sekmeleri ikinci ve üçüncü tondan geçiyor, içinde bulunduğunuz sekme onların üzerine çıkıyor, klasör ağacı satır satır iki ton arasında değişiyor, sağdaki ayrıntı paneli bir adım geride duruyor ve ayarlar sayfasının gezinme sütununun kendi rengi var. Klasör ağacının kaydırma çubukları, sistem grisi yerine sıcak kağıt renk ailesinde boyanıyor.

**İyileştirildi: *Canlı enerji* içinde araç çubuğu simgeleri farklı renklerde.** Dosya tarayıcısının araç çubuğundaki simgelerin hepsi aynı gri tonunda çiziliyordu; bu yüzden tek bir bulanık sıra gibi okunuyorlardı. *Canlı enerji* içinde artık ne yaptıklarına göre farklı renk alıyorlar, böylece istediğiniz düğmeyi bir bakışta bulabiliyorsunuz. İki *Warm Paper* teması sakin grilerini koruyor, çünkü mesele bu.

**İyileştirildi: liste görünümü renkli bir sol kenar gösteriyor.** Küçük resim görünümünde her ögenin sol kenarında zaten renkli bir şerit vardı. Liste görünümünde bu şerit yalnızca kopyalanmak veya taşınmak üzere işaretlenen ögeler için bir işaretti. Artık ögenin türü - bir klasör, bir görsel, bir video, bir ses dosyası, bir belge, bir arşiv - bu kenarın rengiyle, her iki görünümde de gösteriliyor; böylece iki görünüm de aynı şekilde okunabiliyor.

**Değişti: *Sistemi takip et* artık *Soğuk çam* adında sabit bir soğuk tema.** İşletim sistemini takip etmek uygulamayı her makinede farklı gösteriyordu; marka temasının amacı bu değil. Tema seçici artık onu sunmuyor; onun yerinde sakin bir mavi-yeşil tema olan *Soğuk çam* var; her yerde aynı kalıyor ve seçicide sıcak temaların yanında kendi yerini sağlıyor. Yeni bir kurulum *Sıcak kağıt · Açık* ile açılıyor. Kayıtlı temanız *Sistemi takip et* ise bir sonraki açılışta sizi *Soğuk çam* temasına taşıyor ve diğer ayarlarınıza dokunmuyor.

**Değişti: varsayılan yer paylaşımı opaklığı %5.** Ayarlardaki görsel efektleri istediğiniz kadar güçlü yapabiliyordunuz, ama varsayılan değer metnin üzerini rahat okunmayacak kadar güçlüydü. Artık %5 ile başlıyor; efekt görünür kalıyor ama yolunu kapatmıyor.
## [3.6.7] - October 2026

**Summary:** Tema seçici kısaldı ve varsayılan görünüm değişti. Altı macOS Finder tarzı tema ile henüz bitmemiş yerleşik *Açık* seçeneği kaldırıldı; uygulama artık yeni marka temalarından biri olan *Sıcak Kağıt (açık)* ile açılıyor. *Koyu* ve *Sistemi takip et* olduğu gibi kaldı.

### What changed

**Değişti: daha az tema ve yeni bir varsayılan.** Seçici bugüne kadar on iki yerleşik görünüm listeliyordu. Altı macOS Finder tarzı tema (macOS Native, Refined Modern ve Translucent Glass, her biri açık ve koyu sürümlü) kaldırıldı; hâlâ geliştirme aşamasında olarak işaretli yerleşik *Açık* seçeneği de öyle. Geriye *Koyu*, *Sistemi takip et* ve üç marka teması kaldı: *Sıcak Kağıt (açık)*, *Sıcak Kağıt (koyu)* ve *Vivid*. *Sıcak Kağıt (açık)* artık varsayılan: yeni bir kurulum onunla açılır ve Ctrl+T onunla *Koyu* arasında geçiş yapar. Kayıtlı temanız kaldırılanlardan biriyse, uygulama bir sonraki açılışta sizi *Sıcak Kağıt (açık)* temasına taşır ve diğer ayarlarınıza dokunmaz.

## [3.6.6] - October 2026

**Summary:** Uygulama hâlâ çalışırken güncelleme artık başarısız olmuyor. Yeni bir sürümü eskisinin üzerine kurmak, çalışan uygulamayı kapatma uyarısında «Tamam» dediğiniz halde «Uninstall was not successfully» ile durabiliyordu: eski kaldırıcı uygulamadan kendini kapatmasını istiyor, ama gerçekten kapandığını beklemiyordu; ardından işletim sistemine «kurulu program hâlâ kullanılıyor mu» diye soruyor, cevap hâlâ «evet» çıkıyor ve vazgeçiyordu. Artık kurulum programı uygulamayı kendisi kapatıyor ve program dosyası gerçekten serbest bırakılana kadar bekledikten sonra eski kaldırıcıyı çağırıyor; yani bu soru hiç sorulmuyor.

### What changed

**Düzeltildi: Güncelleme yolu, önceki sürümle birlikte yayımlanan kaldırıcıyı çalıştırır ve bu kaldırıcı artık değiştirilemez — çünkü zaten güncellenecek makinelerde duruyor. Çalışan uygulamadan kendini kapatmasını istiyor, hemen dönüyor ve yaklaşık iki saniye sonra işletim sistemine «kurulu program hâlâ kullanımda mı» diye soruyordu. Cevap yine «evet» çıkıyordu, bu yüzden «Uygulama çalışıyor, sonlandırmak için Tamam’a tıklayın» diyordu; «Tamam»a tıkladıktan sonra bile kapatma başarısız olabiliyor, kaldırıcı hata ile duruyor ve kurulum programı bunu başarısız kaldırma olarak bildiriyordu. Artık kurulum programı uygulamayı kendisi kapatıyor ve program dosyası yalnızca açılabilir hâle gelene kadar — yani hiçbir sürecin tutmadığı kanıtı — bekledikten sonra eski kaldırıcıyı çağırıyor. Bekleme iki yönde de geçerli: kurulumdan önce bir kez, kaldırmadan önce bir kez. Sonuç: soru hiç sorulmuyor ve güncelleme kendi yolunda ilerliyor.**

**Yeni: üç marka teması.** Tema seçici artık üç görünüm daha sunuyor. *Sıcak Kağıt (açık)* pencerenin tamamını krem rengi bir zemin üzerine yerleştirir; kartlar neredeyse köşesizdir, ayırıcılar saç teli kadar incedir ve küçük başlıklar serif yazıyla basılır. *Sıcak Kağıt (koyu)* aynı fikrin karanlık halidir: her zamanki soğuk grinin yerine sıcak bir siyaha yakın ton kullanılır. *Vivid* en gürültülü olanıdır: daha yuvarlak kartlar, solda derin çelik mavisi bir simge şeridi, her kartın sol kenarında dönüşümlü renkli bir çizgi ve elektrik moru vurgu rengi olarak. Üçü de yerleşimi değiştirmez: simge şeridi tam olarak eski genişliğini korur, paneller genişliklerini korur ve hiçbir denetim yer değiştirmez. Altı yerleşik temanın hiçbirinde görülmeyen markanın çelik mavisi artık durum çubuğunda ve ayrıntı panelinde.

## [3.6.5] - October 2026

**Summary:** İki görünür değişiklik. Tüm varsayılan arka planlar artık kurulum paketinin içinde ve anında değişiyor - ana sayfadaki kapak görseli, bir tanesini seçtiğiniz anda yeniden çiziliyor; hiç bitmeyebilecek bir indirmeyi beklemek yerine. Üstelik tema seçici artık macOS Finder tarzı altı görünüm sunuyor; her birinin açık ve koyu sürümüyle, hâlihazırda var olanların yanında.

### What changed

**Düzeltildi: Ana sayfadaki kapak görseli, arka plan seçildiği anda değişiyor.** Kapak resmine tıklamak arka plan yöneticisini açıyordu, ama oradan bir görsel seçmek görünür bir değişiklik yaratmıyordu - resim yerinde kalıyordu. Sebebi şuydu: tüm varsayılan arka planlar tıklama anında hâlâ ağdan çekiliyordu, bu yüzden değişim ya çok uzun sürüyor ya da hiç gerçekleşmiyordu. Artık hepsi kurulum paketinin içinde (21 görsel, yaklaşık 24 MB); liste hiçbir ağ isteği üretmeden açılıyor ve kapak saniyenin küçük bir bölümünde yeniden çiziliyor - test makinesinde yaklaşık 240 milisaniye.

**Eklendi: macOS Finder tarzı altı tema.** Tema seçici artık üç yeni görünüm içeriyor; her birinin açık ve koyu sürümüyle ve bunları mevcutlarla istediğiniz zaman değiştirebilirsiniz. *macOS Native* en sade olanı: beyaz pencere, açık gri kenar çubuğu, sistem mavisi, saç teli inceliğinde ayırıcılar. *Refined Modern* uygulamanın her zaman taşıdığı neredeyse siyah vurgu rengini korur; bunun yerine katmanları değiştirir: daha yuvarlak köşeler, daha yumuşak gölgeler, daha fazla nefes alanı. *Translucent Glass* pencerenin arkasındaki görselin menülerin ve açılır pencerelerin içinden görünmesine izin verir. Zaten var olan üçü - Açık, Koyu ve Sistemi izle - tam olarak oldukları gibi kalır.

## [3.6.4] - October 2026

**Summary:** Üç şey, biri görünmeyen. Uygulama artık çok daha az bellek kullanıyor - aynı makinede, aynı hesapta ve aynı diskte soğuk başlangıçtaki çalışma kümesi 961,2 MB'den 742,8 MB'ye (-%22,7), diskteki önbellek ise 805,58 MB'den 66,21 MB'ye (-%91,8) düşüyor. WebView2 işleme sürecinin çökmesi artık beyaz pencere bırakmıyor: bir gözcü sayfayı kendisi yeniden yüklüyor ve yalnızca sayfa geri gelmezse yeniden başlatma soruyor. Ayrıca genel arama kısa sorgularda artık boş dönme değil: "pdf", "doc" ya da "095" gibi terimler önceden hiçbir şey bulamıyordu.

### What changed

**İyileştirildi: Uygulama çok daha az bellek kullanıyor.** Arayüzün küçük resim önbelleği her görünüm değişiminde baştan kurulmuyor (işleme süreci 68 MB geri veriyor - azalmanın neredeyse tamamı buradan geliyor), gizli Quick View penceresi artık önceden başlatılmıyor (bir WebView2 işleme süreci daha eksik) ve yapısal bir dizi değişiklik (arama dizini, dizin izleme, sanallaştırılmış liste) kalanı karşılıyor. Biriken küçük resim ve arama dizini önbelleği de temizlendi: diskten 739 MB kazanıldı, ihtiyaç duyulduğunda yeniden kurulur.

**Eklendi: WebView2 çökmesi kendi kendine toparlanıyor.** İşleme süreci öldüğünde pencere beyaz kalıyor ve tek çıkış programı yeniden başlatmaktı. Artık bir gözcü onu izliyor: işleme süreci kaybolursa ya da arayüz 20 saniyeden uzun süre sinyal göndermezse sayfa yeniden yükleniyor. Sayfa geri dönerse hiçbir şey olmuyor; dönmezse sistem iletişim kutusu programı yeniden başlatmak isteyip istemediğinizi soruyor - her arıza için yalnızca bir kez.

**Düzeltildi: Genel aramada kısa sorgular hiçbir şey bulamıyordu.** "pdf", "doc" ya da "095" diye aramak genellikle boş bir liste döndürüyordu. Puanlama, "ad sorguyu içeriyor" durumunda erken dönüyor ve belirteç karşılaştırmasına hiç sıra gelmiyordu: "report.docx" içindeki "doc" gibi apaçık bir eşleşme yalnızca 0,845 puan alıyor, oysa üç karakterlik sorguların eşiği 0,9 - yani eşleşme atılıyordu ve uzantıya göre arama neredeyse hep boş çıkıyordu. Artık iki yol daha yüksek puanı koruyor, böylece adın başında olmayan bir eşleşme de eşiği geçiyor. Eşiğin kendisi değişmedi; kısa sorgulardaki bulanık eşleştirme eskisi kadar katı kalıyor.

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

**Özet:** Sistem panosu aracılığıyla diğer uygulamalarla entegrasyon, kutu seçimi, bağlı bölünmüş görünüm, bağlantı yönetimi, parola korumalı ZIP arşivleri, Windows'ta yerel Özellikler penceresi, genişletilmiş eklenti API'leri, İbranice dil desteği ve gezginde yapılan iyileştirmeler.

- [Yeni Özellikler](#yeni-özellikler)
  - [Sistem Panosu Entegrasyonu](#sistem-panosu-entegrasyonu)
  - [Kutu Seçimi](#kutu-seçimi)
  - [Bağlı Bölünmüş Görünüm](#bağlı-bölünmüş-görünüm)
  - [Bağlantı Yönetimi](#bağlantı-yönetimi)
  - [Yerel Özellikler Penceresi](#yerel-özellikler-penceresi)
  - [Liste Görünümünde Sütunları Yeniden Boyutlandırma ve Sıralama](#liste-görünümünde-sütunları-yeniden-boyutlandırma-ve-sıralama)
  - [Kök Konumlar Adresi](#kök-konumlar-adresi)
- [Eklentiler](#eklentiler)
  - [Eklenti API'leri ve Görünümleri](#eklenti-apileri-ve-görünümleri)
- [Yeni Ayarlar](#yeni-ayarlar)
- [Yeni Kısayollar](#yeni-kısayollar)
- [Yeni Diller](#yeni-diller)
- [Kullanıcı Deneyimi İyileştirmeleri](#kullanıcı-deneyimi-iyileştirmeleri)
  - [Arşiv Çıkarma](#arşiv-çıkarma)
  - [Izgara Sıralama](#ızgara-sıralama)
  - [Kabuk Uzantıları](#kabuk-uzantıları)
  - [Oturum Belleği](#oturum-belleği)
  - [Gezgin Performansı](#gezgin-performansı)
  - [Ana Sayfa ve Bağlam Menüleri](#ana-sayfa-ve-bağlam-menüleri)
- [Arayüz İyileştirmeleri](#arayüz-iyileştirmeleri)
- [Hata Düzeltmeleri](#hata-düzeltmeleri)

### Yeni Özellikler

#### Sistem Panosu Entegrasyonu

Sigma File Manager ile diğer uygulamalar arasında dosya, klasör ve görselleri sistem panosu aracılığıyla kopyalayıp yapıştırın.

- **Uygulamalar arası dosya aktarımı**: SFM'de öğeleri kopyalayın veya kesin ve Windows Dosya Gezgini gibi uygulamalara yapıştırın; diğer uygulamalardan kopyalanan yolları ve dosyaları da `Ctrl+V` ile gezgine yapıştırın;
- **Görsel yapıştırma**: tarayıcılardan ve diğer uygulamalardan kopyalanan görselleri doğrudan bir klasöre yapıştırın;
- **Çakışma pencereleri**: yapıştırılan öğeler zaten varsa `Yeniden adlandır` veya `Birleştir` seçeneğini kullanın; tek tek dosya çakışmalarını `Değiştir`, `Atla`, `İkisini de koru` veya `Tümüne uygula` seçenekleriyle çözün;
- **Pano araç çubuğu**: diğer uygulamalarda kopyalanan görseller ve dosya yolları için isteğe bağlı araç çubuğu önizlemesini kullanın;

Araç çubuğunun görünürlüğünü `Ayarlar > Arayüz görünümü > Pano` bölümünden ayarlayabilirsiniz. Araç çubuğu gizli olsa bile `Ctrl+V` ile yapıştırma çalışır.

![system-clipboard](./public/changelog/assets/2.2.0/system-clipboard.webp)

#### Kutu Seçimi

Gezginde boş alanda sürükleyerek bir seçim kutusuyla birden fazla öğe seçin.

- **Değiştiriciler**: mevcut seçime eklemek için `Ctrl` veya `Shift` tuşunu, seçimi tersine çevirmek için `Alt` tuşunu basılı tutun;
- **Daha kolay hedefleme**: sürüklemeyi daha kolay başlatmak için isteğe bağlı olarak liste öğelerinin iç boşluğunu ve ızgara aralıklarını artırın;

Bu özelliği `Ayarlar > Genel > Dosya görünümü > Kutu seçimini etkinleştir` bölümünden etkinleştirin.

![box-selection](./public/changelog/assets/2.2.0/box-selection.webp)

#### Bağlı Bölünmüş Görünüm

Daha sade, sütun düzenine benzer bir iş akışı sunan yeni `Bağlı` bölünmüş görünüm modunda, ilk panelde bir klasöre tıkladığınızda klasörün içeriği ikinci panelde gösterilir.

Mevcut bağımsız `Bölünmüş` modu değişmedi. Modu gezgin seçenekleri menüsündeki `Bölünmüş görünüm modu` bölümünden seçin veya `Ctrl+S` ile bölünmüş görünümü açıp kapatın.

Bilgi paneli simgesi de bölünmüş görünüm simgesinden daha kolay ayırt edilecek şekilde güncellendi.

![linked-split-view](./public/changelog/assets/2.2.0/linked-split-view.webp)

#### Bağlantı Yönetimi

Dosya sistemi bağlantılarını doğrudan gezginden oluşturun ve inceleyin.

- **Bağlantı oluşturma**: bağlam menüsündeki `Bağlantı oluştur` seçeneğiyle sembolik bağlantılar, kısayollar, sabit bağlantılar ve birleşimler oluşturun;
- **Bağlantı sütunları**: `Tür`, `Bağlantılar`, `Bağlantı hedefi` ve `Bağlantı durumu` için isteğe bağlı liste sütunlarını kullanın (`Geçerli`, `Bozuk`, `Bilinmiyor`, `Desteklenmiyor`);
- **Açma davranışı**: dizin kısayolları ve sembolik bağlantı klasörleri hedeflerine yönlendirir; diğer bağlantı hedefleri varsayılan uygulamayla açılır;

![link-handling](./public/changelog/assets/2.2.0/link-handling.webp)

#### Yerel Özellikler Penceresi

Windows'ta seçili öğeler için sistemin yerel `Özellikler` iletişim kutusunu bağlam menüsünden, eylemler menüsünden, `Alt+Enter` ile veya `Alt` + çift tıklamayla açın.

![native-properties](./public/changelog/assets/2.2.0/native-properties.webp)

#### Liste Görünümünde Sütunları Yeniden Boyutlandırma ve Sıralama

Liste görünümü sütunlarını çalışma biçiminize göre yeniden boyutlandırabilir ve sıralayabilirsiniz.

- **Yeniden boyutlandır**: genişlikleri değiştirmek için sütun kenarlarını sürükleyin;
- **Sıralama ve görünürlük**: sütunların sırasını ve görünürlüğünü liste başlığındaki `Sütunlar` açılır menüsünden yönetin;
- **Genişlik seçenekleri**: `Kullanılabilir genişliği doldur` ve `En küçük genişlikleri ayarla` seçeneklerini kullanın;

![list-column-resize](./public/changelog/assets/2.2.0/list-column-resize.webp)

#### Kök Konumlar Adresi

Kök `Konumlar` adresi, sürücüler ve sanal konumlar arasında daha hızlı geçiş yapabilmeniz için bunları tek bir yerde listeler.

- **Adres çubuğu**: bir sürücünün kök dizininden yukarı çıkın veya adres çubuğu ya da adres düzenleyici üzerinden `Konumlar`ı açın;
- **Sık kullanılanlar ve etiketler**: `Konumlar`, diğer dizinler gibi sık kullanılanlara eklenebilir ve etiketlenebilir;
- **Bölünmüş görünüm**: gezginden ayrılmadan panellerde farklı sürücülere geçmek için özellikle kullanışlıdır;

![root-locations-address](./public/changelog/assets/2.2.0/root-locations-address.webp)

### Eklentiler

#### Eklenti API'leri ve Görünümleri

Eklentiler artık ana uygulamanın daha fazla özelliğine ve yeni arayüz bileşenlerine erişebilir.

- **Yerel ikili dosyalar**: eklenti bağımlılıklarını otomatik kurulumla veya elle seçilen yerel ikili dosyalarla yapılandırın (`Eklentiler > Bağımlılıklar`);
- **HTTP istekleri**: eklentiler, manifestlerinde izin verilen adreslere HTTP istekleri gönderebilir;
- **Görünüm denetimi**: eklentiler gezgin düzeni ve sıralama tercihlerini uygulayabilir (görünüm izniyle);
- **Pano API'si**: eklentiler panoyu okuyup yazabilir (izinle);
- **Liste ve ayrıntı görünümü**: aranabilir bir liste ile ayrıntı panelini bir araya getiren yeni eklenti arayüzü;

![extension-local-binaries](./public/changelog/assets/2.2.0/extension-local-binaries.webp)

![extension-dependency-config](./public/changelog/assets/2.2.0/extension-dependency-config.webp)

![extension-list-detail](./public/changelog/assets/2.2.0/extension-list-detail.webp)

![extension-http-api](./public/changelog/assets/2.2.0/extension-http-api.webp)

### Yeni Ayarlar

- **Kutu seçimini etkinleştir**: boş alanda sürükleyerek birden fazla öğe seçin;
  `Ayarlar > Genel > Dosya görünümü > Kutu seçimini etkinleştir`
- **Dosya görünümü boşluklarını artır**: öğeleri daha kolay hedeflemek için liste iç boşluğunu ve ızgara aralıklarını artırın;
  `Ayarlar > Genel > Dosya görünümü > Dosya görünümü boşluklarını artır`
- **Quick View penceresini bellekte tut**: anında açılması için Quick View'ı bellekte yüklü tutun (yaklaşık 200 MB kullanır);
  `Ayarlar > Genel > Performans > Quick View penceresini bellekte tut`
- **Yazdırma penceresini bellekte tut**: anında açılması için Yazdırma penceresini bellekte yüklü tutun (yaklaşık 200 MB kullanır);
  `Ayarlar > Genel > Performans > Yazdırma penceresini bellekte tut`
- **Harici görseller için pano araç çubuğu**: diğer uygulamalarda kopyalanan görseller için pano araç çubuğunu göster;
  `Ayarlar > Arayüz görünümü > Pano`
- **Harici yollar için pano araç çubuğu**: diğer uygulamalarda kopyalanan dosya yolları için pano araç çubuğunu göster;
  `Ayarlar > Arayüz görünümü > Pano`
- **Dinamik bilgi paneli boyutu**: bilgi panelinin boyutunun içeriğe göre otomatik ayarlanmasını sağlayın; paneli elle yeniden boyutlandırmak bu seçeneği kapatır;
  `Ayarlar > Arayüz görünümü > Bilgi paneli > Dinamik bilgi paneli boyutu`
- **Bilgi paneli önizlemesinde tam boyutlu görüntü göster**: bilgi panelinde tam çözünürlüklü görselleri göster;
  `Ayarlar > Arayüz görünümü > Bilgi paneli > Bilgi paneli önizleme alanında tam boyutlu görüntüyü göster`
- **Video önizlemesini varsayılan olarak sessize al**: gezinirken bilgi paneli video önizlemelerini sessize al;
  `Ayarlar > Arayüz görünümü > Bilgi paneli > Video önizlemesini varsayılan olarak sessize al`
- **Video önizlemelerini otomatik oynat**: seçildiğinde bilgi panelinde videoları otomatik oynat;
  `Ayarlar > Arayüz görünümü > Bilgi paneli > Video önizlemelerini otomatik oynat`

### Yeni Kısayollar

- **Yerel Özellikler** (`Alt+Enter`): Windows'ta seçili öğelerin yerel Özellikler penceresini açın;

### Yeni Diller

- **İbranice** (`עברית`): sağdan sola yerleşim desteğiyle eksiksiz çeviri (`Ayarlar > Genel > Dil`);

### Kullanıcı Deneyimi İyileştirmeleri

#### Arşiv Çıkarma

ZIP çıkarma artık parolayla korunan arşivleri ve UTF-8 olmayan dosya adlarını destekler.

- **Parola korumalı ZIP**: çıkarma sırasında istendiğinde arşiv parolasını girin;
- **Dosya adı kodlaması**: `Arşiv çıkarma seçenekleri` bölümünden kodlama seçin; otomatik algılama tercih edilir, bölgesel kodlamalar ise gruplandırılmış yedek seçenekler olarak sunulur;

![archive-extraction-options](./public/changelog/assets/2.2.0/archive-extraction-options.webp)

![archive-extraction-encoding](./public/changelog/assets/2.2.0/archive-extraction-encoding.webp)

#### Izgara Sıralama

Izgara düzeni artık gezgin seçenekleri menüsünde kendine ait sıralama denetimleri sunar.

- **Sıralama ölçütü**: Ad, Öğeler, Boyut, Değiştirilme, Oluşturulma, Etiketler, Tür, Bağlantılar ve Bağlantı durumu;
- **Yön**: artan veya azalan sıralama tercihi, liste görünümünün sıralamasından ayrı olarak saklanır;

![grid-sorting](./public/changelog/assets/2.2.0/grid-sorting.webp)

#### Kabuk Uzantıları

Bağlam menüsünde, diğer uygulamaların kaydettiği modern kabuk uzantısı eylemleri `Kabuk uzantıları` altında gösterilebilir.

![shell-extensions](./public/changelog/assets/2.2.0/shell-extensions.webp)

#### Oturum Belleği

Bir sayfa veya panelden ayrılıp aynı oturumda geri döndüğünüzde kaydırma konumları ve etkin sekmeler geri yüklenir.

#### Gezgin Performansı

Büyük klasörlere ve medya dosyalarına göz atmak artık daha hızlıdır ve daha az bellek kullanır.

- **İlk yükleme**: dizinler açılırken ilk yükleme daha hızlı tamamlanır;
- **Simge yükleme**: özel ve sistem simgeleri daha az gecikmeyle görünür;
- **Liste kaydırma**: büyük dizinlerde daha akıcı liste kaydırma;
- **Medya önizlemeleri**: görsel, GIF ve video önizlemeleri daha duyarlıdır ve daha az bellek kullanır;
- **Dizin oluşturma**: genel arama için dizin oluşturma işlemi daha kararlıdır;

#### Ana Sayfa ve Bağlam Menüleri

- **Bağlantıyı kes**: desteklendiğinde ağ bağlantılarını veya çıkarılabilir aygıt bağlantılarını bağlam menüsünden kesin;
- **Tüm yinelenenleri kapat**: sekme menüsündeki `Tüm yinelenenleri kapat` seçeneği artık yalnızca geçerli sekmenin yinelenenlerini değil, çalışma alanındaki tüm yinelenen yolları kapatır;
- **Sağ tıklamayla seçimi temizleme**: gezginin boş arka planına sağ tıklamak, arka plan menüsü açılmadan önce geçerli seçimi temizler;
- **Ana sayfa eylemleri**: ana sayfa bağlam menüleri bir eylem seçildikten sonra kapanır, `Yeni sekmede aç` gezgini açar ve yeni sekmeler görünür alana kaydırılır;
- **Pencere sürükleme bölgesi**: Linux tarzı başlık çubuklarında sürükleme bölgesi, pencereyi daha kolay taşımak için araç çubuğu düğmelerinin üzerine uzanır;

![window-drag-region](./public/changelog/assets/2.2.0/window-drag-region.webp)

### Arayüz İyileştirmeleri

- **Etkin panel göstergesi**: bölünmüş görünüm açıkken durum çubuğunda etkin paneli daha net gösteren bir işaretçi;
- **Yeniden boyutlandırılabilir bilgi paneli**: bilgi panelinin genişliğini ve önizleme ile ayrıntılar arasındaki bölmeyi sürükleyerek yeniden boyutlandırın;
- **Kompakt bilgi paneli**: bilgi panelindeki özellikler için daha yoğun bir düzen;
- **Bağlam menüsü eylemleri**: `Kartı düzenle` seçeneği bir eylem düğmesi olarak gösterilir; eylem düğmeleri genel olarak daha küçüktür;
- **Gezgin stilleri**: uyarlanabilir düzen, bölünmüş görünümdeki etkin sekme stilleri ve komut paletindeki eklenti görünümü tasarımı iyileştirildi;
- **RTL düzen**: sağdan sola diller için daha temiz hizalama;

![resizable-info-panel](./public/changelog/assets/2.2.0/resizable-info-panel.webp)

![compact-info-panel](./public/changelog/assets/2.2.0/compact-info-panel.webp)

### Hata Düzeltmeleri

- **Yazarak arama**: Latin olmayan klavye düzenlerinde hızlı aramanın etkinleşmemesi düzeltildi;
- **Dizin yükleme**: bir dizin yüklendikten sonra girdilerin kendiliğinden yeniden sıralanması düzeltildi;
- **Özel simgeler**: özel simgelerin belirgin gecikmeyle yüklenmesi düzeltildi;
- **Izgara kartları**: ızgara düzeni kartlarının yüklenirken boyut değiştirmesi düzeltildi;
- **Izgara kaydırma çubuğu**: ızgara kaydırma çubuğunun yapışkan başlıkların arkasında gizlenmesi düzeltildi;
- **Hızlı seçim**: hızlı dosya seçiminin bazen dosyayı açması düzeltildi;
- **Terminal kısayolu**: `Alt+T` seçili girdi yerine geçerli dizin için terminal açacak şekilde düzeltildi;
- **Dosyaları aç**: açılan dosyaların yanlış çalışma dizininden başlatılması düzeltildi;
- **SMB paylaşımları**: SMB paylaşımlarındaki dosyaların açılamaması düzeltildi;
- **WSL yolları**: Windows'ta WSL ana bilgisayarının UNC yollarını işleme sorunu düzeltildi; `//wsl.localhost` sanal dağıtım listesine eklendi;
- **Varsayılan dosya yöneticisi**: ayar doğrudan Windows kurulumlarında kullanılmaya devam eder; Microsoft Store sürümünde artık kullanılamaz olarak gösterilir;
- **AppImage (Linux)**: `Could not create default EGL display: EGL_BAD_PARAMETER` hatası düzeltildi;
- **Eklenti yükleme (Linux)**: çok dosyalı dağıtım paketine sahip eklentilerdeki yükleme hataları düzeltildi;
- **Eklenti ayrıntıları**: genel bakış sayfasındaki hizalama stilleri düzeltildi;
- **Cihaz uyanması**: cihaz uyandıktan sonra uygulamanın yükleme durumunda takılması düzeltildi;
- **Güncelleme bildirimleri**: henüz yayımlanmamış sürümler için güncelleme bildirimlerinin görünmesi düzeltildi;
- **RTL**: sağdan sola düzen sorunları düzeltildi;
- **Çeviriler**: eksik ve yanlış çeviri dizeleri düzeltildi;

---

## [2.1.0] - May 2026

**Özet:** Gezgin performansındaki iyileştirmeler, otomatik oluşturulan küçük resimler, eklenti temaları, yazdırma, dosya önizlemeleri, yeni kısayollar, geliştirilmiş adres düzenleyici, yeniden tasarlanan durum merkezi ve sekme ile gezinti deneyimindeki iyileştirmeler.

- [Yeni Özellikler](#yeni-özellikler)
  - [Yazdırma](#yazdırma)
  - [Dosyaları Sekmelere Bırakma](#dosyaları-sekmelere-bırakma)
  - [Bilgi Panelinde Dosya Önizleme](#bilgi-panelinde-dosya-önizleme)
  - [Gezginin Liste Görünümü Sütunları](#gezginin-liste-görünümü-sütunları)
- [Eklentiler](#eklentiler)
  - [Eklentilerin Sağladığı Uygulama Temaları](#eklentilerin-sağladığı-uygulama-temaları)
  - [Eklentilerin Sağladığı Simge Temaları](#eklentilerin-sağladığı-simge-temaları)
- [Yeni Ayarlar](#yeni-ayarlar)
- [Yeni Kısayollar](#yeni-kısayollar)
- [Kullanıcı Deneyimi İyileştirmeleri](#kullanıcı-deneyimi-iyileştirmeleri)
  - [Büyük Dizin Performansı](#büyük-dizin-performansı)
  - [Hızlı Arama](#hızlı-arama)
  - [Adres Düzenleyici](#adres-düzenleyici)
  - [Durum Merkezi](#durum-merkezi)
  - [Gezinti ve Sekmeler](#gezinti-ve-sekmeler)
  - [Kısayol Yönetimi](#kısayol-yönetimi)
- [Arayüz İyileştirmeleri](#arayüz-iyileştirmeleri)
- [Hata Düzeltmeleri](#hata-düzeltmeleri)

### Yeni Özellikler

#### Yazdırma

Seçili dosyaları bağlam menüsü, eylemler menüsü veya `Ctrl+O` aracılığıyla doğrudan gezginden yazdırın.

- **Desteklenen biçimler**: görseller, PDF, metin biçimleri;
- **Hızlı çıkış**: yazdırma görünümünü `Escape` ile kapatın;

![printing](./public/changelog/assets/2.1.0/printing.webp)

#### Dosyaları Sekmelere Bırakma

Dosya veya dizinleri sekmelere sürükleyerek başka bir sekmede açık olan dizine taşıyın veya kopyalayın.

- **Bırakma hedefi olarak sekmeler**: gezginde dosya sürüklerken sekmeleri bırakma hedefi olarak kullanın;
- **Üzerine gelince etkinleştirme**: sürükleme sırasında bir sekmenin üzerinde beklediğinizde, öğeyi bırakmadan önce o sekme etkinleşir;
- **Bölünmüş sekmeler**: dizin sekme grupları, bölünmüş görünümün sekme yapısını korurken normal bırakma davranışını sürdürür;

![file-drop-to-tabs](./public/changelog/assets/2.1.0/file-drop-to-tabs.webp)

#### Bilgi Panelinde Dosya Önizleme

Bilgi paneli artık yalnızca görselleri ve videoları değil, Quick View'ın desteklediği tüm dosya türlerini önizleyebilir.

- **Medya önizlemeleri**: görseller için oluşturulan küçük resimler kullanılır, video ve ses dosyalarında yerel denetimler sunulur, PDF'ler ise panel içinde görüntülenir;
- **Metin önizlemeleri**: metin dosyaları, güvenli bir boyut sınırıyla kod çözümü yapılmış kompakt bir önizleme gösterir;
- **Yedek görünüm**: desteklenmeyen dosya ve klasörler için basit simge yer tutucuları gösterilmeye devam eder;

![info-panel-file-preview](./public/changelog/assets/2.1.0/info-panel-file-preview.webp)

#### Gezginin Liste Görünümü Sütunları

Liste görünümü artık daha fazla isteğe bağlı sütun sunuyor ve meta verilerin doğrudan satır üzerinden yönetilmesini kolaylaştırıyor.

- **Oluşturulma sütunu**: oluşturma tarihini görüntüleyin ve bu tarihe göre sıralayın;
- **Etiketler sütunu**: etiketleri doğrudan liste görünümünde görüntüleyin; sütun üzerinden etiket ekleyin, kaldırın veya düzenleyin;

![navigator-list-columns](./public/changelog/assets/2.1.0/navigator-list-columns.webp)

### Eklentiler

#### Eklentilerin Sağladığı Uygulama Temaları

Eklentiler artık uygulamanın tamamında kullanılabilen renk temaları sağlayabilir. Yüklü tema eklentileri tema seçicide görünür.

#### Eklentilerin Sağladığı Simge Temaları

Eklentiler artık klasörler ve dosyalar için gezgin simge temaları sağlayabilir.

- **Ayrı seçimler**: klasör ve dosya simge temalarını `Ayarlar > Arayüz görünümü > Simge teması` içinde bağımsız seçin;
- **Yerleşik ve eklenti temaları**: yerleşik varsayılan veya sistem simge temalarını ya da etkinleştirilmiş herhangi bir eklenti temasını kullanın;
- **Tema eşleştirme**: eklentilerin sağladığı temalar dosya uzantısına, dosya adına, klasör adına ve klasörün genişletilmiş olup olmamasına göre simgeler tanımlayabilir;

### Yeni Ayarlar

- **Etkin sekme metnini kalın yap**: etkin sekme başlığını kalın yapın (`Ayarlar > Sekmeler > Sekme görünümü > Etkin sekme metnini kalın yap`);

![bold-active-tab-text-setting](./public/changelog/assets/2.1.0/bold-active-tab-text-setting.webp)

### Yeni Kısayollar

- **Bölünmüş görünümü aç/kapat** (`Ctrl+S`): gezginde bölünmüş görünümü gösterin veya gizleyin;
- **Kapatılan sekmeyi geri yükle** (`Ctrl+Shift+T`): en son kapatılan sekme grubunu geri yükleyin;
- **Dosya / dizin oluştur** (`Ctrl+Shift+M` / `Ctrl+Shift+N`): geçerli dizinde yeni bir dosya veya dizin oluşturun;
- **Seçili dosyayı yazdır** (`Ctrl+O`): seçili dosyayı yazdırın;
- **Kopyalanan yolu aç** (`Ctrl+Shift+V`): panodaki geçerli bir yolu açın;
- **Sayfalar arasında geç** (`Alt+1` - `Alt+5`): Ana Sayfa, Gezgin, Gösterge Paneli, Ayarlar ve Eklentiler arasında geçiş yapın;
- **Dizin geçmişinde gezin** (`Alt+Left` / `Alt+Right`): gezgin geçmişinde geri veya ileri gidin;
- **Üst dizine git** (`Alt+Up`): üst dizine gidin;
- **Fare geçmiş düğmeleri** (`Mouse Button 4` / `Mouse Button 5`): farenin yan düğmeleriyle geri ve ileri gidin;

![create-file-directory-shortcuts](./public/changelog/assets/2.1.0/create-file-directory-shortcuts.webp)

![navigator-shortcuts](./public/changelog/assets/2.1.0/navigator-shortcuts.webp)

### Kullanıcı Deneyimi İyileştirmeleri

#### Büyük Dizin Performansı

Gezinti, hızlı arama ve yoğun medya içeren klasörler artık daha hızlı yanıt verir ve daha az bellek kullanır.

- **Oluşturulan küçük resimler**: her dosya kartında tam boyutlu medya yüklemek yerine görsel ve videolar için daha küçük boyutlarda önizlemeler oluşturulur;
- **Aşamalı görseller**: ızgara görsel kartları, nihai küçük resim hazır olana kadar bulanık düşük çözünürlüklü bir küçük resim gösterebilir;
- **Küçük resim oluşturmayı iptal etme**: klasör veya görünür girdiler değiştiğinde küçük resim oluşturma işlemi iptal edilebilir;
- **Görüntüleme performansı**: büyük dizinlerdeki girdiler daha verimli görüntülenir; Quick View ise oluşturulan küçük resimleri sanal bir listeyle gösterir;

![low-res-image-thumbnail-preview](./public/changelog/assets/2.1.0/low-res-image-thumbnail-preview.webp)

#### Hızlı Arama

Hızlı aramanın artık iki modu vardır: pasif ve etkin:

- **Pasif mod**: yazmaya başladığınızda otomatik olarak etkinleşir. Arama alanına odaklanmadan girdileri filtreler ve gezinmeyi engellemez.
- **Etkin mod**: `Ctrl+F` ile etkinleşir. Arama alanına odaklanır ve gezinmeyi engeller ancak girilen sorgu üzerinde daha ayrıntılı denetim sağlar.

Diğer değişiklikler:

- **Yazarak filtreleme**: alfasayısal tuşlara basmak artık etkin panelde her zaman hızlı aramayı (pasif mod) başlatır;
- **Klavye gezintisi**: ilk eşleşen öğe otomatik seçilir;
- **Açılır panel tasarımı**: hızlı arama paneli artık daha kompakttır ve dizin öğelerinin üzerini kapatmaz;

![quick-search](./public/changelog/assets/2.1.0/quick-search.webp)

#### Adres Düzenleyici

Adres düzenleyici artık daha kapsamlı bir yol açma aracı olarak kullanılabilir.

- **Dosyalar ve dizinler**: adres düzenleyiciden dizinlerin yanı sıra dosyaları da açın;
- **Sık kullanılan yollar**: sık kullandığınız yolları hızla açmaya odaklanan moda geçin;
- **Öneriler**: dizin girdilerine, tam eşleşmelere, son yollara, etiketli öğelere, kullanıcı klasörlerine ve sistem sürücülerine göz atın;
- **Klavye eylemleri**: düzenleyiciden geri, ileri veya yukarı gidin ve bir girdiyi üst dizininde görüntüleyin;

![address-editor](./public/changelog/assets/2.1.0/address-editor.webp)

#### Durum Merkezi

Durum merkezi artık daha anlaşılır işlem grupları sunan, araç çubuğuna yerleştirilmiş kompakt bir bileşendir.

- **Etkin işlem sayısı**: araç çubuğu düğmesi, etkin işlem sayısını gösteren bir rozete dönüşür;
- **İşlem grupları**: etkin ve tamamlanan işlemler birbirinden ayrılır; tamamlanan işlemler daraltılabilir bir bölümde gösterilir;
- **Tümünü iptal et**: etkin işlemlerin tümünü bölüm başlığından tek seferde iptal edin;
- **İşlem kartları**: işlem kartlarında `Kopyalama | Başarılı` veya `Arşiv | Hata` gibi daha anlaşılır tür ve durum etiketleri gösterilir;
- **Pano kurtarma**: yapıştırma işlemi, bir görev kuyruğa alındığında panoyu hemen temizler ve görev başarısız olursa içeriği geri yükler;

![status-center](./public/changelog/assets/2.1.0/status-center.webp)

#### Gezinti ve Sekmeler

Gezginde dolaşma ve sekme davranışları artık daha öngörülebilirdir.

- **Kenar çubuğundaki sürücüler**: gezinti kenar çubuğunda bir sürücüye tıkladığınızda sürücü geçerli sekmede açılır;
- **Geçerli dizin**: adresin geçerli dizini gösteren son bölümü daha belirgindir; bu bölümün bağlam menüsü, üzerine sağ tıklayarak açılır;
- **Kapatılan sekmeler**: geri yüklenen sekmeler önceki konumlarına döner, yeniden adlandırılmış yolları korur ve silinen yolları ana sayfaya yönlendirir;
- **Duyarlı düzen**: araç çubuğundaki gezinti düğmeleri daha erken daralır, çok dar panellerde bölünmüş görünüm adres çubukları ikinci satıra geçer ve kompakt sekmeler tutarlı yüksekliklerini korur;

![nav-sidebar-drive-current-tab](./public/changelog/assets/2.1.0/nav-sidebar-drive-current-tab.webp)

![current-directory-address-bar](./public/changelog/assets/2.1.0/current-directory-address-bar.webp)

#### Kısayol Yönetimi

Kısayol düzenleme arayüzü artık çakışmaları ve özelleştirmeleri daha anlaşılır biçimde yönetir.

- **Birden fazla atama**: bir eyleme birden fazla kısayol atayın;
- **Kısayol atamasını kaldırma**: atanmış kısayolları kaldırın;
- **Çakışan kısayolu değiştirme**: çakışan bir kısayolu doğrudan çakışma iletişim kutusundan değiştirin;
- **Kısayol listesi menüsü**: kısayol listesindeki bir bağlam menüsünden kısayolları yönetin;

![shortcut-editor](./public/changelog/assets/2.1.0/shortcut-editor.webp)

#### Sürükle ve Bırak

`Alt+Tab` ile uygulamalar arasında geçerken dışarı sürükleme işlemini başlatabilirsiniz. Böylece dosyaları, yalnızca imleci pencerenin dışına çıkararak değil, uygulama değiştirerek de dışarı sürükleyebilirsiniz;

### Arayüz İyileştirmeleri

- **Seçim halkası**: gezgin seçim halkasının opaklığı ve konumu, panel başlığı stilleri ve klavye odak davranışı iyileştirildi;
- **Sekme çubuğu**: sekme çubuğunun stilleri ve etkin sekmenin okunabilirliği iyileştirildi;
- **Tema seçimi**: tema seçme arayüzünün tasarımı iyileştirildi;
- **Hızlı erişim**: hızlı erişim panelinin stilleri geliştirildi;
- **Açılış ekranı**: uygulama başlatılırken gösterilen bir açılış ekranı eklendi;
- **Açılır panel görünürlüğü**: yarı saydam açılır panel öğelerinin görünürlüğü iyileştirildi;
- **Araç ipuçları**: daha fazla araç çubuğu düğmesine araç ipuçları eklendi;
- **Çeviriler**: Japonca ve Vietnamca çeviri metinleri iyileştirildi, yerelleştirme yapısı sadeleştirildi;

![selection-ring](./public/changelog/assets/2.1.0/selection-ring.webp)

![tab-bar-styles](./public/changelog/assets/2.1.0/tab-bar-styles.webp)

![narrow-window-layout](./public/changelog/assets/2.1.0/narrow-window-layout.webp)

### Hata Düzeltmeleri

- **Eşlenmiş sürücüler**: eşlenmiş ağ sürücülerinden uygulama dışına sürükleyip bırakmanın çalışmaması düzeltildi;
- **Klavye kaydırma**: ilk satırın yapışkan başlığın arkasında gizlenmesi düzeltildi;
- **Başlangıç donması**: başlangıç ve güncelleme kontrolleri sırasında yavaş senkron sistem çağrılarının neden olduğu nadir çok dakikalık Windows başlangıç donmaları düzeltildi;
- **Arşiv çıkarma**: arşivler çıkarılırken Unix dosya modları korundu;
- **Eklenti HTTP istekleri**: kalıcı 2xx dışı yanıtların işlenmesi yeniden sağlandı ve yeniden denemeler arasındaki bekleme iptal edilebilir hale getirildi;
- **Komut paleti**: kısayolu özelleştirildiğinde komut paleti araç çubuğu düğmesi düzeltildi;
- **Izgara aralık seçimi**: ızgara görünümünde aralık seçiminin kapsam dışındaki girdileri seçmesi düzeltildi;
- **Bağlam menüleri**: seçili öğe ve geçerli dizin bağlam menülerinin eylem tıklamalarından sonra açık kalması düzeltildi;
- **Kısayol kaydı**: pencere yeniden yüklemesinden sonra kısayol kayıt hataları düzeltildi;
- **Tema uygulama**: seçili temaların tüm pencerelerde uygulanmaması düzeltildi;
- **macOS taşıma işlemleri**: macOS'ta birimler arası taşıma işlemleri düzeltildi ve paket hedeflerine taşıma etkinleştirildi;
- **Varsayılan dosya yöneticisi**: etkinleştirme başarısız olduğunda veya önceki sistem değerleri geri yüklenirken Windows'un varsayılan dosya yöneticisi kayıt defteri değerlerinin daha güvenli biçimde geri yüklenmesi sağlandı;

![keyboard-scroll-floating-header](./public/changelog/assets/2.1.0/keyboard-scroll-floating-header.webp)

---
## [2.0.0-beta.3] - April 2026

**Özet:** Mağazalı eklenti sistemi, LAN dosya paylaşımı, hızlı erişim menüsü, zip arşivleri, WSL sürücüleri, etiket düzenleme, geliştirilmiş hızlı önizleme ve arama, görsel efekt iyileştirmeleri ve birçok kullanıcı deneyimi ve kararlılık iyileştirmesi.

### Yeni Özellikler

#### Eklenti Sistemi

Açık mağazalı tam eklenti sistemi.

- **Mağaza**: mağazadan eklentilere göz atın, yükleyin ve yönetin;
- **Yerel yükleme**: eklentileri yerel klasörden yükleyebilirsiniz;
- **Komut paleti**: uygulama ve eklenti komutlarını etkinleştirmenin yeni yolu;
- **Yetenekler**: eklentiler yerel ve genel kısayolları, bağlam menüsü öğelerini, ayarları, tam sayfaları ve komutları kaydedebilir;
- **Sürüm yönetimi**: eklentilerin farklı sürümlerini yükleyebilir ve otomatik güncellemeyi etkinleştirebilirsiniz;
- **Yerelleştirme**: eklentiler farklı diller için çeviriler sağlayabilir;
- **İkili dosya yönetimi**: eklentiler ikili dosyaları kullanabilir (ffmpeg, deno, node, yt-dlp, 7z ve diğer mevcut ikili dosyalar);
- **Korumalı çalıştırma**: eklentiler ayrıntılı izinlerle yalıtılmış ESM korumalı alanlarında çalışır;

#### Varsayılan dosya yöneticisi

Artık SFM'yi Windows'ta varsayılan dosya yöneticisi yapabilirsiniz (`Ayarlar > Deneysel`). Bu ayar etkinleştirildiğinde, çoğu sistem dosya eylemi SFM'ye yönlendirilir:

- Dosya Gezgini uygulama simgesi;
- `Ctrl+E` kısayolu;
- Dosyayı klasörde göster;
- İndirmeleri göster (tarayıcıda dosya indirdiğinizde);
- Terminal komutları: "start {yol}", "code {yol}" vb.
- Ve daha fazlası;

"Geri Dönüşüm Kutusu", "Denetim Masası" gibi yerel sistem görünümleri ve bu tür derinden entegre programlar yerel Dosya Gezgini'ne geri yönlendirilir.

#### LAN Paylaşımı

Dosya ve dizinleri doğrudan uygulamadan yerel ağınız üzerinden paylaşın ve yayınlayın.

LAN paylaşımına gezgin araç çubuğundaki düğmeden veya herhangi bir dosya ya da dizin üzerindeki bağlam menüsünden erişin. Bir paylaşım etkin olduğunda, QR kodu ve paylaşılabilir URL'ler görüntülenir. İki mod mevcuttur:

- **Yayınlama**: dosya ve dizinleri web tarayıcısı aracılığıyla ağınızdaki herhangi bir cihaza yayınlayın;
- **FTP**: diğer uygulamalardan doğrudan erişim için dosyaları FTP üzerinden paylaşın. Diğer cihazdan bilgisayara dosya indirebilir ve yükleyebilirsiniz;

#### Hızlı Erişim Menüsü

Kenar çubuğundaki "Gösterge Paneli" düğmesi artık hızlı erişim menüsü olarak çalışır. Üzerine geldiğinizde Sık Kullanılanlarınızı ve Etiketli öğelerinizi gösteren bir panel açılır.

Paneldeki tüm öğeler gerçek dizin girdileridir - öğeleri sürükleyip bırakabilir, sağ tıkla bağlam menülerini açabilir ve tüm standart dosya işlemlerini gerçekleştirebilirsiniz.

`Ayarlar > Arayüz görünümü > Fareyle üzerine gelindiğinde hızlı erişim panelini aç` bölümünden devre dışı bırakılabilir.

#### Zip Arşivleri

Dosya tarayıcısı eylemler menüsünden doğrudan zip arşivlerini sıkıştırın ve çıkarın:

- **Çıkar**: bir `.zip` dosyasını geçerli dizine veya adlandırılmış bir klasöre çıkarın;
- **Sıkıştır**: seçili dosya ve dizinleri bir `.zip` arşivine sıkıştırın;

#### WSL Sürücü Algılama

Windows'ta uygulama artık yüklü WSL dağıtımlarını otomatik olarak algılar ve sürücülerini gezginde göstererek WSL dosya sistemlerini yerel olarak gezmenize olanak tanır.

#### Etiket Düzenleme

Artık etiket adlarını ve renklerini düzenleyebilirsiniz. Etiketleri yeniden adlandırmak, renklerini değiştirmek veya silmek için herhangi bir dosya ya da dizinde etiket seçiciyi açın.

#### Uygulama İçi Güncellemeler

Artık uygulamadan çıkmadan güncelleme bildiriminden doğrudan güncellemeleri indirip yükleyebilirsiniz.

#### Yolu Kopyala

Dosya ve dizin bağlam menüsüne "Yolu kopyala" seçeneği eklendi.

#### Yinelenen Sekmeleri Kapat

Sekme çubuğundan yinelenen sekmeleri kapatma özelliği eklendi; aynı dizine işaret eden tüm sekmeler kaldırılır.

#### Ana Sayfa ve Gösterge Paneli Bağlam Menüleri

Ana sayfa ve gösterge panelindeki öğeler artık gezginde mevcut olan işlevsellikle eşleşen tam bağlam menülerine sahiptir.

### Yeni Ayarlar

- **Ana sayfa medya afişini göster**: ana sayfa medya afişini gösterin veya gizleyin (`Ayarlar > Arayüz görünümü > Ana sayfa medya afişi`);
- **Araç ipucu gecikmesi**: araç ipuçlarının görünmesinden önceki gecikmeyi yapılandırın (`Ayarlar > Arayüz görünümü > Araç ipuçları`);
- **Göreli zaman**: son zaman damgalarını göreli biçimde görüntüleyin, ör. "5 dk önce" (`Ayarlar > Genel > Tarih / saat`);
- **Tarih ve saat biçimi**: ay biçimini, bölgesel biçimi, 12 saatlik saati, saniyeleri ve milisaniyeleri yapılandırın (`Ayarlar > Genel > Tarih / saat`);
- **İletişim kutusu arka plan bulanıklığı**: iletişim kutusu arka planları için bulanıklık yoğunluğunu ayarlayın (`Ayarlar > Arayüz görünümü > Stil ayarları`);
- **Parlaklık ve kontrast filtreleri**: uygulama arayüzü için parlaklık ve kontrast stil filtrelerini ayarlayın (`Ayarlar > Arayüz görünümü > Stil ayarları`);
- **Kaplama medya parlaklığı**: görsel efektler kaplama medyasının parlaklığını ayarlayın (`Ayarlar > Arayüz görünümü > Görsel efektler`);
- **Görsel Efektler Karıştırma Modu**: arka plan medyasının uygulama arayüzüyle nasıl karıştığını seçmenize olanak tanıyan görsel efektler için karıştırma modunu ayarlayın (`Ayarlar > Arayüz görünümü > Görsel efektler`);
- **Arka plan videosunu duraklat**: uygulama boşta veya simge durumuna küçültülmüşken ana sayfa afişini ve arka plan videosunu duraklatın (`Ayarlar > Arayüz görünümü > Görsel efektler`);
- **Varsayılan dosya yöneticisi**: Sigma File Manager'ı Windows'ta varsayılan dosya gezgini olarak ayarlayın (`Ayarlar > Deneysel`);
- **Sistem girişinde başlat**: sisteme giriş yaptığınızda uygulamayı otomatik olarak başlatın (`Ayarlar > Genel > Başlangıç davranışı`);

### Yeni Kısayollar

- **Geçerli dizin yolunu kopyala** (`Ctrl+Shift+C`): geçerli dizin yolunu panoya kopyalayın;
- **Geçerli dizini yenile** (`F5`): gezgin dosya listesini yenileyin;
- **Yakınlaştır / uzaklaştır** (`Ctrl+=` / `Ctrl+-`): arayüz yakınlaştırmasını artırın veya azaltın;
- **Tam ekran** (`F11`): tam ekran modunu açın/kapatın;

### Yeni Diller

- **Hintçe**;
- **Urduca**;

### Kullanıcı Deneyimi İyileştirmeleri

#### Hızlı Önizleme İyileştirmeleri

- **Medya gezintisi**: hızlı önizlemeyi kapatmadan geçerli dizindeki dosyalar arasında gezinin;
- **Metin dosyası önizlemesi**: doğru kodlama algılama, satır içi düzenleme ve ayrıştırılmış markdown oluşturma ile geliştirilmiş metin dosyası önizlemesi;

#### Hızlı Arama İyileştirmeleri

- **Tüm özellikler**: herhangi bir dosya özelliğine göre arama yapın - ad, boyut, öğe sayısı, değiştirilme, oluşturulma, erişilme, yol veya MIME türü (ör. `modified: today`, `mime: image`);
- **Boyut aralıkları**: karşılaştırmalar ve aralıklar kullanarak boyuta göre filtreleyin (ör. `size: >=2mb`, `size: 1mb..10mb`);

#### Dosya İşlemleri

- **Çakışma çözümü güvenliği**: kazara veri kaybını önlemek için çakışma çözümü penceresindeki dosya güvenliği iyileştirildi;
- **Tek kullanımlık yapıştırma**: kopyalanan öğeler yalnızca bir kez yapıştırılabilir, kazara yinelenen yapıştırmaları önler;
- **Metin kopyalama**: dosya seçili değilken `Ctrl+C` ile arayüz metnini kopyalamaya izin verir;

#### Görsel Efektler

- **Arka plan yöneticisi**: merkezi arka plan özelleştirmesi için ayarlar sayfasına arka plan yöneticisi eklendi;
- **Arka plan efektlerini sıfırla**: arka plan efektleri ayarlarına sıfırlama düğmesi eklendi;

#### Diğer

- **Uygulama boyutu küçültme**: yüksek çözünürlüklü yerleşik arka planlar hariç tutularak ve medya afişi düzenleyicisinde sıkıştırılmış önizlemeler kullanılarak uygulama paketi boyutu küçültüldü;
- **Genel arama**: boş durumda "ayarları göster" düğmesi gösteriliyor ve varsayılan arama derinliği artırıldı;
- **Windows kısayolları**: `.lnk` dosyaları artık harici olarak başlatmak yerine hedeflerini gezginde açar;
- **Gösterge paneli**: etiketli bölüm düzeni iyileştirildi;
- **Adres çubuğu bağlam menüsü**: adres çubuğu öğelerine bağlam menüsü eklendi;
- **Gezgin bağlam menüsü**: gezginde boş alana tıklandığında bağlam menüsü gösterme;
- **Yeni sekmede aç**: orta fare düğmesi tıklamasıyla dizinleri yeni sekmede açın;
- **Sekme kaydırma**: yeni eklenen sekmeler otomatik olarak görünüme kaydırılır;
- **Menü odağı**: menüler artık dışarı tıklanarak kapatıldığında tetikleyici düğmelerine odak döndürmez;
- **Aramayı kapat**: `Escape` ile genel aramayı kapatın;
- **Daha hızlı başlatma**: ayarların Rust'ta önceden yüklenmesiyle uygulama başlatma hızı hafifçe iyileştirildi;
- **Kullanıcı dizinleri**: ana sayfada kullanıcı dizinleri ekleme ve kaldırma özelliği eklendi;
- **Liste sınırları**: performansı artırmak için sık kullanılan ve geçmiş listesi girdileri sınırları azaltıldı;

### Arayüz İyileştirmeleri

- **Araç çubuğu simgeleri**: uygulama genelinde araç çubuğu simge renkleri birleştirildi;
- **Kart animasyonları**: kartlara kademeli ve belirme efektleri eklendi;
- **Açık tema**: açık tema renkleri ve kontrastı iyileştirildi;
- **Başlatma kararlılığı**: titreşimi azaltmak için uygulama başlatma sırasında görsel kararlılık iyileştirildi;
- **Bildirimler**: daha iyi tutarlılık için bildirim tasarımı iyileştirildi;
- **Sekme otomatik kaydırma**: gezgin sayfası açılırken seçili sekme otomatik olarak görünüme kaydırılır;
- **Kök yol etiketleri**: sekmeler ve bilgi paneli genelinde kök yol etiketleri normalleştirildi;
- **Çeviriler**: uygulama genelinde çeviriler iyileştirildi;

### Hata Düzeltmeleri

- Birçok öğe kopyalama veya taşımanın arayüzü dondurması düzeltildi; durum merkezine dosya işlemi ilerlemesi eklendi;
- Birçok öğe silmenin arayüzü dondurması düzeltildi; durum merkezine silme ilerlemesi eklendi;
- Izgara düzeninde başka bir öğenin zaten menüsü açıkken geçerli dizin için bağlam menüsünün açılmaması düzeltildi;
- Bilgi panelinin geçerli dizin için tüm bilgileri göstermemesi düzeltildi;
- Uygulama kısayollarının yalnızca ana pencere yerine hızlı önizleme penceresinde kaydedilmesi düzeltildi;
- Web tarayıcılarından sürüklenen dosyaların işlenmemesi düzeltildi;
- Harici URL bırakmalarından gelen dosya adlarının geçerli segmentleri korumaması düzeltildi;
- Ana sayfa afişinin sürüklenebilir olması düzeltildi;
- Dosya yoluna göre anahtarlanmayan sistem simgesi önbelleğinin yanlış simgelere neden olması düzeltildi;
- Gezginde erişilemeyen Windows kök girdilerinin gösterilmesi düzeltildi;
- Bazı klavye düzenlerinde özel kısayolların tanınmaması düzeltildi;
- Linux'ta SSHFS bağlantıları düzeltildi;
- Kırıntı tıklamasında adres çubuğunun yinelenen geçmiş girdileri oluşturması düzeltildi;
- Genel arama sonuçlarının klavye gezintisine yanıt vermemesi düzeltildi;
- Genel arama sonuçlarının tıklamada açılmaması düzeltildi;
- Artımlı indekslemeden sonra genel arama durumunun eşitlenmemesi düzeltildi;
- Bazı uygulamalarda giden dosya sürükle-bırakın çalışmaması düzeltildi;
- Uygulama genelinde tutarsız kısayol rozeti tasarımı düzeltildi;
- Dar panellerde gezgin sütun görünürlüğü düzeltildi;

---

## [2.0.0-beta.2] - February 2026

**Özet:** Genel kısayollar, yeni ayarlar, yeni özellikler, geliştirilmiş dosya filtreleme, geliştirilmiş adres çubuğu, ana sayfa afişi iyileştirmeleri ve hata düzeltmeleri.

### Genel Kısayollar

Artık uygulama odakta olmasa bile klavye kısayollarını kullanarak uygulamayla etkileşim kurabilirsiniz.

Eklenen kısayollar:

- Uygulama penceresini göstermek ve odaklamak için `Win+Shift+E`;

### Yeni ayarlar

Son sekme kapatıldığında ne olacağını seçmek için ayar eklendi.

![Son sekmeyi kapat ayarı](./public/changelog/assets/beta-2/setting-close-last-tab.png)

### Yeni özellikler

Yeni erken önizleme özellikleri eklendi:

- Ağ konumları: bir ağ konumuna bağlanmanızı sağlar (SSHFS (SSH) / NFS / SMB / CIFS);
- [Linux] Sürücü bağlama: konumları ayırmanızı sağlar;

### Dosya Filtresi

Dosya filtresi iyileştirildi:
- Artık dizin değiştirdiğinizde otomatik olarak temizlenir ve kapanır;
- "Yazarken filtrele" özelliği ilk panelde değil, seçili panelde etkinleşir;

### Adres Çubuğu

- Geliştirilmiş tasarım ve otomatik tamamlama mantığı;
- Yol ayırıcıları artık herhangi bir üst dizine hızlı gezinti sağlayan açılır menülerdir;

![Ayırıcı menüleri](./public/changelog/assets/beta-2/divider-menus.png)

### Ana Sayfa Afişi / Arka Plan Efektleri

- Geliştirilmiş medya afişi düzenleyici tasarımı:
  - Medya afişi seçenekler menüsü artık görünümü engellemamek için aşağı doğru açılır;
  - Artık arka plan konumu düzenleyicisini kapatmak için dışarı tıklayabilirsiniz;
  - URL girişi özel arka planların üstüne taşındı;
- Özel resimler/videolar arka plan görsel efektlerinde kullanılabilir;
- Bazı varsayılan medya afişi resimleri kaldırıldı;
- Yeni afiş resmi "Exile by Aleksey Hoffman" eklendi;

### Kullanıcı Deneyimi İyileştirmeleri

- Uygulama başlatıldığında önceki pencere konumunu geri yükler;
- Geçerli sekme artık `Ctrl+W` kısayolu veya orta fare düğmesi tıklamasıyla kapatılabilir;
- Izgara düzeni görünümünde dosya simgesi boyutu artırıldı;

### Hata Düzeltmeleri

- Sekmeler arasında dosya taşımanın bazen yanlış konuma taşıması düzeltildi;
- Gezginin bazen dizinler için yanlış sistem simgeleri göstermesi düzeltildi;
- Birden fazla uygulama ve sistem tepsisi örneği oluşturulması düzeltildi;
- Kabuk eklentileri menüsünün düzenli olarak verileri yeniden alarak listeyi sürekli en üste kaydırmaya zorlaması düzeltildi;

## [2.0.0-beta.1] - February 2026

**Özet:** Klavye gezintisi, yeni kısayollar, terminalde açma, dizin otomatik yenileme, sürükle-bırak ve geliştirilmiş arama ve liste görünümleri dahil büyük kullanılabilirlik ve tasarım iyileştirmeleri.

### Klavye Gezintisi

Izgara ve liste düzenleri ve bölünmüş görünüm için tam destekle klavye kullanarak dosyalarda gezinin.

- Izgara görünümünde mekansal gezinti ve liste görünümünde sıralı gezinti için ok tuşları;
- Seçili dizin veya dosyayı açmak için Enter, geri gitmek için Backspace;
- Bölünmüş görünüm panelleri arasında odak geçişi için Ctrl+Sol / Ctrl+Sağ;
- Geçerli dizini yeni sekmede açmak için Ctrl+T;
- Tüm gezinti kısayolları Ayarlar > Kısayollar bölümünde özelleştirilebilir;

### Dizin Otomatik Yenileme

Gezgin görünümü, geçerli dizinde dosyalar oluşturulduğunda, silindiğinde, yeniden adlandırıldığında veya değiştirildiğinde otomatik olarak yenilenir.

- Harici uygulamalar tarafından değiştirildiğinde dosya boyutları otomatik olarak güncellenir;
- Aşırı yenilemeleri önlemek için geciktirmeli verimli dosya sistemi izleme;
- Akıllı fark tabanlı güncellemeler yalnızca etkilenen öğeleri değiştirir, kaydırma konumunu ve seçimi korur;

### Sürükle ve Bırak

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/beta-1/drag-and-drop.mp4"></video>

Artık dosya ve klasörleri kolayca kopyalamak/taşımak için sürükleyebilirsiniz. Paneller arasında, arama sonuçları listelerinden veya listelerine, harici uygulamalardan veya uygulamalara sürükleyin.

### Kopyalama Çakışmaları

Kolay kopyalama/taşıma çakışma çözümü için modal pencere eklendi.

### Otomatik Güncelleme

Otomatik güncelleme kontrolü eklendi (ayarlardan kontrol edilebilir).

### Ana Sayfa Afişi Medya Düzenleyici

Ana sayfa afişi özelleştirmesi için düzenleyici eklendi. Artık özel resim ve videolar yükleyebilirsiniz (hem yerel hem de uzak URL dosyaları desteklenir).

### Liste Görünümü İyileştirmeleri

- Geliştirilmiş tasarım ve küçük rahatsızlıklar düzeltildi;
- Sütun görünürlüğü özelleştirmesi eklendi: hangi sütunların görüntüleneceğini seçin;
- Sütun sıralaması eklendi: girdileri sıralamak için sütun başlıklarına tıklayın;
- Varsayılan gezgin düzeni liste görünümüne değiştirildi;

### Genel Arama İyileştirmeleri

- Sürükle-bırak desteğiyle güncellenmiş düzen ve tasarım;
- Sürücüler hâlâ indekslenirken arama artık kullanılabilir;

### Terminalde Aç

Dizinleri doğrudan bağlam menüsünden tercih ettiğiniz terminalde açın.

- Windows, macOS ve Linux'ta yüklü terminallerin otomatik algılanması;
- Windows Terminal, yürütülebilir simgeleriyle tüm yapılandırılmış kabuk profillerini gösterir;
- Linux varsayılan terminali otomatik algılanır ve ilk sırada gösterilir;
- Normal ve yönetici/yükseltilmiş modları içerir;
- Varsayılan kısayol: Alt+T;

### Yerelleştirme

- Slovence dili eklendi (teşekkürler: @anderlli0053);

### Arayüz / Kullanıcı Deneyimi İyileştirmeleri

- Yazı tipi seçici eklendi: yüklü sistem yazı tiplerinden arayüz yazı tipini seçin;
- Hızlı dosya veya dizin oluşturmak için "Yeni oluştur" menüsü eklendi;
- Boş dizinlere gidildiğinde boş durum görünümü gösteriliyor;
- Durum çubuğu, liste filtrelendiğinde gizli sayısıyla birlikte toplam öğeleri gösterir;
- Yeni oluşturulan, kopyalanan ve taşınan öğeler otomatik olarak görünüme kaydırılır;
- Pano araç çubuğu her panelde yerine panellerin altında bir kez gösterilir;
- Basitleştirilmiş yeniden adlandırma modal tasarımı;
- Küçük pencere boyutlarında açılır menüye daralan duyarlı araç çubuğu simgeleri;
- Ayarlardan boş "Gezinti" sekmesi kaldırıldı;
- Bir dizini yeniden adlandırmak artık yolunu tüm sekmeler, çalışma alanları, sık kullanılanlar, etiketler, geçmiş ve sık kullanılan öğeler genelinde günceller;
- Bir dosya veya dizini silmek artık onu tüm depolanan listelerden kaldırır ve etkilenen sekmeleri ana sayfaya yönlendirir;
- Sık kullanılanlar, etiketler, geçmiş ve sık kullanılan öğelerdeki mevcut olmayan yollar artık başlangıçta otomatik temizlenir;

### Hata Düzeltmeleri

- Genel arama indeksleme durumunun gerçek zamanlı güncellenmemesi düzeltildi;
- Bölünmüş görünüm panelinin dizini diğer panelden silindiğinde veya yeniden adlandırıldığında güncellenmemesi düzeltildi;
- Depolanan yolları artık mevcut olmayan sekmelerinin hatayla yüklenmesi düzeltildi;
- Sistem simgelerinin dosya başına benzersiz simgeler yerine aynı türdeki tüm dosyalar için aynı simgeyi göstermesi düzeltildi;
- Bölünmüş görünümün ikinci panelinde klavye kısayollarının çalışmaması düzeltildi;
- Sayfa gezintisinden sonra klavye kısayollarının çalışmayı durdurması düzeltildi;
- Kaldırma sırasında temizlenmeyen filtre tuş dinleyicileriyle bellek sızıntısı düzeltildi;
- Linux: "birlikte aç" menüsünde varsayılan uygulama alma desteği eklendi;

---

## [2.0.0-alpha.6] - January 2026

**Özet:** Yenilikler penceresi, Hızlı Önizleme, bağlam menüsü geliştirmeleri ve yeni ayarlar.

### Yenilikler Penceresi

Her sürüm için yeni özellikleri ve iyileştirmeleri gösteren bir değişiklik günlüğü penceresi.

- Güncellemelerden sonra otomatik olarak görünür (devre dışı bırakılabilir);
- Tüm sürümler arasında gezinin;
- Her özellik için ayrıntılı açıklamaları ve ekran görüntülerini görün;

### Hızlı Önizleme

Hafif bir önizleme penceresi kullanarak dosyaları tamamen açmadan önizleyin.

- Dosyaları hızlıca görüntülemek için `Space` tuşuna veya bağlam menüsündeki "Hızlı önizleme" seçeneğine basın;
- `Space` veya `Escape` ile anında kapatın.
- Resimleri, videoları, sesleri, metin dosyalarını, PDF'leri ve daha fazlasını destekler;

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/alpha-6/quick-view.mp4"></video>

### Dizin Boyutu Hesaplama

- Dizinlerin boyutu artık otomatik olarak hesaplanır;
- Herhangi bir dizini açar açmaz tüm alt dizinler ve dosyalar dahil tüm dizinlerin toplam boyutunu görebilirsiniz;

![Birlikte Aç](./public/changelog/assets/alpha-6/size.png)

### Yeni Bağlam Menüsü Seçenekleri

#### Birlikte Aç

- Bir dosyayı hangi uygulamayla açacağınızı seçin;
- Dosyaları bayraklarla uygulamalarda açmak için özel ön ayarlar yapın;
- Herhangi bir dosya türü için tüm uyumlu uygulamaları görüntüleyin;
- Belirli dosya türleri için varsayılan uygulamaları ayarlayın;

![Birlikte Aç](./public/changelog/assets/alpha-6/open-with.png)

#### Kabuk Eklentileri

- Windows kabuk bağlam menüsü öğelerine erişin;
- Üçüncü taraf kabuk eklentilerine erişin (7-Zip, Git vb.);

![Kabuk Eklentileri](./public/changelog/assets/alpha-6/shell-extensions.png)

### Yeni Ayarlar

#### Sürücü Algılama

- Çıkarılabilir sürücüler bağlandığında uygulamayı odaklar (devre dışı bırakılabilir);
- Çıkarılabilir sürücüler için Windows Gezgini otomatik açma davranışını kontrol edin;

#### Yazarken Filtrele

Geçerli dizindeki öğeleri anında filtrelemek için gezginde herhangi bir yerde yazmaya başlayın;

#### Ayar Arama Kısayolu

Ayar aramasına hızlı erişim için yeni klavye kısayolu;

#### Kullanıcı İstatistik Verileri

- İstatistik ayarları bölümü eklendi;
- Gösterge paneli sayfasında geçmişi, sık kullanılanları ve sık kullanılan öğeleri görüntüleyebilir, gezinebilir ve temizleyebilirsiniz;

### Arama İyileştirmeleri

Daha güvenilir ve güncel sonuçlar için hibrit indeksli + doğrudan arama sistemiyle geliştirilmiş genel arama.

- Aramalar artık dosyaların sürücülerinizde nerede olduğuna bakılmaksızın tutarlı olarak 1 saniyeden az sürer (~1 TB tamamen dolu sürücü);
- "Öncelikli yollarınızda" (sık açtığınız yollar) arama yaptığınızda, sonuçları anında alırsınız ve henüz oluşturulmuş ve indekslenmemiş dosyaları bile bulur.

#### Öncelikli yollar şunları içerir:
- Kullanıcı dizinleri: İndirilenler, Belgeler, Masaüstü, Resimler, Videolar, Müzik;
- Sık kullanılanlar;
- Son açılanlar;
- Sık kullanılanlar;
- Etiketliler;

---

## [2.0.0-alpha.5] - January 2026

**Özet:** Dosya işlemleri, genel arama ve kısayol özelleştirmesi.

### Genel Arama

Tüm sürücülerinizde dosyaları indeksleyen ve arayan güçlü tam disk araması. Yazım hatalarıyla bile dosyaları bulmak için bulanık eşleştirme, otomatik periyodik yeniden indeksleme, sık kullanılan dizinler için öncelikli indeksleme ve daha hızlı indeksleme için isteğe bağlı paralel tarama özellikleri sunar.

![Genel Arama](./public/changelog/assets/alpha-5/search.png)

### Dosya İşlemleri

İlerleme takibi dahil kopyalama, taşıma ve silme işlevselliğiyle tam dosya işlemi desteği. Ayrıca yerinde dosya ve klasör yeniden adlandırma içerir.

### Kısayol Düzenleyici

Uygulamadaki tüm klavye kısayollarını özelleştirin. Mevcut atamaları görüntüleyin, çakışmaları algılayın ve varsayılanlara sıfırlayın.

### Gezgin İyileştirmeleri

Dosya ve dizinler için minimalist glifler yerine yerel sistem simgelerini görüntüleme seçeneği eklendi. Ayarlar gezinti sekmeleri artık kaydırma sırasında sayfaya yapışır.

---

## [2.0.0-alpha.4] - January 2026

**Özet:** Ana sayfa, görsel efektler ve kullanıcı özelleştirme seçenekleri.

### Ana Sayfa

Animasyonlu medya afişi, sürücü listesi ve Belgeler, İndirilenler, Resimler ve daha fazlası gibi yaygın kullanıcı dizinlerine hızlı erişim içeren güzel bir ana sayfa.

### Görsel Efektler

Uygulama arka planına bulanıklık, opaklık ve gürültü efektleri ekleyen ayarlardaki özelleştirilebilir görsel efektler bölümü. Her sayfa için farklı ayarları destekler.

### Kullanıcı Dizinleri Düzenleyici

Kullanıcı dizin kartlarınızı özel başlıklar, simgeler ve yollarla özelleştirin. Hızlı erişim dizinlerinizin ana sayfada nasıl göründüğünü kişiselleştirin.

### Afiş Konumu Düzenleyici

Ana sayfa afişi arka planlarınızın konumunu ince ayarlayın. Mükemmel görünüm için yakınlaştırma, yatay ve dikey konumlandırmayı ayarlayın.

### Ayar İyileştirmeleri

- Ayar araması artık yalnızca mevcut dilde değil, herhangi bir dilde çalışır;
- Uygulama yeniden yüklemede her seferinde ilkini açmak yerine son ziyaret edilen ayarlar sekmesini geri yükler;

---

## [2.0.0-alpha.3] - December 2025

**Özet:** Sekmeler, çalışma alanları ve yeni bir tasarım sistemi ile gezgin görünümü.

### Gezgin Görünümü

Çalışma alanlarını destekleyen modern sekme sistemi, entegre kontrollerle yeni pencere araç çubuğu tasarımı ve verimli dosya yönetimi için çift panelli gezinti ile temel dosya tarama deneyimi.

### Video Küçük Resimleri

Gezginde video dosyaları için önizleme küçük resimleri eklendi.

### Tasarım Sistemi Geçişi

Daha ferah, modern bir tasarım ve geliştirilmiş kod kalitesi için uygulama Vuetify'dan Sigma-UI'ye taşındı.

---

## [2.0.0-alpha.1] - January 2024

**Özet:** Modern teknolojiler kullanılarak tamamen yeniden yazım.

### Tauri Geçişi

Sigma File Manager v2, Vue 3 Composition API, TypeScript ve Tauri v2 kullanılarak sıfırdan yeniden inşa edildi. Uygulama kurulum boyutu Windows'ta 153 MB'den yalnızca 4 MB'ye düşürüldü. Yüklü uygulama boyutu 419 MB'den 12 MB'ye düşürüldü.

### Yeniden Boyutlandırılabilir Paneller

Gezgin görünümünü ikiye bölmenize ve 2 dizinle yan yana çalışmanıza olanak tanıyan yeniden boyutlandırılabilir paneller özelliği eklendi.

### İlk Özellikler

Dizin listeleme ile temel dosya gezintisi, küçültme, büyütme ve kapatma kontrolleriyle pencere yönetimi ve ilk ayarlar sayfası yapısı.
