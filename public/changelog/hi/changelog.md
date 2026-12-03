# परिवर्तन लॉग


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

**सारांश:** वैश्विक खोज अब ठीक उन्हीं क्लाउड डिस्क को करती है जिन्हें आपने चुना है। क्लाउड इंडेक्स की हर प्रविष्टि में अब यह भी दर्ज होता है कि वह किस डिस्क से आई है, और परिणाम आपके उस समय के चुने हुए डिस्क के अनुसार छाने जाते हैं - इसलिए किसी डिस्क का चुनाव हटाते ही वह तुरंत खोज परिणामों से गायब हो जाता है, भले ही पुनर्निर्माण बीच में ही विफल हो गया हो। इस अद्यतन के बाद क्लाउड इंडेक्स एक बार पुनः बनाया जाता है, क्योंकि सहेजे गए प्रारूप में अब यह भी शामिल है कि प्रविष्टि किस डिस्क की है।

### What changed

**ठीक किया गया** **खोज केवल उन्हीं डिस्क में होती है जिन्हें आपने चुना है** - क्लाउड खोज इंडेक्स में यह दर्ज नहीं था कि प्रविष्टि किस डिस्क से आई है, इसलिए खोज का उत्तर देते समय ऐप यह नहीं जान पाता था कि वह डिस्क अब भी चुना हुआ है या नहीं। यदि पुनर्निर्माण बीच में ही विफल हो जाता था, तो उस डिस्क की प्रविष्टियाँ जिसका चुनाव आपने हटा दिया था, फिर भी परिणामों में दिख सकती थीं। अब हर प्रविष्टि अपना डिस्क साथ लिए है, और खोज चलने के दौरान ही परिणाम आपकी मौजूदा सूची के अनुसार छाने जाते हैं - चुनाव हटाते ही डिस्क तुरंत खोज से गायब हो जाता है, अगले पुनर्निर्माण की प्रतीक्षा किए बिना। आपके अपने डिस्क का इंडेक्स नहीं बदला गया है, इसलिए आपके डिस्क दोबारा स्कैन नहीं करने पड़ेंगे।

**ठीक किया गया** **विफल क्लाउड पुनर्निर्माण हर पेज बदलने पर नहीं, केवल एक बार दोहराया जाता है** - पुनर्निर्माण विफल होने पर *सेटिंग्स* -> *खोज* में अगली बार जाने पर वह पहले से दोबारा चल जाता था। चूँकि *खोज* और *रिमोट* यही क्रम साझा करते हैं, एक विफलता उसे दो बार चला सकती थी। अब यह केवल एक बार चलता है; यदि वह पुनः प्रयास भी विफल हो, तो *सेटिंग्स* -> *खोज* में पुनर्निर्माण बटन मौजूद है।

**बदला गया** **इस अद्यतन के बाद क्लाउड इंडेक्स एक बार पुनः बनाया जाता है** - क्लाउड खोज इंडेक्स के सहेजे गए प्रारूप में अब यह भी शामिल है कि प्रविष्टि किस डिस्क की है, इसलिए पुराना इंडेक्स नया संस्करण पढ़ नहीं सकता। ऐप पहली बार खोज या रिमोट सेटिंग्स खोलने पर उसे आपके लिए दोबारा बना देता है। इसमें आपके चुने हुए डिस्क एक बार देखे जाते हैं और क्लाउड डिस्क API कॉल लगती हैं; जिन डिस्क को आपने नहीं चुया है उन्हें नहीं देखा जाता, और आपके अपने डिस्क का इंडेक्स वैसा ही रहता है।

## [3.21.1] - November 2026

**सारांश:** नेटडिस्क वाले दौर की आगे की सफ़ाई। *सेटिंग्स* -> *खोज* में इंडेक्सिंग का संकेत अब उसी डिस्क से जुड़ा है जिसका बटन आपने सच में दबाया, और एक साथ सब डिस्क पर नहीं जलता; जब वही पुनर्निर्माण खत्म होता है तो तुरंत हट जाता है। अगर कोई पुनर्निर्माण पेज बंद रहते हुए विफल हो गया था, तो अगली बार पेज खोलने पर वह अपने आप दोबारा चलाया जाता है।

### What changed

**ठीक किया गया** **इंडेक्सिंग की स्थिति अब दूसरी डिस्क पर नहीं फैलती** - जब आप एक नेटडिस्क के लिए क्लाउड इंडेक्स दोबारा बनाते थे, तो सूची की हर डिस्क पर *क्लाउड डिस्क इंडेक्स किए जा रहे हैं* दिखता था, और किसी डिस्क का टिक हटाने के बाद भी वह लिखा अटका रहता था। अब हर पंक्ति केवल इतना बताती है कि चल रहे पुनर्निर्माण में *उस* डिस्क का हिस्सा है या नहीं; बाकी पंक्तियाँ अपना सामान्य बटन ही दिखाती हैं। जिन डिस्क को आपने ग्लोबल सर्च से बाहर रखा है, वे पुनर्निर्माण का बटन बिलकुल नहीं दिखातीं, इसलिए ग़लत समझने का कोई मौका नहीं रहता। पुनर्निर्माण पहले की तरह एक-एक करके चलते हैं।

**ठीक किया गया** **विफल क्लाउड पुनर्निर्माण आपके लौटने पर दोबारा चलता है** - क्लाउड इंडेक्स एक साथ पूरे सेट के लिए बनता है, इसलिए बीच में विफल हो जाने पर इंडेक्स आपके टिक से बेमेल रह सकता था। जब ऐसा होता है तो *सेटिंग्स* -> *खोज* में अगली बार जाने पर पुनर्निर्माण अपने आप दोबारा चला दिया जाता है, जिससे जिन डिस्क का टिक हटा दिया गया है वे आपके कुछ दबाए बिना ही खोज के नतीजों से ग़ायब हो जाती हैं।

## [3.21.0] - November 2026

**सारांश:** नेटडिस्क का यह दौर अब साफ़ हो गया है। *क्लाउड स्टोरेज जोड़ें* के बटन अब दिखाते हैं कि आपने कौन-सा प्रदाता चुना है, *सेटिंग्स* -> *खोज* आपके नेटडिस्क को प्रदाता के अनुसार समूह में दिखाती है ताकि आप तय कर सकें कि ग्लोबल सर्च में क्या शामिल हो, और नेटडिस्क हटाते समय अब कोई काला कंसोल विंडो नहीं चमकती। OneDrive फ़िलहाल रोक दिया गया है - वह अभी इंटरफ़ेस से बाहर है, और बाद में बिना दोबारा बनाए उसे वापस चालू किया जा सकता है।

### What changed

**जोड़ा गया** **क्लाउड स्टोरेज जोड़ें के बटन अब दिखाते हैं कि आपने कौन-सा चुना** - *Baidu Netdisk*, *Quark Netdisk* या *Aliyun Drive* चुनने पर वही बटन निशानित हो जाता है, इसलिए आपको एक झलक में दिख जाता है कि आप कौन-सा प्रदाता जोड़ने वाले हैं। आपने जो बटन चुना है वह तब तक निशानित रहता है जब तक आप कोई दूसरा न चुन लें या पैनल बंद न कर दें।

**जोड़ा गया** **नेटडिस्क अब *सेटिंग्स* -> *खोज* में प्रदाता के अनुसार दिखाई देते हैं** - *खोज* की सेटिंग्स में *क्लाउड खोज* वाला हिस्सा अब आपके नेटडिस्क को प्रदाता के अनुसार समूह में दिखाता है - *Baidu Netdisk*, *Aliyun Drive*, *Quark Netdisk* और बाद में जोड़ा जाने वाला कोई भी नेटडिस्क प्रकार। हर प्रदाता के नीचे आप वे कनेक्शन चुनते हैं जिन्हें ग्लोबल सर्च में शामिल होना है, और सर्च इंडेक्स आपके लिए दोबारा बन जाता है। जिस प्रदाता से आप अभी तक जुड़े नहीं हैं, वह भी सूची में दिखता रहता है, ताकि आपको पता चले कि ऐप किन-किन तरह के नेटडिस्क को जानता है।

**ठीक किया गया** **नेटडिस्क हटाने पर अब काला कंसोल विंडो नहीं चमकती** - नेटडिस्क हटाते समय आपके डेस्कटॉप पर थोड़ी देर के लिए एक काली कंसोल विंडो खुल जाती थी। वह उपकरण जो सहेजे गए प्रमाण-पत्रों को आपके ही Windows खाते तक सीमित रखता है, अब बिना कोई विंडो खोले चलता है, इसलिए नेटडिस्क हटाना फिर से शांत हो गया।

**बदला गया** **OneDrive फ़िलहाल रोक दिया गया है** - OneDrive का विकल्प अभी *क्लाउड स्टोरेज जोड़ें* की सूची से बाहर है। OneDrive को जिस काम की ज़रूरत है वह सब अब भी एक ही स्विच के पीछे मौजूद है, इसलिए वह बाद में बिना दोबारा बनाए वापस आ सकता है, और आपके पहले से मौजूद कनेक्शन को कोई छेड़ा नहीं जाता।

## [3.20.1] - November 2026

**सारांश:** OneDrive में फ़ोल्डर अब सच में बनने लगे हैं। ऐप ने अनुरोध उस रूप में भेजा था जिसे ड्राइव स्वीकार नहीं करती थी, इसलिए हर प्रयास HTTP 400 पर अस्वीकार हो जाता था और कुछ भी नहीं बनता था। अब अनुरोध उसी तरह भेजा जाता है जिसकी ड्राइव अपेक्षा करती है।

### What changed

**ठीक किया गया** **OneDrive में फ़ोल्डर बनाना HTTP 400 से असफल होता था** - ऐप नए फ़ोल्डर पर वह प्रकार लगाता था जिसे Microsoft इस अनुरोध में स्वीकार नहीं करता; ड्राइव हर प्रयास अस्वीकार कर देती थी और फ़ोल्डर कभी नहीं बनता था। अब फ़ोल्डर बन जाता है, और कुछ और गड़बड़ हो तो ऐप ड्राइव की अपनी बताई गई त्रुटि दिखाता है।

## [3.20.0] - November 2026

**सारांश:** OneDrive अब केवल पढ़ने के लिए नहीं है। 3.18.0 में जोड़ा गया कनेक्शन अब ड्राइव पर लिख भी सकता है: फ़ाइल अपलोड करना, फ़ोल्डर बनाना, नाम बदलना और हटाना - बिल्कुल अन्य नेटडिस्क की तरह। साइन-इन अब पढ़ने और लिखने दोनों की अनुमति माँगता है, और *कनेक्शन जाँचें* पहले से मौजूद सत्र को पहचान लेता है।

### What changed

**जोड़ा गया: OneDrive अब ड्राइव पर लिख सकता है** फ़ाइल अपलोड करना, फ़ोल्डर बनाना, नाम बदलना और हटाना असल में ड्राइव पर लागू होते हैं; हटाया गया आइटम रीसायकिल बिन में जाता है, स्थायी रूप से नहीं मिटता। नया फ़ोल्डर कभी एक ही नाम वाले फ़ोल्डर को नहीं बदलता - नाम मेल खाने पर ऐप नाम अस्वीकार कर देता है।
**जोड़ा गया: बड़ी फ़ाइलें भी अपलोड की जा सकती हैं** 250 MB तक एक ही अनुरोध में; उससे बड़ी फ़ाइलें 5 MB के टुकड़ों में, और कितना अपलोड हुआ यह भी दिखता है।
**जोड़ा गया: *कनेक्शन जाँचें* अब पहले से मौजूद सत्र का उपयोग करता है** पहले फ़ॉर्म पर *प्राधिकृत* दिखने के बावजूद यह कहता था कि कोई प्रमाण-पत्र नहीं है। अब सहेजा गया सत्र उपयोग होता है, समाप्त टोकन स्वयं नवीन हो जाता है, और प्रमाण-पत्र न होने की बात तभी कही जाती है जब सत्र सचमुच न हो।
**जोड़ा गया: पुराने सत्र भी काम करते रहते हैं** इससे पहले बने सत्र ताज़ा होते रहते हैं और पढ़ते, डाउनलोड करते व इंडेक्स होते रहते हैं। लिखने के लिए एक बार दोबारा साइन-इन करना होगा, क्योंकि व्यापक अनुमति Microsoft द्वारा प्राधिकरण के समय ही दी जाती है।
**ठीक किया गया: *स्थानों* की सूची में *उपलब्ध स्थान* कॉलम अब दूसरे कॉलमों से मेल खाता है।** पहले इस कॉलम का टेक्स्ट अपने सेल के ऊपर चिपका रहता था, जबकि बाकी कॉलम उसे बीच में दिखाते थे, इसलिए पंक्तियाँ बेढंगी लगती थीं। अब यह कॉलम भी बाकी कॉलमों की तरह अपना टेक्स्ट लंबवाई के रूप से बीच में रखता है।

## [3.18.0] - November 2026

**सारांश:** OneDrive अब चौथा नेटडिस्क प्रदाता बन गया है: *सेटिंग्स* में *क्लाउड स्टोरेज जोड़ें* के नीचे यह *Baidu Drive*, *Quark Drive* और *Aliyun Drive* के साथ खड़ा है। लॉगिन आपके सिस्टम ब्राउज़र में ही Microsoft खाते से होता है, कोई टोकन हाथ से कॉपी नहीं करना पड़ता, और सत्र ऐप के अपने एन्क्रिप्टेड क्रेडेंशियल स्टोर में रहता है। यह संस्करण सिर्फ़ पढ़ने का है: फ़ोल्डर देखे जा सकते हैं, फ़ाइलें पढ़ी और डाउनलोड की जा सकती हैं, और कनेक्शन को वैश्विक खोज में भी शामिल किया जा सकता है - अभी अपलोड, नया फ़ोल्डर बनाना, नाम बदलना या हटाना नहीं है।

### What changed

**जोड़ा गया: OneDrive अब चौथा नेटडिस्क है** *सेटिंग्स* में *क्लाउड स्टोरेज जोड़ें* के नीचे अब चार बटन हैं: *Baidu Drive*, *Quark Drive*, *Aliyun Drive* और *OneDrive*। *OneDrive* चुनने पर कनेक्शन फ़ॉर्म खुलता है, और वहाँ आपको अपने Azure एप्लिकेशन का client id चाहिए - वही जो आपने OneDrive के लिए Microsoft Entra में रजिस्टर किया था। ऐप में कोई default client_id नहीं है, यह आपको खुद भरना पड़ता है।
**जोड़ा गया: OneDrive में लॉगिन आपके अपने ब्राउज़र में होता है** साइन-इन शुरू करने पर Microsoft का साइन-इन पेज सिस्टम के डिफ़ॉल्ट ब्राउज़र में खुलता है, और वहाँ आप अपने Microsoft खाते से साइन इन करते हैं। नतीजा ऐप इसी मशीन के लोकल लूपबैक पते पर पकड़ता है - *http://localhost* के साथ एक रैंडम पोर्ट - इसलिए न कोई टोकन कॉपी करना है, न कोई कोड, और न फ़ॉर्म में कुछ चिपकाना है। साइन-इन PKCE से होता है, Microsoft से सिर्फ़ फ़ाइलों के पढ़ने का अधिकार और ऑफ़लाइन लॉगिन माँगा जाता है (*Files.Read* और *offline_access*), और कहीं भी client secret का इस्तेमाल नहीं होता।
**जोड़ा गया: OneDrive का सत्र ऐप के अपने एन्क्रिप्टेड क्रेडेंशियल स्टोर में रहता है** अधिकृत मिलने के बाद सत्र ऐप के क्रेडेंशियल स्टोर में लिखा जाता है और Windows DPAPI से एन्क्रिप्ट होता है, ताकि वह इसी मशीन पर रहे। टोकन खुद इंटरफ़ेस को वापस नहीं दिया जाता: फ़ॉर्म सिर्फ़ यह बताता है कि अधिकृत है या नहीं और सत्र कब ख़त्म होगा।
**जोड़ा गया: OneDrive कनेक्शन को पहले जाँचा जा सकता है** कनेक्शन फ़ॉर्म में मौजूद टेस्ट कनेक्शन बटन OneDrive से खुद पूछ लेता है कि यह खाता जुड़ पाता है या नहीं। अगर नहीं जुड़ता, तो यह यहीं पता चल जाता है, इसके बजाय किसी फ़ोल्डर को खोलते समय।
**जोड़ा गया: OneDrive की फ़ाइलें भी वैश्विक खोज से मिल जाती हैं** बाकी नेटडिस्क की तरह आप OneDrive कनेक्शन को *वैश्विक खोज में शामिल करें* के साथ वैश्विक खोज में डाल सकते हैं; उस ड्राइव की फ़ाइलें इंडेक्स होकर आपकी स्थानीय फ़ाइलों के साथ सर्च नतीजों में दिखती हैं। इंडेक्स तब ही दोबारा बनता है जब आप आदेश दें - *सेटिंग्स* -> *वैश्विक खोज* -> *क्लाउड सूचकांश पुनर्निर्मित करें* -।
**जोड़ा गया: इस संस्करण में OneDrive क्या कर सकता है और क्या नहीं** फ़ोल्डर की सूची बनाना, फ़ाइल पढ़ना और उसे स्थानीय फ़ोल्डर में डाउनलोड करना - यह सब है। फ़ाइल अपलोड करना, नया फ़ोल्डर बनाना, नाम बदलना और हटाना इस संस्करण में नहीं है; और OneDrive की तस्वीरों की अभी थंबनेल नहीं है, वे अब भी साधारण फ़ाइल आइकन दिखाती हैं।

## [3.17.0] - November 2026

**सारांश:** अब आपके नेटडिस्क की फाइलें ऐप की ग्लोबल सर्च से मिल जाती हैं - हर कनेक्शन के लिए आप तय करते हैं कि वह इसमें शामिल हो या नहीं, इसलिए कुछ भी आपकी जानकारी के बिना नेटवर्क पर नहीं जाता। नया जोड़ा गया नेटडिस्क अब अपना नाम पहले से भरे हुए आता है, और पसंदीदा को मेन्यू में अपना अलग नाम दिया जा सकता है, बिना उसके पीछे की असली फाइल या फ़ोल्डर को छेड़े।

### What changed

**जोड़ा गया: नेटडिस्क की फाइलें अब ग्लोबल सर्च से मिल जाती हैं** ग्लोबल सर्च पहले केवल आपके स्थानीय ड्राइव देखती थी, इसलिए Baidu Netdisk, Quark Netdisk या Aliyun Drive पर रखी कोई फाइल कभी उम्मीदवार नहीं बनती थी। अब नेटडिस्क जोड़ते समय आप *ग्लोबल सर्च में शामिल करें* चुन सकते हैं; उस ड्राइव की फाइलें इंडेक्स होकर आपकी स्थानीय फाइलों के साथ सर्च नतीजों में दिखती हैं। यह फैसला हर कनेक्शन के लिए अलग होता है और घराना शुरू में खाली रहता है: किसी ड्राइव को इंडेक्स में डालना यानी नेटवर्क पर जाना और उस ड्राइव की API कोटा खर्च करना, और यह फैसला ऐप को आपकी ओर से नहीं लेना चाहिए। इंडेक्स तब ही दोबारा बनता है जब आप आदेश दें - *सेटिंग्स* -> *ग्लोबल सर्च* -> *क्लाउड इंडेक्स दोबारा बनाएँ* -, इसलिए ऐप कभी अपनी मर्ज़ी से नेटडिस्क में नहीं घूमता। अगर उस समय कोई ड्राइव पढ़ी नहीं जा सके, उसकी सूचना दी जाती है और बाकी कनेक्शन सामान्य रूप से इंडेक्स हो जाते हैं।
**जोड़ा गया: नया जोड़ा गया नेटडिस्क अब अपने नाम के साथ आता है** नेटडिस्क जोड़ते समय नाम का खाना पहले खाली रहता था, इसलिए हर ड्राइव का नाम हाथ से भरना पड़ता था। अब प्रदाता का नाम आपके लिए भर दिया जाता है - *Baidu Netdisk*, *Quark Netdisk* या *Aliyun Drive* - और अगर आप ड्राइव को कोई और नाम देना चाहें तो बदल भी सकते हैं। पहले से मौजूद कनेक्शन का नाम बदलना वैसा ही रहता है: आपका दिया हुआ नाम बना रहता है।
**जोड़ा गया: पसंदीदा को अपना अलग नाम दिया जा सकता है** पसंदीदा चीज़ें पहले उनके पीछे मौजूद फाइल या फ़ोल्डर के नाम से दिखती थीं, और यह हमेशा वह नाम नहीं होता जो आप मेन्यू में देखना चाहते हैं। अब आप पसंदीदा को जोड़ते समय या बाद में कार्ड के मेन्यू से *प्रदर्शन नाम संपादित करें* के ज़रिए अपना प्रदर्शन नाम दे सकते हैं। सिर्फ मेन्यू वाला नाम बदलता है: पीछे की फाइल और फ़ोल्डर अपने असली नाम रखते हैं, और पसंदीदा वही जगह खोलता है।

## [3.16.1] - November 2026

**सारांश:** अब Aliyun Drive को ऐप के भीतर से जोड़ा जा सकता है: ऐप में ही एक साइन-इन विंडो खुलती है, आप फ़ोन से QR कोड स्कैन करते हैं, और ड्राइव ऐसा पैनल बन जाता है जिसे आप देख और पढ़ सकते हैं। अब यह केवल-पढ़ने वाला नहीं है: ड्राइव पर फ़ोल्डर बनाना, फ़ाइलें अपलोड करना, उन्हें हटाना और नाम बदलना सब होता है — ठीक आपके दूसरे नेटडिस्क की तरह। ड्राइव की तस्वीरें अब थंबनेल दिखाती हैं, थंबनेल दृश्य में भी और सूची दृश्य में भी, और किसी फ़ाइल पर क्लिक करने से सिर्फ़ वही एक फ़ाइल चुनी जाती है, भले ही फ़ोल्डर में एक ही नाम वाली कई फ़ाइलें हों, और जिस ड्राइव को पढ़ा नहीं जा सकता, अब वह यह बता देता है, बजाय इसके कि चुपचाप कुछ न हो।

### What changed

**जोड़ा गया: Aliyun Drive तीसरे नेटडिस्क प्रदाता के रूप में जोड़ा जा सकता है।** *Settings* में *Remote* के अंतर्गत *Netdisks* टैब में, *Add netdisk* अब *Baidu Netdisk* और *Quark Netdisk* के साथ *Aliyun Drive* भी देता है। ऐप में ही एक साइन-इन विंडो खुलती है, फ़ोन से QR कोड स्कैन करना ही काफ़ी है, और सत्र ऐप के अपने एन्क्रिप्टेड क्रेडेंशियल स्टोर में सहेजा जाता है — कोई टोकन हाथ से कॉपी नहीं करना पड़ता। सहेजने के बाद यह कनेक्शन किसी भी दूसरी रिमोट कनेक्शन की तरह चलता है: ड्राइव अपने असली फ़ाइल नामों के साथ सूचीबद्ध होती है, और एक फ़ाइल को स्थानीय फ़ोल्डर में पढ़ा जा सकता है।
**जोड़ा गया: Aliyun Drive अब आपकी ड्राइव में लिख भी सकता है।** फ़ोल्डर की सूची बनाने और एक फ़ाइल पढ़ने के अलावा प्रदाता अब फ़ोल्डर बनाता है, फ़ाइलें अपलोड करता है, उन्हें हटाता है और उनका नाम बदलता है। किसी दूसरे फ़ोल्डर में स्थानांतरण और साझा करना अब भी नहीं दिए जाते: ये दोनों किसी भी नेटडिस्क के लिए ऐप में नहीं हैं। वॉल्ट ड्राइव पहचानी जाती है, पर खोली नहीं जाती।
**ठीक किया गया: Aliyun Drive अब बीस सेकंड तक नहीं टिकती और फिर टूटी हुई कनेक्शन की ख़बर नहीं देती।** Aliyun Drive के आगे बैठा गेटवे तभी प्रतिक्रिया का निकाय भेजता है जब अनुरोध gzip-संपीड़ित सामग्री माँगता है। उस अनुरोध हेडर के बिना वह केवल हेडर भेजता था, निकाय को लगभग बीस सेकंड तक रोके रखता था और फिर कनेक्शन काट देता था, जो आपके पास *Aliyun Drive से जुड़ा कनेक्शन टूट गया* बनकर आता था। HTTP क्लाइंट अब gzip की सही बातचीत करता है, इसलिए फ़ोल्डर सूचीबद्ध करने में मिलीसेकंड लगते हैं, टाइम-आउट नहीं।
**ठीक किया गया: रिमोट विफलता की सूचना अब उसी ड्राइव के हिसाब के शब्दों में दी जाती है।** जब कोई नेटडिस्क नहीं पहुँचता, तो दिखाया जाने वाला बदली हुआ संदेश एक तय प्रदाता का नाम लेता था। अब वह उसी प्रदाता का नाम लेता है जो सच में असफल हुआ, इसलिए Aliyun Drive की समस्या किसी दूसरी ड्राइव के बारे में नहीं बताती।
**ठीक किया गया: जुड़ा हुआ फ़ोन फ़ोल्डर ट्री में दिखता है, और उसकी ब्रेडक्रम्ब आपको अंदर ले जाती है।** Windows शेल नेमस्पेस में फ़ोन का पथ फ्रंट-एंड में विभाजित नहीं किया जा सकता — उसमें ऐसे विभाजक हैं जो निर्देशिका विभाजक नहीं हैं — इसलिए फ़ोन के भीतर के स्तर एक अस्पष्ट *डिवाइस* प्रविष्टि में दबा दिए जाते थे। अब पदानुक्रम ख़ुद शेल से एक-एक स्तर लिया जाता है: ट्री उन डिवाइस जड़ों को भी दिखाती है जिनका कोई ड्राइव अक्षर नहीं होता, और पता पट्टी हर स्तर के असली नाम से होकर नीचे उतरती है।
**ठीक किया गया: अब साइन-इन QR कोड को स्क्रीन रीडर पढ़ते हैं।** यह तस्वीर पहले कोई विवरण नहीं रखती थी, इसलिए स्क्रीन रीडर उसे सजावट समझकर चुपचाप छोड़ देते थे। अब इसमें विवरण है, और यह किसी भी नाम वाले तत्व की तरह पढ़ा जाता है।
**जोड़ा गया: Aliyun Drive नेटडिस्क की तस्वीरें अब थंबनेल दिखाती हैं।** थंबनेल पहले तस्वीर को डिस्क से पढ़कर बनाए जाते थे, और नेटडिस्क पर रखी फ़ाइल का कोई डिस्क पथ नहीं होता, इसलिए नेटडिस्क की एक भी तस्वीर कभी प्रीव्यू नहीं हो सकी। अब ऐप ख़ुद नेटडिस्क से तस्वीर माँगता है, उसे ख़ुद ही डाउनलोड करता है, और जो बाइट मिलते हैं उन्हीं से थंबनेल बनाता है — ठीक वैसे ही जैसे स्थानीय तस्वीर के साथ होता है — इसलिए अब कोई ऐसा लिंक जो समय परख्ता है या सीधे लोड होने से मना कर देता है, प्रीव्यू को नहीं टोट सकता। दूरस्थ थंबनेल अपने ही कैश फ़ोल्डर में रखे जाते हैं, इसलिए वे कभी स्थानीय थंबनेल से उलझते नहीं। आज यह तरीका सिर्फ़ Aliyun Drive को दिया है; Baidu Netdisk और Quark Netdisk अब भी अपना साधारण फ़ाइल आइकन रखते हैं।
**ठीक किया गया: दूरस्थ तस्वीरें अब थंबनेल (ग्रिड) दृश्य में भी थंबनेल दिखाती हैं।** पहले केवल सूची दृश्य दूरस्थ तस्वीरें दिखाता था; ग्रिड दृश्य खाली रहता था, भले ही ऐप ने तस्वीर पहले ही ले ली थी। ग्रिड जो आकार माँगता था वह कुछ करीब-करीब अलग-अलग मानों के बीच डोलता रहता था, और हर डोल को एक दूसरी तस्वीर गिना जाता था, इसलिए उनमें से कोई भी कभी दोबारा उपयोग नहीं हुई; अब आकार को तय सीढ़ियों पर गोल किया जाता है। एक बार फ़ेल हुआ प्रीव्यू भी आख़िरी जवाब मान लिया जाता था और दोबारा कोशिश नहीं होती थी, और बीच में रुकी हुई एक चक्र अपने "जारी है" निशान छोड़ देती थी, इसलिए अगला चक्र शुरू ही नहीं होता था। तीनों ठीक कर दिए गए हैं: ग्रिड दृश्य अब दूरस्थ तस्वीरें दिखाता है, फ़ेल हुआ प्रीव्यू कुछ बार दोबारा कोशिश करता है, और फ़ोल्डर बदलना अब अगले चक्र को रोकता नहीं।
**ठीक किया गया: जो नेटडिस्क पढ़ा नहीं जा सकता, अब वह यह बता देता है, बजाय इसके कि कुछ न हो।** जब ड्राइव पढ़ी नहीं जा सकती थी, तो ऐप बिना कुछ बताए चुपचाप डिफ़ॉल्ट फ़ोल्डर पर लौट आता था, इसलिए किसी रिमोट कनेक्शन पर क्लिक करने पर लगता था कि कुछ हुआ ही नहीं — न कोई सामग्री, न कोई संदेश। अब गड़बड़ी जहाँ हुई वहीं रहती है: पैनल कनेक्शन खुला रखता है और कारण बगल में दिखाता है।
**ठीक किया गया: नेटडिस्क में किसी एक फ़ाइल पर क्लिक करने से अब दो फ़ाइलें नहीं चुनी जातीं।** नेटडिस्क के फ़ोल्डर में एक ही नाम वाली कई फ़ाइलें हो सकती हैं, लेकिन सबको एक ही पथ दिया जाता था, क्योंकि पथ मूल फ़ोल्डर और फ़ाइल के नाम से बनता है। ऐप यह तय करते समय उस पथ की तुलना करता था, इसलिए एक पर क्लिक करने से दोनों चुनी हुई दिखती थीं। अब हर रिमोट प्रविष्टि की अपनी पहचान होती है, जो ड्राइव से आती है, और चयन इसी पहचान की तुलना करता है — यानी जिस फ़ाइल पर आपने क्लिक किया, चुनी हुई वही जाती है। नेटडिस्क के फ़ोल्डर की कई फ़ाइलों का एक साथ नाम बदलना, हटाना या कॉपी करना अब भी फ़ाइल के नाम पर ही चलता है, इसलिए एक ही नाम वाली दो फ़ाइलें इन कामों से अभी अलग नहीं पहचानी जातीं।
**बदला गया:** **रिमोट कनेक्शन के होवर पैनल में नेटडिस्क शीर्षक के आगे अब जोड़ने वाले बटनों की पंक्ति नहीं है।** साइडबार में *रिमोट* पर होवर करने पर नेटडिस्क शीर्षक के बगल में तीन बटन थे - *नेटडिस्क जोड़ें*, *Quark Netdisk* और *Aliyun Drive*। अब वे नहीं रहे: यह पैनल पहले से मौजूद कनेक्शन खोलने के लिए है, और नया कनेक्शन *सेटिंग्स* में *रिमोट* के अंतर्गत जोड़ा जाता है, जहाँ तीनों नेटडिस्क एक साथ हैं। *रिमोट कनेक्शन* वाला हिस्सा अपना जोड़ने वाला बटन बनाए रखता है।
## [3.15.0] - November 2026

**सारांश:** कंप्यूटर में जो फ़ोन या USB ड्राइव आप लगाते हैं, वह अब *स्थानों* में दिखाई देता है, और उसे Windows एक्सप्लोरर से खोलने पर आप सचमुच उसी डिवाइस में पहुँच जाते हैं, न कि किसी खाली पन्ने पर छूटे रहते हैं।

### What changed

**ठीक किया गया: जुड़ा हुआ फ़ोन या USB ड्राइव अब *स्थानों* में दिखाई देता है।** *स्थानों* में पहले सिर्फ़ वही ड्राइव आते थे जिन्हें Windows सामान्य डिस्क वॉल्यूम के रूप में बताता था। MTP से जुड़ा फ़ोन ऐसा कोई वॉल्यूम नहीं होता, इसलिए वह कभी दिखायी ही नहीं दिया, और USB ड्राइव भी तब तक गायब हो सकता था जब तक Windows ने उसका आकार नहीं बताया। अब डिवाइस की सूची Windows के शेल से ही ली जाती है, इसलिए जुड़ा हुआ फ़ोन अपने ही नाम के साथ दिखता है, और जिन ड्राइव का आकार नहीं बताया जाता उन्हें अब छँटा नहीं जाता। जुड़े हुए फ़ोन और USB ड्राइव अपने अलग *डिवाइस* हिस्से में दिखाए जाते हैं।

**ठीक किया गया: Windows एक्सप्लोरर से फ़ोन खोलने पर अब सचमुच फ़ोन ही खुलता है।** जब Alpha File Manager को डिफ़ॉल्ट फ़ाइल मैनेजर बनाया जाता है, तो Windows में फ़ोन पर डबल-क्लिक करने पर पथ Windows एक्सप्लोरर को सौंप दिया जाता था, और ऐप उस पथ को पहले ही फेंक चुका था, इसलिए आप *स्थानों* के पन्ने पर पहुँचते थे। अब पथ सँभाल कर रखा जाता है और ऐप के अंदर ही खोला जाता है, और फ़ोन के अंदर के फ़ोल्डर भी किसी भी दूसरे फ़ोल्डर की तरह घूमे जा सकते हैं।

**जोड़ा गया: किसी डिवाइस को Windows एक्सप्लोरर को वापस सौंपा जा सकता है।** अगर कोई डिवाइस ऐप के अंदर नहीं खुल पाता, तो अब उस संदेश में इसे बदलें Windows एक्सप्लोरर में खोलने का विकल्प दिया जाता है, इसलिए आप कभी अटके नहीं रहते।

**ठीक किया गया: जो डिवाइस पढ़ा नहीं जा सकता, वह अब पूरा *स्थानों* पन्ना खाली नहीं करता।** ड्राइव और जुड़े हुए डिवाइस अब साथ-साथ लिए जाते हैं, इसलिए कोई डिवाइस जो जवाब नहीं देता, वह अब ड्राइव को भी नज़र से ओझल नहीं करा देता।

## [3.14.1] - November 2026

**सारांश:** Focus Sync फिर से उस फ़ोल्डर को, जिसे आप देख रहे हैं, दूसरे कार्यक्रमों के «Open» और «Save as» संवादों में भेज सकता है, और इंस्टॉल करने वाली फ़ाइल में अब पुराने के बजाय इस रिलीज़ से जुड़ा सहायक आता है।

### What changed

**ठीक किया गया: Focus Sync फिर से दूसरे कार्यक्रमों के खोलने और सहेजने के संवाद भरता है।** यह जाँच जो तय करती थी कि कोई फ़ोल्डर दूसरे कार्यक्रम को सौंपा जा सकता है या नहीं, बहुत कड़ी हो गई थी, इसलिए हर कोशिश ठुकरा दी गई और आप जिस फ़ोल्डर को देख रहे थे वह कभी संवाद तक नहीं पहुँचा। डिस्क पर सचमुच मौजूद फ़ोल्डर फिर से गुज़र जाते हैं, और आप उसमें जाते ही वह सौंप दिया जाता है, इसलिए अगला खोलने या सहेजने वाला संवाद पहले से ही सही जगह से शुरू होता है।

**ठीक किया गया: Focus Sync अब बार-बार एक ही पंक्ति से लॉग नहीं भरता।** सहायक अपनी ही सेहत जाँच का जवाब देते हुए हर बार पूछे जाने पर लॉग में एक नई पंक्ति लिख देता था, जिससे लॉग अपने आप बढ़ता गया और ज़रूरी संदेश नज़र से ओझल हो जाते थे। अब सेहत जाँच चुप रहती है, और सिर्फ़ असली घटनाएँ दर्ज होती हैं।

**ठीक किया गया: इंस्टॉल करने वाली फ़ाइल में अब पुराने के बजाय मौजूदा सहायक आता है।** इंस्टॉलर अब भी किसी पुराने बिल्ड का सहायक भेज रहा था, इसलिए उसे इंस्टॉल करने पर मशीन पर पहले वाला व्यवहार लौट आ जाता था। अब इंस्टॉल करने वाली फ़ाइल में इस रिलीज़ से जुड़ा सहायक होता है, और इंस्टॉलर उससे आपके उपयोगकर्ता डेटा फ़ोल्डर में मौजूद प्रति को बदल देता है।

**ठीक किया गया: Focus Sync अपनी निदान सामग्री पढ़ने योग्य रखता है और अब उन फ़ोल्डरों को नहीं सौंपता जो डिस्क पर नहीं हैं।** सेहत जाँच हर पंद्रह सेकंड में चलती थी और लॉग को एक तरफ धकेल देती थी, इसलिए ज़रूरी प्रविष्टियाँ नज़र से बाहर चली जाती थीं। अब सेहत जाँच निदान में शामिल नहीं होती, और जो फ़ोल्डर केवल एक आभासी जगह पर मौजूद हों — जैसे नेटडिस्क कनेक्शन — उन्हें भी सामान्य फ़ोल्डर की तरह सहायक को नहीं सौंपा जाता।

**ठीक किया गया: एक ही फ़ोल्डर अब संवाद में दो बार नहीं डाला जाता।** सहायक संवाद का फ़ोल्डर दो बार सेट कर सकता था: एक बार जब ऐप बताता था कि आप कौन-सा फ़ोल्डर देख रहे हैं, और दूसरी बार जब संवाद खुद खुल रहा था. अब फ़ोल्डर सिर्फ़ एक बार सेट होता है. दूसरा फ़ोल्डर देखने पर, या संवाद को आप खुद हिलाने पर, सिंक होना पहले की तरह ही चलता रहता है।

## [3.14.0] - November 2026

**सारांश:** अब आप Baidu Netdisk के साथ-साथ Quark Netdisk भी जोड़ सकते हैं - *सेटिंग्स* में *रिमोट* के अंतर्गत नेटडिस्क टैब से इसे जोड़ें, ऐप के अंदर एक बार साइन इन करें, और Baidu की तरह ही ब्राउज़, डाउनलोड और कॉपी करें।

### What changed

**जोड़ा गया: Quark Netdisk दूसरे नेटडिस्क प्रोवाइडर के रूप में जोड़ा जा सकता है।** *सेटिंग्स* में *रिमोट* के अंतर्गत नेटडिस्क टैब में *नेटडिस्क जोड़ें* हिस्सा *Baidu Netdisk* और *Quark Netdisk* दोनों देता है। जो चुनें, साइन इन विंडो तुरंत ऐप के अंदर खुल जाती है। लॉग इन पूरा होने पर एक संवाद बॉक्स कनेक्शन का नाम, स्थानीय फ़ोल्डर और शुरुआती निर्देशिका पूछता है, बताता है कि आप साइन इन हो चुके हैं, और सहेजने पर कनेक्शन जुड़ जाता है। सहेजा गया कनेक्शन हर दूसरे रिमोट कनेक्शन जैसा ही चलता है: रूट डायरेक्टरी की सूची, सब-फ़ोल्डर में जाना, किसी फ़ाइल को अपने कंप्यूटर पर डाउनलोड करना, किसी रिमोट फ़ाइल को स्थानीय फ़ोल्डर में कॉपी करना और रीस्टार्ट के बाद भी वह वहीं मिलना। Quark कनेक्शन और Baidu कनेक्शन साथ रह सकते हैं, और सहेजा गया सेशन समाप्त हो जाए तो ऐप चुपचाप विफल नहीं होता बल्कि दोबारा साइन इन करने को कहता है।

**बदला गया: रिमोट सेटिंग्स पेज अब टैब से शुरू होता है।** जो परिचय *नेटडिस्क* और *रिमोट कनेक्शन* टैब के ऊपर था, वह अब टैबों के अंदर ही चला गया है: नेटडिस्क टैब बताता है कि नेटडिस्क कनेक्शन क्या होता है, और रिमोट कनेक्शन टैब बाकी कनेक्शन प्रकारों के बारे में बताता है।

**ठीक किया गया: नेटडिस्क फ़ोल्डर से फ़ाइल कॉपी करना फिर से काम करता है।** नेटडिस्क फ़ोल्डर में किसी फ़ाइल पर राइट-क्लिक करने पर *कॉपी* फिर से दिखता है, और उसे स्थानीय फ़ोल्डर में पेस्ट करने पर फ़ाइल वहाँ जाती है, बजाय इसके कि कुछ न हो।

## [3.13.7] - November 2026

**सारांश:** ऐप अब बताता है कि कोई कीबोर्ड शॉर्टकट पहले से Windows या किसी अन्य प्रोग्राम के कब्जे में है या नहीं - इसलिए जो कमांड बिना कोई कारण बताए चल ही नहींता था, वह अब रहस्य नहीं रहा.

### What changed

**जोड़ा गया: जिस शॉर्टकट पर कोई अन्य प्रोग्राम पहले से कब्जा कर चुका है, उसे अब चिह्नित किया जाता है।** `Ctrl+Shift+P` जैसा संयोजन Alpha File Manager के देखने से पहले ही किसी अन्य प्रोग्राम द्वारा सिस्टम-स्तर पर पंजीकृत हो सकता है। फिर ऑपरेटिंग सिस्टम कीप्रेस निगल जाता है, कमांड बिल्कुल नहीं चलता, और स्क्रीन पर इसका कोई कारण नहीं बताया जाता। अब *सेटिंग्स* में शॉर्टकट सूची हर बाइंडिंग को ऑपरेटिंग सिस्टम से जाँचती है और पहले से घेरी गई को चिह्नित करती है; नया संयोजन रिकॉर्ड करते समय शॉर्टकट संपादक वही चेतावनी दिखाता है। डिफ़ॉल्ट बाइंडिंग अपरिवर्तित रहती हैं, और चेतावनी कभी सहेजने को नहीं रोकती - वह बताती है कि वह कुंजी तभी काम करेगी जब दूसरा प्रोग्राम चल न रहा हो।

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

**Summary:** अब चित्रों को संदर्भ मेन्यू से ही घुमाया और पलटा जा सकता है और बदलाव तुरंत सहेजा जाता है; टास्कबार में पिन किया गया आइकन अपडेट के बाद भी बना रहता है; और वैश्विक खोज परिणामों का संदर्भ मेन्यू वापस आ गया है, «समाहार वाला फ़ोल्डर खोलें» सहित।

### What changed

**नया:** संदर्भ मेन्यू से चित्र घुमाएँ और पलटें। एक ही चित्र फ़ाइल चुनने पर संदर्भ मेन्यू में *बाईं ओर घुमाएँ*, *दाईं ओर घुमाएँ*, *क्षैतिज पलटें* और *लंबवत पलटें* दिखते हैं। इनमें से कोई एक चुनते ही चित्र बदलकर उसी फ़ाइल में तुरंत वापस लिखा जाता है — न कोई संवाद, न «Save as», न दूसरी पुष्टि। घुमाना और पलटना एक-दूसरे के विपरीत हैं, इसलिए मूल रूप कभी भी उलटा क्रिया दोहराकर वापस पाया जा सकता है। ये चार विकल्प केवल एकल चित्र पर दिखते हैं — फ़ोल्डर पर नहीं, एक साथ कई फ़ाइल चुनने पर नहीं, और SVG पर भी नहीं।

**ठीक किया गया:** अपडेट के बाद टास्कबार में पिन किया गया आइकन अब गायब नहीं होता। नया संस्करण इंस्टॉल करते समय पुराना अनइंस्टॉलर ऐसे चलता था जैसे आप प्रोग्राम हटाना चाहते हों, और वह टास्कबार का पिन भी खींच लेता था। अब मौजूदा संस्करण के ऊपर इंस्टॉल करने पर पुराना अनइंस्टॉलर सफ़ाई की जगह हस्तांतरण करता है — पिन, स्टार्ट मेन्यू शॉर्टकट और ऑटोस्टार्ट प्रविष्टि जहाँ थी वहीं रहती है। जानबूझकर किया गया अनइंस्टॉल आज भी उन्हें हटा देता है।

**ठीक किया गया:** वैश्विक खोज परिणामों में फिर से संदर्भ मेन्यू आ गया। परिणाम सूची को हल्की सूची में बदल दिया गया था और मेन्यू उसके साथ ही गायब हो गया: परिणाम पर राइट-क्लिक करने से कुछ नहीं होता था, और «समाहार वाला फ़ोल्डर खोलें» (जो फ़ाइल के फ़ोल्डर में जाकर उसे चुनता है) भी नहीं था। अब मेन्यू वापस है, वह उसी प्रविष्टि को दिखाता है जिस पर राइट-क्लिक किया गया था, और उसे पता है कि वह खोज परिणाम देख रहा है: «समाहार वाले फ़ोल्डर में खोलें» पैनेल के बगल वाले नेविगेटर में फ़ोल्डर खोलकर वहाँ फ़ाइल चुनता है, जबकि «फ़ाइल की जगह खोलें» स्थान Windows एक्सप्लोरर को सौंप देता है। जिन प्रविष्टियों का पैनेल में कोई काम नहीं है, वे छोड़ दी गई हैं।

**बेहतर:** बड़ी तस्वीर को संपादित करने पर विंडो अब फ्रीज़ नहीं होती। काम पृष्ठभूमि में होता है, तस्वीर वापस सहेजे जाने तक एक सूचना प्रगति दिखाती है, और खराब फ़ाइल समस्या बताती है — ऐप को नहीं ले जाती।

## [3.8.0] - October 2026

**Summary:** 「आर्काइवल पेपर」रूप पर दूसरा चक्र पूरा हुआ है। दोनों *Warm Paper* थीम में मुख्य क्षेत्र अब ज़्यादा हल्का और कम संतृप्त है, सभी आइकन हल्की बेज रेखा-कला में बने हैं, फ़ोल्डर आइकन में हल्का हरा संकेत है, निष्क्रिय टैब हल्के पड़े हैं और उन पर हल्की बेज-भूरी किनारी है, सूची शीर्षक गहरे पृष्ठभूमि पर ऊपर-नीचे रेखा के साथ बैठता है, और फ़ोल्डर व फ़ाइल अब एक ही पृष्ठभूमि साझा नहीं करते। *Vivid* में टूलबार के बटन अपने काम के अनुसार रंग पाते हैं, टैब अपने शीर्षक के हिसाब से चौड़ाई लेते हैं, और एप्लिकेशन आइकन को गर्म-कागज़ के रंग में फिर से बनाया गया है। *Follow Path* एक्सटेंशन अपडेट के बाद फिर काम करने लगी है।

### What changed

**बेहतर: *Warm Paper* थीम को दूसरी बार संतुलित किया गया।** मुख्य क्षेत्र पहले से ज़्यादा हल्का और कम संतृप्त है। सभी आइकन एक ही हल्की बेज रेखा-कला में बने हैं, फ़ोल्डर आइकन में हल्का हरा संकेत है, निष्क्रिय टैब हल्के पड़े हैं और उन पर हल्की बेज-भूरी किनारी है, सूची शीर्षक गहरे पृष्ठभूमि पर ऊपर-नीचे रेखा के साथ बैठता है, और बाईं ओर का आइकन रेल गहरा स्याही रंग है जिस पर हल्के आइकन हैं।

**बेहतर: टूलबार के बटन अपने काम के अनुसार रंग पाते हैं।** *Vivid* में ऊपर-दाएँ के हर बटन का अपना रंग है — विभाजित दृश्य, फ़ोल्डर ट्री, विवरण, तुलना, और अधिक, एक्सटेंशन, खोज, नया, फ़िल्टर — और पते की पट्टी के बाईं ओर के बटन (वापस, आगे, ऊपर, होम) भी अलग-अलग रंग लेते हैं। हर रंग उसके थीम की शीर्ष-पट्टी पर हिसाब से निकाला गया है, इसलिए कोई आइकन बिना-पाठ वाली ग्राफ़िक के लिए ज़रूरी 3 : 1 से नीचे नहीं जाता।

**बेहतर: टैब उतनी ही चौड़ाई लेता है जितनी उसके शीर्षक को चाहिए।** पहले सभी टैब एक जैसे चौड़े थे, छोटा नाम जगह छोड़ देता था और लंबा नाम दब जाता था। अब टैब अपने शीर्षक के साथ एक सीमा तक बढ़ता है, और फिर भी लंबा शीर्षक तीन बिंदुओं से कटा दिया जाता है।

**बेहतर: फ़ोल्डर पंक्ति और फ़ाइल पंक्ति अब एक ही पृष्ठभूमि पर नहीं हैं।** सूची दृश्य में फ़ोल्डर पंक्ति को अपना थोड़ा गर्म रंग मिलता है और फ़ाइलें सादी सतह पर रहती हैं, इसलिए लंबी सूची हर पंक्ति पढ़े बिना आकार से पढ़ी जा सकती है।

**बदला: एप्लिकेशन आइकन को गर्म-कागज़ के रंग में फिर से बनाया गया।** इंटरफ़ेस के गहरे रेल के लिए आइकन हल्का फ़ोल्डर है जिस पर गहरी स्याही का अल्फ़ा है; इंस्टॉलर और टास्कबार के लिए गहरी स्याही का फ़ोल्डर जिस पर हल्का अल्फ़ा है।

**ठीक किया गया: *Follow Path* एक्सटेंशन इंस्टॉल या अपडेट के बाद फिर काम करती है।** इंस्टॉलर का अनइंस्टॉल चरण एक्सटेंशन का निर्धारित कार्य बंद कर देता था और इंस्टॉल चरण उसे केवल चालू करता था, जो बंद कार्य पर हो ही नहीं सकता। अब इंस्टॉलर कार्य को चालू करने से पहले सक्षम करता है, इसलिए अपडेट के बाद एक्सटेंशन अपने आप वापस आ जाती है। अगर फिर भी जवाब न आए, तो एप्लिकेशन एक बार फिर से शुरू करें।

**ठीक किया गया: एक्सटेंशन की इंस्टॉल स्क्रिप्ट अब बिगड़ा हुआ शीर्षक नहीं लिखती।** शीर्षक में डैश को सीधे अक्षर के रूप में रखा गया था और वह सिस्टम के कोड पेज से पढ़ा जाता था, इसलिए दूसरी भाषा वाले Windows पर एक्सटेंशन सूची में शीर्षक बकवास दिखता था। अब स्क्रिप्ट शुद्ध ASCII है, डैश को रनटाइम पर बनाती है, और पहले से बिगड़कर लिखा गया शीर्षक ठीक कर देती है।

## [3.7.0] - October 2026

**Summary:** ब्रांड थीम को अब गहराई मिल गई है। *Warm Paper* अब एक सपाट क्रीम रंग की एक चादर जैसा नहीं लगता: बाईं ओर आइकॉन रेल, खोले गए डायरेक्टरी के टैब, सक्रिय टैब, फ़ोल्डर ट्री, दाईं ओर विवरण पैनल और सेटिंग्स पेज का नेविगेशन कॉलम - हर एक अपनी अलग छाया पर बैठा है, और फ़ोल्डर ट्री हर पंक्ति के साथ बदलती रहती है। *वाइविड एनर्जी* अब टूलबार आइकॉन को एक ही भूरे के बजाय अलग-अलग रंगों में बनाता है, और सूची दृश्य हर प्रविष्टि के बाईं ओर वही रंगीन किनारा दिखाता है जो थंबनेल दृश्य में पहले से था। *सिस्टम का अनुसरण* को *ठंडा पाइन* नामक एक तय ठंडे थीम के रूप में रखा गया है, ओवरले की डिफ़ॉल्ट अपारदर्शिता अब 5% है, और पूरा सेट इस तरह दोबारा बनाया गया है कि हल्का और गहरा दोनों सँवरे रहें।

### What changed

**बेहतर: थीम में एक सपाट रंग के बजाय गहराई है।** विंडो पहले सिर्फ़ एक क्रीम रंग का खाली मैदान था और चीज़ें अलग-अलग पहचानने के लिए सिर्फ़ अक्षरों का सहारा था। अब हर हिस्से की अपनी छाया है, इसलिए आँख बिना पढ़े भी उन्हें अलग बता सकती है: बाईं ओर आइकॉन रेल सबसे गहरा सतह है, आपने जो डायरेक्टरी खोली हैं उनके टैब दूसरी और तीसरी छाया से होकर गुज़रते हैं, जिस टैब में आप हैं वह उनके ऊपर उठा हुआ है, फ़ोल्डर ट्री हर पंक्ति पर दो छाया के बीच बदलती रहती है, दाईं ओर विवरण पैनल एक क़दम पीछे बैठता है, और सेटिंग्स पेज का नेविगेशन कॉलम अपनी अलग रंगत लिए है। फ़ोल्डर ट्री की स्क्रॉलबार अब सिस्टम के भूरे के बजाय *Warm Paper* के रंगों में बनी होती हैं।

**बेहतर: *वाइविड एनर्जी* में टूलबार आइकॉन के रंग अलग-अलग हैं।** फ़ाइल ब्राउज़र की टूलबार में आइकॉन पहले सब एक ही भूरे में बने थे, जिससे वे एक धुँधली पंक्ति जैसे लगते थे। *वाइविड एनर्जी* में अब वे अपना-अपना काम बताने के लिए अलग-अलग रंग लेते हैं, इसलिए आप चाहा हुआ बटन एक नज़र में ढूँढ लेते हैं। दोनों *Warm Paper* थीम अपना शांत भूरा बनाए रखती हैं, क्योंकि यही उनका मक़सद है।

**बेहतर: सूची दृश्य रंगीन बायाँ किनारा दिखाता है।** थंबनेल दृश्य में हर प्रविष्टि के बाईं किनारे पर पहले से ही एक रंगीन पट्टी होती थी। सूची दृश्य में वह पट्टी सिर्फ़ कॉपी या मूव करने के लिए चिन्हित प्रविष्टियों पर होती थी। अब प्रविष्टि का प्रकार - एक फ़ोल्डर, एक तस्वीर, एक वीडियो, एक ऑडियो फ़ाइल, एक दस्तावेज़, एक आर्काइव - उसी किनारे के रंग से दिखाया जाता है, दोनों दृश्यों में, ताकि दोनों दृश्य एक ही तरह पढ़े जा सकें।

**बदला: *सिस्टम का अनुसरण* अब *ठंडा पाइन* नामक एक तय ठंडा थीम है।** ऑपरेटिंग सिस्टम का अनुसरण करने से ऐप हर मशीन पर अलग दिखता था, और यही ब्रांड थीम का काम नहीं है। थीम चयन में अब वह नहीं दिया जाता; उसकी जगह *ठंडा पाइन* है, एक शांत नीला-हरा थीम जो हर जगह एक जैसा रहता है और चयन में गर्म रंगों वाले थीम के बगल में अपनी जगह बनाए रखता है। नया इंस्टॉल *वार्म पेपर · लाइट* में खुलता है। यदि आपकी सहेजी गई थीम *सिस्टम का अनुसरण* थी, तो ऐप अगली बार खुलने पर आपको *ठंडा पाइन* पर ले जाएगा, और बाकी सेटिंग नहीं छेड़ेगा।

**बदला: ओवरले की डिफ़ॉल्ट अपारदर्शिता 5% है।** सेटिंग्स में दिखने वाले प्रभाव आपकी मर्ज़ी के हिसाब से जितने तेज़ चाहे बनाए जा सकते थे, पर डिफ़ॉल्ट इतना तेज़ था कि उसके ऊपर टेक्स्ट आराम से न पढ़ा जा सके। अब यह 5% से शुरू होता है, जिससे प्रभाव दिखता रहता है और बीच में नहीं आता।
## [3.6.7] - October 2026

**Summary:** थीम चयन छोटा हो गया है और डिफ़ॉल्ट रूप बदल गया है। छह macOS Finder शैली थीम और अधूरा अंतर्निर्मित *हल्का* विकल्प हटा दिए गए हैं, और ऐप अब *गर्म काग़ज़ (हल्का)* में खुलता है, जो नए ब्रांड थीम में से एक है। *गहरा* और *सिस्टम का अनुसरण* जैसे थे वैसे ही हैं।

### What changed

**बदला: कम थीम, और नया डिफ़ॉल्ट।** चयन में अब तक बारह अंतर्निर्मित रूप थे। छह macOS Finder शैली वाले (macOS Native, Refined Modern और Translucent Glass, हर एक का हल्का और गहरा संस्करण) हटा दिए गए हैं, और अंतर्निर्मित *हल्का* विकल्प भी, जो अब भी विकास के तहत चिह्नित था। अब बचे हैं *गहरा*, *सिस्टम का अनुसरण*, और तीन ब्रांड थीम: *गर्म काग़ज़ (हल्का)*, *गर्म काग़ज़ (गहरा)* और *Vivid*. *गर्म काग़ज़ (हल्का)* अब डिफ़ॉल्ट है — नया इंस्टॉल उसी में खुलता है, और Ctrl+T उसे *गहरा* से बदलता है। यदि आपकी सहेजी गई थीम हटाई गई थीमों में से थी, तो ऐप अगली बार खुलने पर आपको *गर्म काग़ज़ (हल्का)* पर ले जाएगा और बाकी सेटिंग नहीं छेड़ेगा।

## [3.6.6] - October 2026

**Summary:** ऐप चल रहा हो तब भी अब अपडेट विफल नहीं होता। पुराने संस्करण के ऊपर नया संस्करण इंस्टॉल करते समय इंस्टॉलेशन «Uninstall was not successfully» के कारण रुक सकता था — और यह तब भी होता था जब आपने चल रहे ऐप को बंद करने के निर्देश में ठीक क्लिक कर दिया था: पुराना अनइंस्टॉलर ऐप से बंद होने की कहता था, पर उसके असल में बाहर आने का इंतज़ार नहीं करता था, और फिर ऑपरेटिंग सिस्टम से पूछता था कि इंस्टॉल किया गया प्रोग्राम अभी भी खुला है या नहीं — उत्तर हमेशा हाँ ही आता था, और वह हार मान लेता था। अब इंस्टॉलर ऐप को खुद बंद करता है और पुराना अनइंस्टॉलर चलाने से पहले तक इंतज़ार करता है कि प्रोग्राम फ़ाइल सचमुच मुक्त हो जाए, इसलिए यह सवाल उठ ही नहीं उठता।

### What changed

**सुधार: अपडेट का रास्ता पिछले संस्करण के साथ जारी किए गए अनइंस्टॉलर को चलाता है, और वह अनइंस्टॉलर अब बदला नहीं जा सकता — वह उन्हीं मशीनों पर पहले से मौजूद है जिन्हें अपडेट किया जा रहा है। वह चल रहे ऐप से बंद होने की कहता था, तुरंत लौट आता था, और लगभग दो सेकंड बाद ऑपरेटिंग सिस्टम से पूछता था कि इंस्टॉल किया गया प्रोग्राम अभी भी उपयोग में है या नहीं। उत्तर हमेशा हाँ ही आता था, इसलिए वह «ऐप चल रहा है, खत्म करने के लिए ठीक क्लिक करें» दिखाता था; ठीक क्लिक करने के बाद भी बंद करना विफल हो सकता था, अनइंस्टॉलर त्रुटि के साथ बाहर निकलता था, और इंस्टॉलर उसे असफल अनइंस्टॉल बताता था। अब इंस्टॉलर ऐप को खुद बंद करता है और पुराना अनइंस्टॉलर चलाने से पहले तक इंतज़ार करता है कि प्रोग्राम फ़ाइल अकेले खुल सके — यह साबित करता है कि अब कोई प्रोसेस उसे पकड़े नहीं है। यह प्रतीक्षा दोनों दिशाओं में होती है: इंस्टॉल से पहले एक बार और अनइंस्टॉल से पहले एक बार। नतीजा यह है कि यह सवाल कभी पूछा ही नहीं जाता और अपडेट आगे बढ़ जाता है।**

**नया: तीन ब्रांड थीम।** थीम चयन में अब तीन और रूप उपलब्ध हैं। *गर्म काग़ज़ (हल्का)* पूरी विंडो को क्रीम रंग की पृष्ठभूमि पर बिठाता है, कार्ड लगभग सीधे कोने वाले हैं, विभाजक रेशमी रेखाएँ हैं और छोटे शीर्षक सीरिफ़ में हैं। *गर्म काग़ज़ (गहरा)* यही विचार गहरे रंग में है — सामान्य ठंडे भूरे के बजाय गर्म लगभग काला। *Vivid* सबसे चटकीला है: गोल किनारों वाले कार्ड, बाईं ओर गहरा स्टील-नीला आइकॉन रेल, हर कार्ड के बाईं किनारे पर रंगीन पट्टी और बिजली जैसा बैंगनी एक्सेंट रंग। तीनों में लेआउट नहीं बदलता — आइकॉन रेल की चौड़ाई बिल्कुल वही रहती है, पैनल अपनी चौड़ाई रखते हैं और कोई नियंत्रण नहीं हिलता। छह अंतर्निर्मित थीम में कभी न दिखने वाला ब्रांड स्टील-नीला अब स्थिति पट्टी और विवरण पैनल में दिखता है।

## [3.6.5] - October 2026

**Summary:** दो दिखाई देने वाले बदलाव। अब सभी डिफ़ॉल्ट बैकग्राउंड इंस्टॉलर के साथ आते हैं और तुरंत बदलते हैं - होम पेज का कवर इमेज चुनते ही दोबारा बन जाता है, इसके बजाय किसी ऐसे डाउनलोड की इंतज़ार जो शायद कभी पूरा ही न हो। और थीम चुनने वाली सूची में अब macOS Finder जैसी छह शक्लें हैं - हर एक की हल्की और गहरी दोनों कलाएँ, पहले से मौजूद वालों के साथ।

### What changed

**सुधार: होम पेज का कवर इमेज पृष्ठभूमि चुनते ही बदल जाता है।** कवर पर क्लिक करने से बैकग्राउंड मैनेजर खुलता था, पर उसमें से कोई इमेज चुनने पर कोई दिखाई देने वाला फ़र्क नहीं पड़ता था - तस्वीर वही रह जाती थी। कारण यह था कि सभी डिफ़ॉल्ट बैकग्राउंड अभी भी क्लिक के समय नेटवर्क से लाए जा रहे थे, इसलिए बदलाव या बहुत देर लेता था या होता ही न था। अब सभी इंस्टॉलर के भीतर हैं (21 इमेज, लगभग 24 MB), सूची एक भी नेटवर्क अनुरोध के बिना खुलती है, और कवर एक टुकड़े के भीतर दोबारा बन जाता है - टेस्ट मशीन पर लगभग 240 मिलीसेकंड।

**नया: macOS Finder जैसी छह थीम।** थीम चुनने वाली सूची में अब तीन नई शक्लें हैं, हर एक की हल्की और गहरी दोनों कलाएँ, जिन्हें पहले से मौजूद वालों के साथ कभी भी बदला जा सकता है। *macOS Native* सबसे सादी है: सफ़ेद विंडो, हल्का भूरा साइड बार, सिस्टम का नीला रंग, बाल-जैसी पक्की लकीरें। *Refined Modern* ऐप का हमेशा वाला लगभग काला रंग बनाए रखता है और उसके बजाय परतें बदलता है - गोल कोने, नरम परछाइयाँ, ज़्यादा खुली जगह। *Translucent Glass* मेन्यू और तैरते बक्सों में पीछे की तस्वीर दिखने देता है। पहले से मौजूद तीन - लाइट, डार्क और सिस्टम के अनुसार - बिल्कुल वैसे ही रह गए हैं।

## [3.6.4] - October 2026

**Summary:** तीन बातें, जिनमें से एक अदृश्य है। ऐप्लिकेशन अब बहुत कम मेमोरी रखता है - एक ही मशीन, एक ही खाते और एक ही डिस्क पर, ठंडी शुरुआत पर कार्य-समूह 961.2 MB से घटकर 742.8 MB (-22.7%) हो गया, और डिस्क पर कैश 805.58 MB से घटकर 66.21 MB (-91.8%) हो गया। WebView2 के रेंडरिंग प्रोसेस के क्रैश होने पर अब सफ़ेद विंडो नहीं रहती: एक वॉचडॉग पेज को खुद रीलोड करता है, और रीलोड के बाद भी पेज न लौटे तभी यह रीस्टार्ट की बात पूछता है। वैश्विक खोज भी अब छोटे शब्दों पर खाली नहीं लौटती: "pdf", "doc" या "095" जैसे शब्द पहले अक्सर कुछ नहीं ढूँढते थे।

### What changed

**बेहतर: ऐप्लिकेशन बहुत कम मेमोरी रखता है।** इंटरफ़ेस का थंबनेल कैश अब हर बार दृश्य बदलने पर शुरू से नहीं बनता (रेंडरिंग प्रोसेस 68 MB वापस करता है - कुल कमी लगभग यहीं से आती है), छिपा हुआ Quick View विंडो अब पहले से शुरू नहीं होता (एक पूरा WebView2 रेंडरिंग प्रोसेस कम), और संरचनात्मक बदलावों की एक श्रृंखला (खोज सूचकांक, निर्देशिका निगरानी, वर्चुअलाइज़्ड सूची) बाकी हिस्सा सँभालती है। जमा हुआ थंबनेल और खोज सूचकांक कैश भी साफ़ किया गया: डिस्क पर 739 MB खाली हुआ, और ज़रूरत पड़ने पर दोबारा बन जाता है।

**नया: WebView2 की क्रैश अब खुद ठीक होती है।** रेंडरिंग प्रोसेस के मर जाने पर विंडो सफ़ेद रह जाती थी और एक ही रास्ता था - प्रोग्राम दोबारा शुरू करना। अब एक वॉचडॉग उसे देखता है: रेंडरिंग प्रोसेस गायब हो जाए, या इंटरफ़ेस 20 सेकंड से ज़्यादा तक अपनी हृदय-गति न भेजे, तो पेज दोबारा लोड हो जाता है। पेज लौट आए तो कुछ नहीं होता; न लौटे तो सिस्टम संवाद पूछता है कि प्रोग्राम दोबारा शुरू करें या नहीं - एक बारगिराह हर बार होने पर।

**सुधार: वैश्विक खोज में छोटे शब्द कुछ नहीं ढूँढते थे।** "pdf", "doc" या "095" खोजने पर आम तौर पर खाली सूची आती थी। अंक देने वाला तर्क "नाम में शब्द शामिल है" पर जल्दी लौट आता था, इसलिए टोकन-आधारित मिलान कभी चलता ही नहीं था: "report.docx" में "doc" जैसा साफ़ मिलान भी केवल 0.845 अंक पाता था, जबकि तीन अक्षरों के शब्द की सीमा 0.9 है - इसलिए मिलान छँट जाता था, और एक्सटेंशन से खोज लगभग हमेशा खाली रहती थी। अब दोनों रास्तों में से ज़्यादा अंक वाला रखा जाता है, इसलिए नाम की शुरुआत में न होने वाला मिलान भी सीमा पार कर जाता है। सीमा का मान नहीं बदला; छोटे शब्दों पर धुँधली खोज उतनी ही सख्त रहती है जितनी पहले थी।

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

## [2.2.0] - जुलाई 2026

**सारांश:** अन्य ऐप्स के साथ सिस्टम क्लिपबोर्ड का एकीकरण, चयन बॉक्स, जुड़ा विभाजित दृश्य, लिंक प्रबंधन, पासवर्ड-सुरक्षित ZIP आर्काइव, Windows का मूल विशेषता संवाद, एक्सटेंशन API का विस्तार, हिब्रू भाषा समर्थन और नेविगेटर में सुधार।

- [नई सुविधाएँ](#नई-सुविधाएँ)
  - [सिस्टम क्लिपबोर्ड एकीकरण](#सिस्टम-क्लिपबोर्ड-एकीकरण)
  - [चयन बॉक्स](#चयन-बॉक्स)
  - [जुड़ा विभाजित दृश्य](#जुड़ा-विभाजित-दृश्य)
  - [लिंक प्रबंधन](#लिंक-प्रबंधन)
  - [मूल विशेषता संवाद](#मूल-विशेषता-संवाद)
  - [लिस्ट व्यू कॉलम का आकार और क्रम बदलना](#लिस्ट-व्यू-कॉलम-का-आकार-और-क्रम-बदलना)
  - [रूट स्थान पता](#रूट-स्थान-पता)
- [एक्सटेंशन](#एक्सटेंशन)
  - [एक्सटेंशन API और दृश्य](#एक्सटेंशन-api-और-दृश्य)
- [नई सेटिंग्स](#नई-सेटिंग्स)
- [नए शॉर्टकट](#नए-शॉर्टकट)
- [नई भाषाएँ](#नई-भाषाएँ)
- [UX सुधार](#ux-सुधार)
  - [आर्काइव निकालना](#आर्काइव-निकालना)
  - [ग्रिड क्रमबद्ध करना](#ग्रिड-क्रमबद्ध-करना)
  - [शेल एक्सटेंशन](#शेल-एक्सटेंशन)
  - [सत्र की स्मृति](#सत्र-की-स्मृति)
  - [नेविगेटर प्रदर्शन](#नेविगेटर-प्रदर्शन)
  - [होम पेज और संदर्भ मेनू](#होम-पेज-और-संदर्भ-मेनू)
- [UI सुधार](#ui-सुधार)
- [बग समाधान](#बग-समाधान)

### नई सुविधाएँ

#### सिस्टम क्लिपबोर्ड एकीकरण

सिस्टम क्लिपबोर्ड के जरिए Sigma File Manager और अन्य ऐप्स के बीच फ़ाइलें, फ़ोल्डर और चित्र कॉपी-पेस्ट करें।

- **ऐप्स के बीच फ़ाइल स्थानांतरण**: SFM में आइटम कॉपी या कट करके उन्हें File Explorer जैसे ऐप्स में पेस्ट करें, या अन्य ऐप्स से कॉपी किए गए पथ और फ़ाइलें `Ctrl+V` से नेविगेटर में पेस्ट करें;
- **चित्र पेस्ट करना**: ब्राउज़र और अन्य ऐप्स से कॉपी किए गए चित्र सीधे किसी फ़ोल्डर में पेस्ट करें;
- **टकराव संवाद**: पेस्ट किए जा रहे आइटम पहले से मौजूद होने पर `नाम बदलें` या `मिलाएँ` चुनें और हर फ़ाइल का टकराव बदलें, छोड़ें, दोनों रखें या सब पर लागू करें विकल्प से हल करें;
- **क्लिपबोर्ड टूलबार**: अन्य ऐप्स में कॉपी किए गए चित्रों और फ़ाइल पथों का वैकल्पिक टूलबार पूर्वावलोकन;

टूलबार को `सेटिंग्स > इंटरफ़ेस रूप > क्लिपबोर्ड` में दिखाया या छिपाया जा सकता है। टूलबार छिपा होने पर भी `Ctrl+V` से पेस्ट किया जा सकता है।

![system-clipboard](./public/changelog/assets/2.2.0/system-clipboard.webp)

#### चयन बॉक्स

नेविगेटर की खाली जगह पर माउस खींचकर चयन बॉक्स से एक साथ कई आइटम चुनें।

- **संशोधक कुंजियाँ**: मौजूदा चयन में आइटम जोड़ने के लिए `Ctrl` या `Shift` दबाए रखें; चयन उलटने के लिए `Alt` दबाए रखें;
- **आसानी से चयन**: माउस खींचना शुरू करने के लिए अधिक खाली जगह पाने हेतु सूची की पैडिंग और ग्रिड का अंतर बढ़ाया जा सकता है;

इसे `सेटिंग्स > सामान्य > फ़ाइल दृश्य > चयन बॉक्स सक्षम करें` में चालू करें।

![box-selection](./public/changelog/assets/2.2.0/box-selection.webp)

#### जुड़ा विभाजित दृश्य

कॉलम जैसे सरल कार्यप्रवाह के लिए नया `जुड़ा` विभाजित दृश्य मोड उपलब्ध है: पहले पैन में किसी फ़ोल्डर पर क्लिक करने से उसकी सामग्री दूसरे पैन में दिखाई देती है।

मौजूदा स्वतंत्र `विभाजित` मोड में कोई बदलाव नहीं हुआ है। नेविगेटर के विकल्प मेनू में `विभाजित दृश्य मोड` से मोड चुनें या `Ctrl+S` से विभाजित दृश्य चालू या बंद करें।

जानकारी पैनल का आइकन भी बदला गया है, ताकि उसे विभाजित दृश्य के आइकन से आसानी से अलग पहचाना जा सके।

![linked-split-view](./public/changelog/assets/2.2.0/linked-split-view.webp)

#### लिंक प्रबंधन

नेविगेटर से फ़ाइल सिस्टम लिंक बनाएँ और उनकी जानकारी देखें।

- **लिंक बनाएँ**: संदर्भ मेनू के `लिंक बनाएँ` विकल्प से प्रतीकात्मक लिंक, शॉर्टकट, हार्ड लिंक और जंक्शन बनाएँ;
- **लिंक कॉलम**: प्रकार, लिंक, लिंक लक्ष्य और लिंक स्थिति के लिए वैकल्पिक सूची कॉलम उपलब्ध हैं (`मान्य`, `टूटा हुआ`, `अज्ञात`, `असमर्थित`);
- **खोलने का व्यवहार**: डायरेक्ट्री शॉर्टकट और प्रतीकात्मक लिंक वाले फ़ोल्डर अपने लक्ष्य पर ले जाते हैं; अन्य लिंक लक्ष्य डिफ़ॉल्ट ऐप में खुलते हैं;

![link-handling](./public/changelog/assets/2.2.0/link-handling.webp)

#### मूल विशेषता संवाद

Windows में चयनित आइटम का मूल सिस्टम विशेषता संवाद संदर्भ मेनू, क्रिया मेनू, `Alt+Enter` या `Alt` दबाकर डबल-क्लिक करने से खोलें।

![native-properties](./public/changelog/assets/2.2.0/native-properties.webp)

#### लिस्ट व्यू कॉलम का आकार और क्रम बदलना

लिस्ट व्यू के कॉलम का आकार और क्रम अपने काम के अनुसार बदला जा सकता है।

- **आकार बदलना**: चौड़ाई बदलने के लिए कॉलम के किनारों को खींचें;
- **क्रम और दृश्यता**: सूची हेडर के `कॉलम` पॉपओवर से कॉलम का क्रम और उनकी दृश्यता प्रबंधित करें;
- **चौड़ाई के विकल्प**: `उपलब्ध चौड़ाई भरें` और `न्यूनतम चौड़ाई तय करें`;

![list-column-resize](./public/changelog/assets/2.2.0/list-column-resize.webp)

#### रूट स्थान पता

रूट `स्थान` पता ड्राइव और वर्चुअल स्थानों की सूची दिखाता है, जिससे उनके बीच तेजी से जाया जा सकता है।

- **पता बार**: ड्राइव के रूट से एक स्तर ऊपर जाएँ या पता बार अथवा पता संपादक से `स्थान` खोलें;
- **पसंदीदा और टैग**: `स्थान` को अन्य डायरेक्ट्री की तरह पसंदीदा में जोड़ा और टैग किया जा सकता है;
- **विभाजित दृश्य**: नेविगेटर से बाहर निकले बिना दोनों पैन में अलग-अलग ड्राइव खोलने के लिए विशेष रूप से उपयोगी;

![root-locations-address](./public/changelog/assets/2.2.0/root-locations-address.webp)

### एक्सटेंशन

#### एक्सटेंशन API और दृश्य

एक्सटेंशन को अब होस्ट की अधिक क्षमताएँ और UI बनाने के नए घटक मिलते हैं।

- **स्थानीय बाइनरी**: स्वतः सेटअप या हाथ से चुनी गई स्थानीय बाइनरी के साथ एक्सटेंशन की निर्भरताएँ कॉन्फ़िगर करें (`एक्सटेंशन > निर्भरताएँ`);
- **HTTP अनुरोध**: एक्सटेंशन अपने मैनिफ़ेस्ट में अनुमत होस्ट को HTTP अनुरोध भेज सकते हैं;
- **दृश्य नियंत्रण**: दृश्य की अनुमति होने पर एक्सटेंशन नेविगेटर का लेआउट और क्रमबद्ध करने की प्राथमिकताएँ लागू कर सकते हैं;
- **क्लिपबोर्ड API**: अनुमति मिलने पर एक्सटेंशन क्लिपबोर्ड पढ़ और उसमें लिख सकते हैं;
- **सूची-विवरण दृश्य**: खोजी जा सकने वाली सूची और विवरण पैन वाला नया एक्सटेंशन UI प्रारूप;

![extension-local-binaries](./public/changelog/assets/2.2.0/extension-local-binaries.webp)

![extension-dependency-config](./public/changelog/assets/2.2.0/extension-dependency-config.webp)

![extension-list-detail](./public/changelog/assets/2.2.0/extension-list-detail.webp)

![extension-http-api](./public/changelog/assets/2.2.0/extension-http-api.webp)

### नई सेटिंग्स

- **चयन बॉक्स सक्षम करें**: एक साथ कई आइटम चुनने के लिए खाली जगह पर माउस खींचें;
  `सेटिंग्स > सामान्य > फ़ाइल दृश्य > चयन बॉक्स सक्षम करें`
- **फ़ाइल दृश्य में अंतर बढ़ाएँ**: आसानी से चयन शुरू करने के लिए सूची की पैडिंग और ग्रिड का अंतर बढ़ाएँ;
  `सेटिंग्स > सामान्य > फ़ाइल दृश्य > फ़ाइल दृश्य में अंतर बढ़ाएँ`
- **Quick View विंडो को मेमोरी में रखें**: Quick View को लोड रखा जाता है, ताकि वह तुरंत खुले (लगभग 200 MB मेमोरी का उपयोग होता है);
  `सेटिंग्स > सामान्य > प्रदर्शन > Quick View विंडो को मेमोरी में रखें`
- **प्रिंट विंडो को मेमोरी में रखें**: प्रिंट विंडो को लोड रखा जाता है, ताकि वह तुरंत खुले (लगभग 200 MB मेमोरी का उपयोग होता है);
  `सेटिंग्स > सामान्य > प्रदर्शन > प्रिंट विंडो को मेमोरी में रखें`
- **बाहरी चित्रों के लिए क्लिपबोर्ड टूलबार**: अन्य ऐप्स में कॉपी किए गए चित्रों के लिए क्लिपबोर्ड टूलबार दिखाएँ;
  `सेटिंग्स > इंटरफ़ेस रूप > क्लिपबोर्ड`
- **बाहरी पथों के लिए क्लिपबोर्ड टूलबार**: अन्य ऐप्स में कॉपी किए गए फ़ाइल पथों के लिए क्लिपबोर्ड टूलबार दिखाएँ;
  `सेटिंग्स > इंटरफ़ेस रूप > क्लिपबोर्ड`
- **जानकारी पैनल का गतिशील आकार**: पैनल का आकार अपने आप अनुकूल होने दें या हाथ से आकार बदलकर यह सुविधा बंद करें;
  `सेटिंग्स > इंटरफ़ेस रूप > जानकारी पैनल > जानकारी पैनल का गतिशील आकार`
- **जानकारी पैनल के पूर्वावलोकन में पूरे आकार का चित्र दिखाएँ**: जानकारी पैनल में पूरे रिज़ॉल्यूशन वाले चित्र दिखाएँ;
  `सेटिंग्स > इंटरफ़ेस रूप > जानकारी पैनल > पूर्वावलोकन में पूरे आकार का चित्र दिखाएँ`
- **वीडियो पूर्वावलोकन डिफ़ॉल्ट रूप से म्यूट करें**: फ़ाइलें देखते समय जानकारी पैनल के वीडियो पूर्वावलोकन म्यूट रखें;
  `सेटिंग्स > इंटरफ़ेस रूप > जानकारी पैनल > वीडियो पूर्वावलोकन डिफ़ॉल्ट रूप से म्यूट करें`
- **वीडियो पूर्वावलोकन अपने आप चलाएँ**: वीडियो चुने जाने पर जानकारी पैनल में उसका पूर्वावलोकन अपने आप चलाएँ;
  `सेटिंग्स > इंटरफ़ेस रूप > जानकारी पैनल > वीडियो पूर्वावलोकन अपने आप चलाएँ`

### नए शॉर्टकट

- **मूल विशेषता संवाद** (`Alt+Enter`): Windows में चयनित आइटम का मूल विशेषता संवाद खोलें;

### नई भाषाएँ

- **हिब्रू** (`עברית`): दाएँ-से-बाएँ लेआउट के समर्थन सहित पूरा अनुवाद (`सेटिंग्स > सामान्य > भाषा`);

### UX सुधार

#### आर्काइव निकालना

अब पासवर्ड से सुरक्षित ZIP आर्काइव और गैर-UTF-8 फ़ाइल नामों वाले आर्काइव भी निकाले जा सकते हैं।

- **पासवर्ड-सुरक्षित ZIP**: आर्काइव निकालने के लिए आवश्यक होने पर उसका पासवर्ड दर्ज करें;
- **फ़ाइल नाम की एन्कोडिंग**: `आर्काइव निकालने के विकल्प` में एन्कोडिंग चुनें; स्वतः पहचान को प्राथमिकता दी जाती है और क्षेत्रवार एन्कोडिंग वैकल्पिक रूप से उपलब्ध हैं;

![archive-extraction-options](./public/changelog/assets/2.2.0/archive-extraction-options.webp)

![archive-extraction-encoding](./public/changelog/assets/2.2.0/archive-extraction-encoding.webp)

#### ग्रिड क्रमबद्ध करना

ग्रिड लेआउट के लिए अब नेविगेटर के विकल्प मेनू में अलग क्रमबद्धता नियंत्रण उपलब्ध हैं।

- **इसके अनुसार क्रमबद्ध करें**: नाम, आइटम, आकार, संशोधन तिथि, निर्माण तिथि, टैग, प्रकार, लिंक और लिंक स्थिति;
- **दिशा**: आरोही या अवरोही क्रम, जिसे लिस्ट व्यू की क्रमबद्धता से अलग सहेजा जाता है;

![grid-sorting](./public/changelog/assets/2.2.0/grid-sorting.webp)

#### शेल एक्सटेंशन

संदर्भ मेनू अब `शेल एक्सटेंशन` के अंतर्गत अन्य ऐप्स द्वारा पंजीकृत आधुनिक शेल एक्सटेंशन क्रियाएँ लोड कर सकता है।

![shell-extensions](./public/changelog/assets/2.2.0/shell-extensions.webp)

#### सत्र की स्मृति

एक ही सत्र में किसी पेज या पैन से हटकर वापस आने पर उसकी स्क्रॉल स्थिति और सक्रिय टैब बहाल हो जाते हैं।

#### नेविगेटर प्रदर्शन

बड़े फ़ोल्डर और मीडिया ब्राउज़ करना अब तेज है और इसमें कम मेमोरी लगती है।

- **पहली बार लोड होना**: डायरेक्ट्री पहली बार अधिक तेजी से खुलती हैं;
- **आइकन लोड होना**: कस्टम और सिस्टम आइकन कम देरी से दिखाई देते हैं;
- **सूची स्क्रॉलिंग**: बड़ी डायरेक्ट्री में सूची अधिक सुचारु रूप से स्क्रॉल होती है;
- **मीडिया पूर्वावलोकन**: चित्र, GIF और वीडियो पूर्वावलोकन अधिक तेजी से प्रतिक्रिया देते हैं और कम मेमोरी का उपयोग करते हैं;
- **इंडेक्सिंग**: वैश्विक खोज की इंडेक्सिंग अधिक स्थिर है;

#### होम पेज और संदर्भ मेनू

- **डिस्कनेक्ट करना**: समर्थित होने पर संदर्भ मेनू से नेटवर्क या हटाए जा सकने वाले माउंट डिस्कनेक्ट करें;
- **सभी डुप्लिकेट बंद करना**: टैब मेनू का `सभी डुप्लिकेट बंद करें` विकल्प अब केवल मौजूदा टैब के डुप्लिकेट नहीं, बल्कि कार्यस्थान में हर डुप्लिकेट पथ बंद करता है;
- **राइट-क्लिक से चयन हटाना**: नेविगेटर की खाली पृष्ठभूमि पर राइट-क्लिक करने से पृष्ठभूमि मेनू खुलने से पहले मौजूदा चयन हट जाता है;
- **होम पेज की क्रियाएँ**: किसी क्रिया पर क्लिक करने के बाद होम पेज के संदर्भ मेनू बंद हो जाते हैं, `नए टैब में खोलें` नेविगेटर खोलता है और नए टैब को स्क्रॉल करके दृश्य में लाया जाता है;
- **विंडो खींचने का क्षेत्र**: Linux शैली के टाइटल बार में खींचने का क्षेत्र टूलबार बटनों तक फैला है, जिससे विंडो को ले जाना आसान होता है;

![window-drag-region](./public/changelog/assets/2.2.0/window-drag-region.webp)

### UI सुधार

- **सक्रिय पैन संकेतक**: विभाजित दृश्य चालू होने पर स्थिति बार में सक्रिय पैन का अधिक स्पष्ट संकेत;
- **आकार बदलने योग्य जानकारी पैनल**: जानकारी पैनल की चौड़ाई और पूर्वावलोकन व विवरण के बीच का विभाजन खींचकर बदलें;
- **सघन जानकारी पैनल**: जानकारी पैनल में गुणों का अधिक सघन लेआउट;
- **संदर्भ मेनू की क्रियाएँ**: `कार्ड संपादित करें` अब क्रिया बटन के रूप में दिखाई देता है और सभी क्रिया बटन छोटे किए गए हैं;
- **नेविगेटर का रूप**: अनुकूल लेआउट, विभाजित दृश्य में सक्रिय टैब की शैली और कमांड पैलेट के एक्सटेंशन दृश्य का डिज़ाइन बेहतर किया गया है;
- **RTL लेआउट**: दाएँ-से-बाएँ भाषाओं में अधिक साफ संरेखण;

![resizable-info-panel](./public/changelog/assets/2.2.0/resizable-info-panel.webp)

![compact-info-panel](./public/changelog/assets/2.2.0/compact-info-panel.webp)

### बग समाधान

- **टाइप करके खोजना**: गैर-लैटिन कीबोर्ड लेआउट पर त्वरित खोज सक्रिय न होने की समस्या ठीक की गई;
- **डायरेक्ट्री लोड होना**: डायरेक्ट्री पूरी तरह लोड होने के बाद प्रविष्टियों का क्रम बदलने की समस्या ठीक की गई;
- **कस्टम आइकन**: कस्टम आइकन दिखाई देने में होने वाली स्पष्ट देरी दूर की गई;
- **ग्रिड कार्ड**: लोड होते समय ग्रिड लेआउट के कार्ड का आकार बदलने की समस्या ठीक की गई;
- **ग्रिड स्क्रॉलबार**: ग्रिड स्क्रॉलबार के स्थिर हेडर के पीछे छिपने की समस्या ठीक की गई;
- **त्वरित चयन**: त्वरित फ़ाइल चयन के दौरान कभी-कभी फ़ाइल खुल जाने की समस्या ठीक की गई;
- **टर्मिनल शॉर्टकट**: `Alt+T` से चयनित प्रविष्टि की जगह मौजूदा डायरेक्ट्री में टर्मिनल खुलने की समस्या ठीक की गई;
- **फ़ाइलें खोलना**: खुली हुई फ़ाइलें गलत कार्यशील डायरेक्ट्री से शुरू होने की समस्या ठीक की गई;
- **SMB शेयर**: SMB शेयर पर फ़ाइलें न खुलने की समस्या ठीक की गई;
- **WSL पथ**: Windows में WSL होस्ट के UNC पथों का प्रबंधन ठीक किया गया, जिसमें `//wsl.localhost` को वर्चुअल डिस्ट्रो सूची के रूप में संभालना भी शामिल है;
- **डिफ़ॉल्ट फ़ाइल मैनेजर**: यह सेटिंग सीधे इंस्टॉल किए गए Windows संस्करणों में उपलब्ध रहती है; Microsoft Store संस्करण में अब इसे अनुपलब्ध दिखाया जाता है;
- **AppImage (Linux)**: `Could not create default EGL display: EGL_BAD_PARAMETER` त्रुटि ठीक की गई;
- **एक्सटेंशन इंस्टॉल करना (Linux)**: कई dist फ़ाइलों वाले एक्सटेंशन की इंस्टॉलेशन विफल होने की समस्या ठीक की गई;
- **एक्सटेंशन विवरण**: अवलोकन पेज की संरेखण शैली ठीक की गई;
- **डिवाइस सक्रिय होना**: डिवाइस के स्लीप से जागने के बाद ऐप के लोडिंग स्थिति में अटकने की समस्या ठीक की गई;
- **अपडेट सूचनाएँ**: अप्रकाशित वर्ज़न के लिए अपडेट सूचनाएँ दिखाई देने की समस्या ठीक की गई;
- **RTL**: दाएँ-से-बाएँ लेआउट की समस्याएँ ठीक की गईं;
- **अनुवाद**: गायब और गलत अनुवाद टेक्स्ट ठीक किए गए;

---

## [2.1.0] - मई 2026

**सारांश:** नेविगेटर के प्रदर्शन में सुधार, बनाए गए थंबनेल, एक्सटेंशन थीम, प्रिंटिंग, फ़ाइल पूर्वावलोकन, नए शॉर्टकट, पता संपादक में सुधार, स्थिति केंद्र का नया डिज़ाइन और टैब व नेविगेशन में सुधार।

- [नई सुविधाएँ](#नई-सुविधाएँ)
  - [प्रिंटिंग](#प्रिंटिंग)
  - [टैब पर फ़ाइल ड्रॉप](#टैब-पर-फ़ाइल-ड्रॉप)
  - [जानकारी पैनल में फ़ाइल पूर्वावलोकन](#जानकारी-पैनल-में-फ़ाइल-पूर्वावलोकन)
  - [नेविगेटर के लिस्ट कॉलम](#नेविगेटर-के-लिस्ट-कॉलम)
- [एक्सटेंशन](#एक्सटेंशन)
  - [एक्सटेंशन से ऐप थीम](#एक्सटेंशन-से-ऐप-थीम)
  - [एक्सटेंशन से आइकन थीम](#एक्सटेंशन-से-आइकन-थीम)
- [नई सेटिंग्स](#नई-सेटिंग्स)
- [नए शॉर्टकट](#नए-शॉर्टकट)
- [UX सुधार](#ux-सुधार)
  - [बड़ी डायरेक्ट्री का प्रदर्शन](#बड़ी-डायरेक्ट्री-का-प्रदर्शन)
  - [त्वरित खोज](#त्वरित-खोज)
  - [एड्रेस एडिटर](#एड्रेस-एडिटर)
  - [स्टेटस सेंटर](#स्टेटस-सेंटर)
  - [नेविगेशन और टैब](#नेविगेशन-और-टैब)
  - [शॉर्टकट प्रबंधन](#शॉर्टकट-प्रबंधन)
- [UI सुधार](#ui-सुधार)
- [बग समाधान](#बग-समाधान)

### नई सुविधाएँ

#### प्रिंटिंग

संदर्भ मेनू, क्रिया मेनू या `Ctrl+O` का उपयोग करके चयनित फ़ाइलें सीधे नेविगेटर से प्रिंट करें।

- **समर्थित प्रारूप**: चित्र, PDF और टेक्स्ट प्रारूप;
- **तुरंत बंद करना**: `Escape` से प्रिंट दृश्य बंद करें;

![printing](./public/changelog/assets/2.1.0/printing.webp)

#### टैब पर फ़ाइल ड्रॉप

फ़ाइलों या डायरेक्ट्री को किसी टैब पर खींचकर उस टैब की डायरेक्ट्री में ले जाएँ या कॉपी करें।

- **लक्ष्य टैब**: नेविगेटर में फ़ाइलें खींचते समय टैब उन्हें छोड़ने के लक्ष्य बन जाते हैं;
- **होवर से सक्रिय करना**: फ़ाइल खींचते समय किसी टैब पर कर्सर रोकने से छोड़ने से पहले उस टैब पर जाया जा सकता है;
- **विभाजित टैब**: डायरेक्ट्री टैब समूह विभाजित दृश्य की टैब संरचना बनाए रखते हुए सामान्य ड्रॉप व्यवहार जारी रखते हैं;

![file-drop-to-tabs](./public/changelog/assets/2.1.0/file-drop-to-tabs.webp)

#### जानकारी पैनल में फ़ाइल पूर्वावलोकन

जानकारी पैनल अब केवल चित्रों और वीडियो का ही नहीं, बल्कि Quick View में समर्थित सभी फ़ाइल प्रकारों का पूर्वावलोकन दिखा सकता है।

- **मीडिया पूर्वावलोकन**: चित्रों के लिए बनाए गए थंबनेल इस्तेमाल होते हैं, वीडियो और ऑडियो में मूल नियंत्रण मिलते हैं और PDF इसी पैनल में दिखाई देते हैं;
- **टेक्स्ट पूर्वावलोकन**: टेक्स्ट फ़ाइलों का डिकोड किया गया सघन पूर्वावलोकन सुरक्षित आकार सीमा के साथ दिखाया जाता है;
- **वैकल्पिक प्रदर्शन**: असमर्थित फ़ाइलों और फ़ोल्डरों के लिए सामान्य आइकन दिखाए जाते हैं;

![info-panel-file-preview](./public/changelog/assets/2.1.0/info-panel-file-preview.webp)

#### नेविगेटर के लिस्ट कॉलम

लिस्ट व्यू में अब अधिक वैकल्पिक कॉलम और मेटाडेटा को वहीं प्रबंधित करने की बेहतर सुविधा है।

- **निर्माण तिथि कॉलम**: निर्माण तिथि दिखाएँ और उसके अनुसार क्रमबद्ध करें;
- **टैग कॉलम**: लिस्ट व्यू में सीधे टैग देखें और इसी कॉलम से टैग जोड़ें, हटाएँ या संपादित करें;

![navigator-list-columns](./public/changelog/assets/2.1.0/navigator-list-columns.webp)

### एक्सटेंशन

#### एक्सटेंशन से ऐप थीम

एक्सटेंशन अब ऐप के लिए संपूर्ण रंग थीम उपलब्ध करा सकते हैं। इंस्टॉल किए गए थीम एक्सटेंशन थीम चयनकर्ता में दिखाई देते हैं।

#### एक्सटेंशन से आइकन थीम

एक्सटेंशन अब फ़ोल्डरों और फ़ाइलों के लिए नेविगेटर आइकन थीम उपलब्ध करा सकते हैं।

- **अलग चयन**: `सेटिंग्स > इंटरफ़ेस रूप > आइकन थीम` में फ़ोल्डर और फ़ाइल आइकन थीम अलग-अलग चुनें;
- **अंतर्निहित और एक्सटेंशन थीम**: अंतर्निहित डिफ़ॉल्ट या सिस्टम आइकन थीम अथवा किसी सक्रिय एक्सटेंशन की थीम इस्तेमाल करें;
- **थीम मिलान**: एक्सटेंशन की थीम फ़ाइल एक्सटेंशन, फ़ाइल नाम, फ़ोल्डर नाम और फ़ोल्डर की विस्तृत स्थिति के आधार पर आइकन तय कर सकती है;

### नई सेटिंग्स

- **सक्रिय टैब का टेक्स्ट मोटा करें**: सक्रिय टैब का शीर्षक मोटे अक्षरों में दिखाएँ (`सेटिंग्स > टैब > टैब का रूप > सक्रिय टैब का टेक्स्ट मोटा करें`);

![bold-active-tab-text-setting](./public/changelog/assets/2.1.0/bold-active-tab-text-setting.webp)

### नए शॉर्टकट

- **विभाजित दृश्य चालू या बंद करें** (`Ctrl+S`): नेविगेटर में विभाजित दृश्य दिखाएँ या छिपाएँ;
- **बंद टैब बहाल करें** (`Ctrl+Shift+T`): सबसे हाल में बंद किया गया टैब समूह बहाल करें;
- **फ़ाइल / डायरेक्ट्री बनाएँ** (`Ctrl+Shift+M` / `Ctrl+Shift+N`): वर्तमान डायरेक्ट्री में नई फ़ाइल या डायरेक्ट्री बनाएँ;
- **चयनित फ़ाइल प्रिंट करें** (`Ctrl+O`): चयनित फ़ाइल प्रिंट करें;
- **कॉपी किया गया पथ खोलें** (`Ctrl+Shift+V`): क्लिपबोर्ड में मौजूद मान्य पथ खोलें;
- **पेज बदलें** (`Alt+1` - `Alt+5`): होम, नेविगेटर, डैशबोर्ड, सेटिंग्स और एक्सटेंशन पेज के बीच जाएँ;
- **डायरेक्ट्री इतिहास में जाएँ** (`Alt+Left` / `Alt+Right`): नेविगेटर इतिहास में पीछे या आगे जाएँ;
- **मूल डायरेक्ट्री पर जाएँ** (`Alt+Up`): एक स्तर ऊपर मूल डायरेक्ट्री पर जाएँ;
- **माउस इतिहास बटन** (`Mouse Button 4` / `Mouse Button 5`): माउस के साइड बटन से पीछे या आगे जाएँ;

![create-file-directory-shortcuts](./public/changelog/assets/2.1.0/create-file-directory-shortcuts.webp)

![navigator-shortcuts](./public/changelog/assets/2.1.0/navigator-shortcuts.webp)

### UX सुधार

#### बड़ी डायरेक्ट्री का प्रदर्शन

नेविगेशन, त्वरित खोज और बहुत अधिक मीडिया वाले फ़ोल्डर अब तेजी से प्रतिक्रिया देते हैं और कम मेमोरी का उपयोग करते हैं।

- **बनाए गए थंबनेल**: हर फ़ाइल कार्ड में पूरा मीडिया लोड करने के बजाय चित्रों और वीडियो के छोटे थंबनेल बनाए जाते हैं;
- **क्रमिक चित्र लोडिंग**: अंतिम थंबनेल तैयार होने तक ग्रिड के चित्र कार्ड कम रिज़ॉल्यूशन वाला धुँधला थंबनेल दिखा सकते हैं;
- **थंबनेल बनाना रद्द करना**: फ़ोल्डर या दिखाई दे रही प्रविष्टियाँ बदलने पर थंबनेल बनाना रद्द किया जा सकता है;
- **रेंडरिंग प्रदर्शन**: बड़ी डायरेक्ट्री की प्रविष्टियाँ अधिक कुशलता से रेंडर होती हैं और Quick View वर्चुअल सूची के साथ बनाए गए थंबनेल इस्तेमाल करता है;

![low-res-image-thumbnail-preview](./public/changelog/assets/2.1.0/low-res-image-thumbnail-preview.webp)

#### त्वरित खोज

त्वरित खोज में अब दो मोड हैं: निष्क्रिय और सक्रिय:

- **निष्क्रिय मोड**: टाइप करना शुरू करते ही अपने आप सक्रिय होता है। यह खोज बॉक्स पर फ़ोकस किए बिना प्रविष्टियाँ फ़िल्टर करता है और नेविगेशन को नहीं रोकता;
- **सक्रिय मोड**: `Ctrl+F` से सक्रिय होता है। यह खोज बॉक्स पर फ़ोकस करके नेविगेशन रोकता है, लेकिन दर्ज की गई खोज पर अधिक सटीक नियंत्रण देता है;

अन्य परिवर्तन:

- **फ़िल्टर करने के लिए टाइप करें**: अक्षर या अंक टाइप करने से अब सक्रिय पैन में हमेशा त्वरित खोज का निष्क्रिय मोड शुरू होता है;
- **कीबोर्ड नेविगेशन**: पहला मिलान आइटम स्वतः चयनित होता है;
- **पॉपओवर डिज़ाइन**: त्वरित खोज का पॉपओवर अधिक सघन है और डायरेक्ट्री के आइटम नहीं ढकता;

![quick-search](./public/changelog/assets/2.1.0/quick-search.webp)

#### एड्रेस एडिटर

पता संपादक का उपयोग अब विभिन्न पथ खोलने वाले व्यापक साधन के रूप में किया जा सकता है।

- **फ़ाइलें और डायरेक्ट्री**: पता संपादक से डायरेक्ट्री के साथ फ़ाइलें भी खोलें;
- **अक्सर इस्तेमाल किए गए पथ**: अक्सर इस्तेमाल होने वाले पथ तेजी से खोलने के लिए बने मोड पर जाएँ;
- **सुझाव**: डायरेक्ट्री प्रविष्टियाँ, सटीक मिलान, हाल के पथ, टैग किए गए आइटम, उपयोगकर्ता फ़ोल्डर और सिस्टम ड्राइव देखें;
- **कीबोर्ड क्रियाएँ**: संपादक से पीछे, आगे या ऊपर जाएँ और किसी प्रविष्टि को उसकी मूल डायरेक्ट्री में दिखाएँ;

![address-editor](./public/changelog/assets/2.1.0/address-editor.webp)

#### स्टेटस सेंटर

स्थिति केंद्र अब स्पष्ट क्रिया समूहों वाला सघन टूलबार विजेट है।

- **सक्रिय क्रियाओं की संख्या**: टूलबार बटन फैलकर सक्रिय क्रियाओं की संख्या दिखाने वाला कैप्सूल बन जाता है;
- **क्रिया समूह**: सक्रिय और पूरी हो चुकी क्रियाएँ अलग दिखाई देती हैं; पूरी हुई क्रियाएँ समेटे जा सकने वाले अनुभाग में रहती हैं;
- **सभी रद्द करें**: अनुभाग हेडर से सभी सक्रिय क्रियाएँ एक साथ रद्द करें;
- **कार्य कार्ड**: क्रिया कार्ड `कॉपी | सफल` या `आर्काइव | त्रुटि` जैसे अधिक स्पष्ट प्रकार और स्थिति लेबल दिखाते हैं;
- **क्लिपबोर्ड बहाली**: पेस्ट कार्य कतार में लगते ही क्लिपबोर्ड साफ हो जाता है और कार्य विफल होने पर उसकी सामग्री बहाल कर दी जाती है;

![status-center](./public/changelog/assets/2.1.0/status-center.webp)

#### नेविगेशन और टैब

नेविगेटर में आवागमन और टैब का व्यवहार अब अधिक पूर्वानुमेय है।

- **साइडबार ड्राइव**: नेविगेशन साइडबार में किसी ड्राइव पर क्लिक करने से वह मौजूदा टैब में खुलती है;
- **मौजूदा डायरेक्ट्री**: मौजूदा पते का अंतिम भाग अधिक स्पष्ट दिखता है और उस पर राइट-क्लिक करने से उसका संदर्भ मेनू खुलता है;
- **बंद टैब**: बहाल किए गए टैब अपनी पिछली जगह पर लौटते हैं, बदले हुए पथ बनाए रखते हैं और हटाए गए पथों को होम पेज पर ले जाते हैं;
- **अनुकूल लेआउट**: टूलबार के नेविगेशन बटन पहले सिमटते हैं, बहुत संकरे पैन में विभाजित दृश्य के पता बार दूसरी पंक्ति में चले जाते हैं और सघन टैब की ऊँचाई एकसमान रहती है;

![nav-sidebar-drive-current-tab](./public/changelog/assets/2.1.0/nav-sidebar-drive-current-tab.webp)

![current-directory-address-bar](./public/changelog/assets/2.1.0/current-directory-address-bar.webp)

#### शॉर्टकट प्रबंधन

शॉर्टकट संपादक अब टकराव और अनुकूलन को अधिक स्पष्ट ढंग से संभालता है।

- **एक से अधिक बाइंडिंग**: एक क्रिया को कई शॉर्टकट सौंपें;
- **बिना असाइन किए शॉर्टकट**: शॉर्टकट से क्रिया का असाइनमेंट हटाएँ;
- **टकराने वाले शॉर्टकट को बदलना**: टकराव संदेश से ही मौजूदा शॉर्टकट बदलें;
- **शॉर्टकट सूची मेनू**: शॉर्टकट सूची के संदर्भ मेनू से शॉर्टकट प्रबंधित करें;

![shortcut-editor](./public/changelog/assets/2.1.0/shortcut-editor.webp)

#### ड्रैग-एंड-ड्रॉप

ऐप बदलते समय भी फ़ाइलों को बाहर खींचने की क्रिया जारी रह सकती है। अब फ़ाइलें `Alt+Tab` से दूसरे ऐप में ले जाई जा सकती हैं; इसके लिए कर्सर को विंडो से बाहर ले जाना जरूरी नहीं है;

### UI सुधार

- **चयन रिंग**: नेविगेटर की चयन रिंग की अपारदर्शिता, ऑफ़सेट, पैन हेडर की शैली और कीबोर्ड फ़ोकस व्यवहार में सुधार;
- **टैब बार**: टैब बार की शैली और सक्रिय टैब की पठनीयता में सुधार;
- **थीम चयन**: थीम चयन डिज़ाइन में सुधार;
- **त्वरित पहुँच**: त्वरित पहुँच पैनल की शैली बेहतर की गई;
- **आरंभिक स्क्रीन**: ऐप शुरू होते समय दिखाई देने वाली आरंभिक स्क्रीन जोड़ी गई;
- **पॉपओवर की दृश्यता**: अर्धपारदर्शी पॉपओवर तत्व अधिक स्पष्ट किए गए;
- **टूलटिप**: टूलबार के अधिक बटनों में टूलटिप जोड़े गए;
- **अनुवाद**: जापानी और वियतनामी अनुवाद बेहतर किए गए और लोकेल संरचना व्यवस्थित की गई;

![selection-ring](./public/changelog/assets/2.1.0/selection-ring.webp)

![tab-bar-styles](./public/changelog/assets/2.1.0/tab-bar-styles.webp)

![narrow-window-layout](./public/changelog/assets/2.1.0/narrow-window-layout.webp)

### बग समाधान

- **मैप की गई ड्राइव**: मैप की गई नेटवर्क ड्राइव से फ़ाइलें बाहर खींचकर न ले जा पाने की समस्या ठीक की गई;
- **कीबोर्ड स्क्रॉलिंग**: पहली पंक्ति के स्थिर हेडर के पीछे छिपने की समस्या ठीक की गई;
- **स्टार्टअप रुकना**: स्टार्टअप और अपडेट जाँच के दौरान धीमी समकालिक सिस्टम कॉल के कारण Windows में ऐप के कई मिनट तक रुकने की दुर्लभ समस्या ठीक की गई;
- **आर्काइव निकालना**: आर्काइव निकालते समय Unix फ़ाइल मोड सुरक्षित रखे गए;
- **एक्सटेंशन HTTP**: स्थायी non-2xx प्रतिक्रियाओं का प्रबंधन बहाल किया गया और दोबारा प्रयास के इंतजार को रद्द करने योग्य बनाया गया;
- **कमांड पैलेट**: शॉर्टकट अनुकूलित होने पर कमांड पैलेट का टूलबार बटन काम न करने की समस्या ठीक की गई;
- **ग्रिड में सीमा चयन**: ग्रिड व्यू में तय सीमा के बाहर की प्रविष्टियाँ चयनित होने की समस्या ठीक की गई;
- **संदर्भ मेनू**: किसी क्रिया पर क्लिक करने के बाद चयनित आइटम और मौजूदा डायरेक्ट्री के संदर्भ मेनू खुले रहने की समस्या ठीक की गई;
- **शॉर्टकट पंजीकरण**: विंडो दोबारा लोड होने के बाद शॉर्टकट पंजीकरण में आने वाली त्रुटियाँ ठीक की गईं;
- **थीम लागू होना**: चयनित थीम सभी विंडो में लागू न होने की समस्या ठीक की गई;
- **macOS में स्थानांतरण**: macOS में अलग-अलग वॉल्यूम के बीच स्थानांतरण ठीक किया गया और ऐप बंडल को लक्ष्य बनाया जा सकता है;
- **डिफ़ॉल्ट फ़ाइल मैनेजर**: सुविधा चालू न हो पाने या पुराने सिस्टम मान बहाल करने की स्थिति में Windows डिफ़ॉल्ट फ़ाइल मैनेजर की रजिस्ट्री बहाली अधिक सुरक्षित बनाई गई;

![keyboard-scroll-floating-header](./public/changelog/assets/2.1.0/keyboard-scroll-floating-header.webp)

---
## [2.0.0-beta.3] - April 2026

**सारांश:** मार्केटप्लेस के साथ एक्सटेंशन सिस्टम, LAN फ़ाइल शेयरिंग, त्वरित एक्सेस मेनू, ज़िप आर्काइव, WSL ड्राइव, टैग संपादन, उन्नत क्विक व्यू और खोज, विज़ुअल इफ़ेक्ट्स सुधार, और कई UX तथा स्थिरता सुधार।

### नई सुविधाएँ

#### एक्सटेंशन सिस्टम

ओपन मार्केटप्लेस के साथ पूर्ण एक्सटेंशन सिस्टम।

- **मार्केटप्लेस**: मार्केटप्लेस से एक्सटेंशन ब्राउज़ करें, इंस्टॉल करें और प्रबंधित करें;
- **लोकल इंस्टॉलेशन**: आप लोकल फ़ोल्डर से एक्सटेंशन इंस्टॉल कर सकते हैं;
- **कमांड पैलेट**: ऐप और एक्सटेंशन कमांड को सक्रिय करने का नया तरीका;
- **क्षमताएँ**: एक्सटेंशन लोकल और ग्लोबल शॉर्टकट, कॉन्टेक्स्ट मेनू आइटम, सेटिंग्स, पूरे पेज, और कमांड रजिस्टर कर सकते हैं;
- **वर्ज़निंग**: आप एक्सटेंशन के विभिन्न वर्ज़न इंस्टॉल कर सकते हैं और ऑटो अपडेट सक्षम कर सकते हैं;
- **स्थानीयकरण**: एक्सटेंशन विभिन्न भाषाओं के लिए अनुवाद प्रदान कर सकते हैं;
- **बाइनरी प्रबंधन**: एक्सटेंशन बाइनरी (ffmpeg, deno, node, yt-dlp, 7z, और कोई अन्य मौजूदा बाइनरी) उपयोग कर सकते हैं;
- **सैंडबॉक्स्ड एक्सीक्यूशन**: एक्सटेंशन विस्तृत अनुमतियों के साथ पृथक ESM सैंडबॉक्स में चलते हैं;

#### डिफ़ॉल्ट फ़ाइल मैनेजर

अब आप Windows पर SFM को डिफ़ॉल्ट फ़ाइल मैनेजर बना सकते हैं (`सेटिंग्स > प्रयोगात्मक`)। जब यह सेटिंग सक्षम होती है, तो अधिकांश सिस्टम फ़ाइल क्रियाएँ SFM पर रीडायरेक्ट होंगी:

- File Explorer ऐप आइकन;
- `Ctrl+E` शॉर्टकट;
- फ़ोल्डर में फ़ाइल दिखाएँ;
- डाउनलोड दिखाएँ (जब आप ब्राउज़र में फ़ाइल डाउनलोड करते हैं);
- टर्मिनल कमांड: "start {path}", "code {path}", आदि।
- और भी बहुत कुछ;

"Recycle Bin", "Control panel" जैसे नेटिव सिस्टम व्यू, और ऐसे गहराई से एकीकृत प्रोग्राम नेटिव File Explorer को वापस सौंप दिए जाते हैं।

#### LAN शेयरिंग

ऐप से सीधे अपने लोकल नेटवर्क पर फ़ाइलें और डायरेक्ट्री शेयर और स्ट्रीम करें।

नेविगेटर में टूलबार बटन से या किसी भी फ़ाइल या डायरेक्ट्री पर कॉन्टेक्स्ट मेनू से LAN शेयरिंग एक्सेस करें। जब कोई शेयर सक्रिय होता है, तो QR कोड और शेयर करने योग्य URL प्रदर्शित होते हैं। दो मोड उपलब्ध हैं:

- **स्ट्रीम**: वेब ब्राउज़र के माध्यम से आपके नेटवर्क पर किसी भी डिवाइस पर फ़ाइलें और डायरेक्ट्री स्ट्रीम करें;
- **FTP**: अन्य ऐप्स से सीधे एक्सेस के लिए FTP पर फ़ाइलें शेयर करें। आप अन्य डिवाइस से कंप्यूटर पर और कंप्यूटर से फ़ाइलें डाउनलोड और अपलोड दोनों कर सकते हैं;

#### त्वरित एक्सेस मेनू

साइडबार में "डैशबोर्ड" बटन अब त्वरित एक्सेस मेनू के रूप में काम करता है। इसके ऊपर होवर करने पर आपके पसंदीदा और टैग किए गए आइटम दिखाने वाला एक पैनल खुलता है।

पैनल में सभी आइटम वास्तविक डायरेक्ट्री एंट्री हैं - आप आइटम को अंदर और बाहर ड्रैग एंड ड्रॉप कर सकते हैं, राइट क्लिक से कॉन्टेक्स्ट मेनू खोल सकते हैं, और कोई भी मानक फ़ाइल ऑपरेशन कर सकते हैं।

`सेटिंग्स > UI दिखावट > होवर पर त्वरित एक्सेस पैनल खोलें` में अक्षम किया जा सकता है।

#### ज़िप आर्काइव

फ़ाइल ब्राउज़र एक्शन मेनू से सीधे ज़िप आर्काइव कंप्रेस और एक्सट्रैक्ट करें:

- **एक्सट्रैक्ट**: एक `.zip` फ़ाइल को वर्तमान डायरेक्ट्री या नामित फ़ोल्डर में एक्सट्रैक्ट करें;
- **कंप्रेस**: चयनित फ़ाइलों और डायरेक्ट्री को एक `.zip` आर्काइव में कंप्रेस करें;

#### WSL ड्राइव पहचान

Windows पर, ऐप अब स्वचालित रूप से इंस्टॉल किए गए WSL डिस्ट्रीब्यूशन का पता लगाता है और नेविगेटर में उनके ड्राइव प्रदर्शित करता है, जिससे आप WSL फ़ाइल सिस्टम को मूल रूप से ब्राउज़ कर सकते हैं।

#### टैग संपादन

अब आप टैग नाम और रंग संपादित कर सकते हैं। टैग का नाम बदलने, उनका रंग बदलने, या उन्हें हटाने के लिए किसी भी फ़ाइल या डायरेक्ट्री पर टैग चयनकर्ता खोलें।

#### इन-ऐप अपडेट

अब आप ऐप छोड़े बिना सीधे अपडेट सूचना से अपडेट डाउनलोड और इंस्टॉल कर सकते हैं।

#### पथ कॉपी करें

फ़ाइल और डायरेक्ट्री कॉन्टेक्स्ट मेनू में "पथ कॉपी करें" विकल्प जोड़ा गया।

#### डुप्लिकेट टैब बंद करें

टैब बार से डुप्लिकेट टैब बंद करने की क्षमता जोड़ी गई, जो एक ही डायरेक्ट्री की ओर इंगित करने वाले सभी टैब हटा देती है।

#### होम और डैशबोर्ड कॉन्टेक्स्ट मेनू

होम पेज और डैशबोर्ड पर आइटम में अब पूर्ण कॉन्टेक्स्ट मेनू हैं, जो नेविगेटर में उपलब्ध कार्यक्षमता से मेल खाते हैं।

### नई सेटिंग्स

- **होम मीडिया बैनर दिखाएँ**: होम पेज मीडिया बैनर दिखाएँ या छिपाएँ (`सेटिंग्स > UI दिखावट > होम पेज मीडिया बैनर`);
- **टूलटिप विलंब**: टूलटिप प्रकट होने से पहले का विलंब कॉन्फ़िगर करें (`सेटिंग्स > UI दिखावट > टूलटिप्स`);
- **सापेक्ष समय**: हाल के टाइमस्टैम्प सापेक्ष प्रारूप में प्रदर्शित करें, जैसे "5 मिनट पहले" (`सेटिंग्स > सामान्य > दिनांक / समय`);
- **दिनांक और समय प्रारूप**: माह प्रारूप, क्षेत्रीय प्रारूप, 12-घंटे की घड़ी, सेकंड, और मिलीसेकंड कॉन्फ़िगर करें (`सेटिंग्स > सामान्य > दिनांक / समय`);
- **डायलॉग बैकड्रॉप ब्लर**: डायलॉग बैकड्रॉप के लिए ब्लर तीव्रता सेट करें (`सेटिंग्स > UI दिखावट > स्टाइल सेटिंग्स`);
- **ब्राइटनेस और कॉन्ट्रास्ट फ़िल्टर**: ऐप UI के लिए ब्राइटनेस और कॉन्ट्रास्ट स्टाइल फ़िल्टर समायोजित करें (`सेटिंग्स > UI दिखावट > स्टाइल सेटिंग्स`);
- **ओवरले मीडिया ब्राइटनेस**: विज़ुअल इफ़ेक्ट्स ओवरले मीडिया की ब्राइटनेस समायोजित करें (`सेटिंग्स > UI दिखावट > विज़ुअल इफ़ेक्ट्स`);
- **विज़ुअल इफ़ेक्ट्स मिक्स ब्लेंड मोड**: विज़ुअल इफ़ेक्ट्स के लिए मिक्स ब्लेंड मोड समायोजित करें, जिससे आप चुन सकते हैं कि बैकग्राउंड मीडिया ऐप UI के साथ कैसे मिश्रित होता है (`सेटिंग्स > UI दिखावट > विज़ुअल इफ़ेक्ट्स`);
- **बैकग्राउंड वीडियो रोकें**: जब ऐप निष्क्रिय या मिनिमाइज़ हो तो होम बैनर और बैकग्राउंड वीडियो रोकें (`सेटिंग्स > UI दिखावट > विज़ुअल इफ़ेक्ट्स`);
- **डिफ़ॉल्ट फ़ाइल मैनेजर**: Windows पर Sigma File Manager को डिफ़ॉल्ट फ़ाइल एक्सप्लोरर के रूप में सेट करें (`सेटिंग्स > प्रयोगात्मक`);
- **सिस्टम लॉगिन पर लॉन्च**: जब आप अपने सिस्टम में लॉगिन करें तो ऐप स्वचालित रूप से लॉन्च करें (`सेटिंग्स > सामान्य > स्टार्टअप व्यवहार`);

### नए शॉर्टकट

- **वर्तमान डायरेक्ट्री पथ कॉपी करें** (`Ctrl+Shift+C`): वर्तमान डायरेक्ट्री पथ को क्लिपबोर्ड पर कॉपी करें;
- **वर्तमान डायरेक्ट्री रीलोड करें** (`F5`): नेविगेटर फ़ाइल सूची रीफ़्रेश करें;
- **ज़ूम इन / आउट** (`Ctrl+=` / `Ctrl+-`): UI ज़ूम बढ़ाएँ या घटाएँ;
- **फ़ुलस्क्रीन** (`F11`): फ़ुल स्क्रीन मोड टॉगल करें;

### नई भाषाएँ

- **हिन्दी**;
- **उर्दू**;

### UX सुधार

#### क्विक व्यू सुधार

- **मीडिया नेविगेशन**: क्विक व्यू बंद किए बिना वर्तमान डायरेक्ट्री में फ़ाइलों के बीच नेविगेट करें;
- **टेक्स्ट फ़ाइल प्रीव्यू**: उचित एन्कोडिंग पहचान, इनलाइन संपादन, और पार्स किए गए markdown रेंडरिंग के साथ बेहतर टेक्स्ट फ़ाइल प्रीव्यू;

#### त्वरित खोज सुधार

- **सभी गुण**: किसी भी फ़ाइल गुण से खोजें - नाम, आकार, आइटम गणना, संशोधित, बनाया गया, एक्सेस किया गया, पथ, या MIME प्रकार (जैसे `modified: today`, `mime: image`);
- **आकार सीमाएँ**: तुलना और सीमाओं का उपयोग करके आकार से फ़िल्टर करें (जैसे `size: >=2mb`, `size: 1mb..10mb`);

#### फ़ाइल ऑपरेशन

- **विवाद समाधान सुरक्षा**: आकस्मिक डेटा हानि को रोकने के लिए विवाद समाधान मोडल में फ़ाइल सुरक्षा में सुधार;
- **एकल-उपयोग पेस्ट**: कॉपी किए गए आइटम केवल एक बार पेस्ट किए जा सकते हैं, आकस्मिक डुप्लिकेट पेस्ट को रोकते हैं;
- **टेक्स्ट कॉपी करें**: जब कोई फ़ाइल चयनित न हो तो `Ctrl+C` से UI टेक्स्ट कॉपी करने की अनुमति दें;

#### विज़ुअल इफ़ेक्ट्स

- **बैकग्राउंड मैनेजर**: केंद्रीकृत बैकग्राउंड कस्टमाइज़ेशन के लिए सेटिंग्स पेज में बैकग्राउंड मैनेजर जोड़ा गया;
- **बैकग्राउंड इफ़ेक्ट्स रीसेट**: बैकग्राउंड इफ़ेक्ट्स सेटिंग्स में रीसेट बटन जोड़ा गया;

#### अन्य

- **ऐप आकार कमी**: उच्च-रिज़ॉल्यूशन बिल्ट-इन बैकग्राउंड को हटाकर और मीडिया बैनर संपादक में कंप्रेस्ड प्रीव्यू का उपयोग करके ऐप बंडल आकार कम किया गया;
- **ग्लोबल सर्च**: खाली स्थिति में "सेटिंग्स दिखाएँ" बटन प्रदर्शित करें और डिफ़ॉल्ट खोज गहराई बढ़ाई;
- **Windows शॉर्टकट**: `.lnk` फ़ाइलें अब बाहरी रूप से लॉन्च करने के बजाय नेविगेटर में अपना लक्ष्य खोलती हैं;
- **डैशबोर्ड**: टैग किए गए अनुभाग लेआउट में सुधार;
- **एड्रेस बार कॉन्टेक्स्ट मेनू**: एड्रेस बार आइटम में कॉन्टेक्स्ट मेनू जोड़ा गया;
- **नेविगेटर कॉन्टेक्स्ट मेनू**: नेविगेटर में खाली क्षेत्र पर क्लिक करने पर कॉन्टेक्स्ट मेनू दिखाएँ;
- **नए टैब में खोलें**: मिडिल माउस क्लिक से डायरेक्ट्री को नए टैब में खोलें;
- **टैब स्क्रॉल**: नए जोड़े गए टैब को स्वचालित रूप से दृश्य में स्क्रॉल करें;
- **मेनू फ़ोकस**: बाहर क्लिक करके बंद करने पर मेनू अब अपने ट्रिगर बटन पर फ़ोकस वापस नहीं लौटाते;
- **खोज बंद करें**: `Escape` से ग्लोबल सर्च बंद करें;
- **तेज़ लॉन्च**: Rust में सेटिंग्स प्रीलोडिंग करके ऐप लॉन्च गति में मामूली सुधार;
- **उपयोगकर्ता डायरेक्ट्री**: होम पेज पर उपयोगकर्ता डायरेक्ट्री जोड़ने और हटाने की क्षमता जोड़ी गई;
- **सूची सीमाएँ**: प्रदर्शन में सुधार के लिए बार-बार उपयोग और इतिहास सूची प्रविष्टियों की सीमा कम की गई;

### UI सुधार

- **टूलबार आइकन**: ऐप में टूलबार आइकन रंगों को एकीकृत किया;
- **कार्ड एनिमेशन**: कार्ड में स्टैगर और फ़ेड-इन इफ़ेक्ट जोड़े;
- **लाइट थीम**: लाइट थीम रंगों और कॉन्ट्रास्ट में सुधार;
- **लॉन्च स्थिरता**: झिलमिलाहट कम करने के लिए ऐप लॉन्च के दौरान विज़ुअल स्थिरता में सुधार;
- **सूचनाएँ**: बेहतर एकरूपता के लिए सूचना डिज़ाइन में सुधार;
- **टैब ऑटो-स्क्रॉल**: नेविगेटर पेज खोलते समय चयनित टैब को ऑटो स्क्रॉल करें;
- **रूट पथ लेबल**: टैब और जानकारी पैनल में रूट पथ लेबल सामान्यीकृत किए;
- **अनुवाद**: ऐप में अनुवादों में सुधार;

### बग फ़िक्स

- कई आइटम कॉपी या मूव करने पर UI फ़्रीज़ होने की समस्या ठीक की; स्टेटस सेंटर में फ़ाइल ऑपरेशन प्रगति जोड़ी;
- कई आइटम हटाने पर UI फ़्रीज़ होने की समस्या ठीक की; स्टेटस सेंटर में हटाने की प्रगति जोड़ी;
- ग्रिड लेआउट में कॉन्टेक्स्ट मेनू न खुलने की समस्या ठीक की जब किसी अन्य आइटम का मेनू पहले से खुला हो;
- वर्तमान डायरेक्ट्री के लिए जानकारी पैनल में सभी जानकारी न दिखने की समस्या ठीक की;
- ऐप शॉर्टकट मुख्य विंडो के बजाय क्विक व्यू विंडो पर रजिस्टर होने की समस्या ठीक की;
- वेब ब्राउज़र से ड्रैग की गई फ़ाइलें हैंडल न होने की समस्या ठीक की;
- बाहरी URL ड्रॉप से फ़ाइलनाम में वैध सेगमेंट न रखने की समस्या ठीक की;
- होम बैनर ड्रैग करने योग्य होने की समस्या ठीक की;
- सिस्टम आइकन कैश फ़ाइल पथ के अनुसार कुंजीबद्ध न होने की समस्या ठीक की, जिससे गलत आइकन दिखते थे;
- नेविगेटर में दुर्गम Windows रूट एंट्री दिखने की समस्या ठीक की;
- कुछ कीबोर्ड लेआउट पर कस्टम शॉर्टकट अज्ञात होने की समस्या ठीक की;
- Linux पर SSHFS कनेक्शन ठीक किए;
- ब्रेडक्रम्ब क्लिक पर एड्रेस बार में डुप्लिकेट इतिहास प्रविष्टियाँ बनने की समस्या ठीक की;
- ग्लोबल सर्च परिणाम कीबोर्ड नेविगेशन पर प्रतिक्रिया न देने की समस्या ठीक की;
- ग्लोबल सर्च परिणाम क्लिक पर न खुलने की समस्या ठीक की;
- इंक्रीमेंटल इंडेक्सिंग के बाद ग्लोबल सर्च स्थिति सिंक न होने की समस्या ठीक की;
- कुछ एप्लिकेशन में आउटबाउंड फ़ाइल ड्रैग-एंड-ड्रॉप काम न करने की समस्या ठीक की;
- ऐप में शॉर्टकट बैज डिज़ाइन असंगत होने की समस्या ठीक की;
- संकरे पैन में नेविगेटर कॉलम दृश्यता की समस्या ठीक की;

---

## [2.0.0-beta.2] - February 2026

**सारांश:** ग्लोबल शॉर्टकट, नई सेटिंग्स, नई सुविधाएँ, बेहतर फ़ाइल फ़िल्टरिंग, बेहतर एड्रेस बार, होम बैनर सुधार, और बग फ़िक्स।

### ग्लोबल शॉर्टकट

अब आप कीबोर्ड शॉर्टकट का उपयोग करके ऐप के फ़ोकस में न होने पर भी उसके साथ इंटरैक्ट कर सकते हैं।

जोड़े गए शॉर्टकट:

- `Win+Shift+E` ऐप विंडो दिखाने और फ़ोकस करने के लिए;

### नई सेटिंग्स

अंतिम टैब बंद करने पर क्या होता है यह चुनने के लिए सेटिंग जोड़ी गई।

![अंतिम टैब बंद करने की सेटिंग](./public/changelog/assets/beta-2/setting-close-last-tab.png)

### नई सुविधाएँ

नई प्रारंभिक प्रीव्यू सुविधाएँ जोड़ी गईं:

- नेटवर्क स्थान: आपको नेटवर्क स्थान कनेक्ट करने की अनुमति देता है (SSHFS (SSH) / NFS / SMB / CIFS);
- [Linux] ड्राइव माउंटिंग: आपको स्थानों को अनमाउंट करने की अनुमति देता है;

### फ़ाइल फ़िल्टर

फ़ाइल फ़िल्टर में सुधार किया गया:
- अब जब आप डायरेक्ट्री बदलते हैं, तो यह स्वचालित रूप से साफ़ और बंद हो जाता है;
- "टाइप पर फ़िल्टर" सुविधा पहले वाले के बजाय चयनित पैन में सक्रिय होती है;

### एड्रेस बार

- बेहतर डिज़ाइन और ऑटोकम्प्लीट लॉजिक;
- पथ विभाजक अब ड्रॉपडाउन मेनू हैं जो किसी भी पैरेंट डायरेक्ट्री में त्वरित नेविगेशन प्रदान करते हैं;

![विभाजक मेनू](./public/changelog/assets/beta-2/divider-menus.png)

### होम बैनर / बैकग्राउंड इफ़ेक्ट्स

- बेहतर मीडिया बैनर संपादक डिज़ाइन:
  - मीडिया बैनर विकल्प मेनू अब दृश्य को अवरुद्ध करने से बचने के लिए नीचे की ओर खुलता है;
  - अब आप बैकग्राउंड पोज़ीशन संपादक को बंद करने के लिए बाहर क्लिक कर सकते हैं;
  - URL इनपुट कस्टम बैकग्राउंड के ऊपर ले जाया गया;
- कस्टम इमेज/वीडियो बैकग्राउंड विज़ुअल इफ़ेक्ट्स में उपयोग किए जा सकते हैं;
- कुछ डिफ़ॉल्ट मीडिया बैनर इमेज हटाई गईं;
- नई बैनर इमेज "Exile by Aleksey Hoffman" जोड़ी गई;

### UX सुधार

- ऐप लॉन्च पर पिछली विंडो स्थिति बहाल करता है;
- वर्तमान टैब को अब शॉर्टकट `Ctrl+W` या मिडिल माउस क्लिक से बंद किया जा सकता है;
- ग्रिड लेआउट व्यू में फ़ाइल आइकन का आकार बढ़ाया;

### बग फ़िक्स

- टैब के बीच फ़ाइलें मूव करने पर कभी-कभी गलत स्थान पर मूव होने की समस्या ठीक की;
- नेविगेटर में डायरेक्ट्री के लिए कभी-कभी गलत सिस्टम आइकन दिखने की समस्या ठीक की;
- कई ऐप और ट्रे इंस्टेंस बनने की समस्या ठीक की;
- शेल एक्सटेंशन मेनू समय-समय पर डेटा रीफ़ेच करने की समस्या ठीक की जो सूची को हर बार ऊपर स्क्रॉल करने को मजबूर कर रहा था;

## [2.0.0-beta.1] - February 2026

**सारांश:** प्रमुख उपयोगिता और डिज़ाइन सुधार जिसमें कीबोर्ड नेविगेशन, नए शॉर्टकट, टर्मिनल में खोलें, डायरेक्ट्री ऑटो-रीफ़्रेश, ड्रैग एंड ड्रॉप, और बेहतर खोज और सूची व्यू शामिल हैं।

### कीबोर्ड नेविगेशन

ग्रिड और लिस्ट लेआउट तथा स्प्लिट व्यू के पूर्ण समर्थन के साथ कीबोर्ड का उपयोग करके फ़ाइलें नेविगेट करें।

- ग्रिड व्यू में स्थानिक नेविगेशन और लिस्ट व्यू में अनुक्रमिक नेविगेशन के लिए एरो कुंजियाँ;
- चयनित डायरेक्ट्री या फ़ाइल खोलने के लिए Enter, वापस जाने के लिए Backspace;
- स्प्लिट व्यू पैन के बीच फ़ोकस बदलने के लिए Ctrl+Left / Ctrl+Right;
- वर्तमान डायरेक्ट्री को नए टैब में खोलने के लिए Ctrl+T;
- सभी नेविगेशन शॉर्टकट सेटिंग्स > शॉर्टकट में अनुकूलन योग्य हैं;

### डायरेक्ट्री ऑटो-रीफ़्रेश

जब वर्तमान डायरेक्ट्री में फ़ाइलें बनाई, हटाई, नाम बदली, या संशोधित की जाती हैं तो नेविगेटर व्यू स्वचालित रूप से रीफ़्रेश होता है।

- बाहरी एप्लिकेशन द्वारा बदले जाने पर फ़ाइल आकार स्वचालित रूप से अपडेट होते हैं;
- अत्यधिक रीफ़्रेश से बचने के लिए डिबाउंसिंग के साथ कुशल फ़ाइल सिस्टम वॉचिंग;
- स्मार्ट डिफ़-आधारित अपडेट केवल प्रभावित आइटम बदलते हैं, स्क्रॉल स्थिति और चयन को संरक्षित करते हैं;

### ड्रैग एंड ड्रॉप

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/beta-1/drag-and-drop.mp4"></video>

अब आप फ़ाइलें और फ़ोल्डर आसानी से कॉपी/मूव करने के लिए उन्हें ड्रैग कर सकते हैं। पैन के बीच, खोज परिणाम सूचियों से या उनमें, बाहरी ऐप्स से या उनमें ड्रैग करें।

### कॉपी विवाद

आसान कॉपी/मूव विवाद समाधान के लिए मोडल विंडो जोड़ी गई।

### ऑटो अपडेट

अपडेट की स्वचालित जाँच जोड़ी गई (सेटिंग्स से नियंत्रित किया जा सकता है)।

### होम बैनर मीडिया संपादक

होम पेज बैनर कस्टमाइज़ेशन के लिए संपादक जोड़ा गया। अब आप कस्टम इमेज और वीडियो अपलोड कर सकते हैं (लोकल और रिमोट URL फ़ाइलें दोनों समर्थित हैं)

### लिस्ट व्यू सुधार

- बेहतर डिज़ाइन और छोटी-छोटी परेशानियाँ ठीक कीं;
- कॉलम दृश्यता कस्टमाइज़ेशन जोड़ा: चुनें कौन से कॉलम प्रदर्शित करने हैं;
- कॉलम सॉर्टिंग जोड़ी: प्रविष्टियों को सॉर्ट करने के लिए कॉलम हेडर क्लिक करें;
- डिफ़ॉल्ट नेविगेटर लेआउट लिस्ट व्यू में बदला गया;

### ग्लोबल सर्च सुधार

- ड्रैग एंड ड्रॉप समर्थन के साथ अपडेटेड लेआउट और डिज़ाइन;
- ड्राइव इंडेक्स होने के दौरान भी अब सर्च उपलब्ध है;

### टर्मिनल में खोलें

कॉन्टेक्स्ट मेनू से सीधे अपने पसंदीदा टर्मिनल में डायरेक्ट्री खोलें।

- Windows, macOS, और Linux पर इंस्टॉल किए गए टर्मिनल की स्वचालित पहचान;
- Windows Terminal एक्सीक्यूटेबल आइकन के साथ सभी कॉन्फ़िगर किए गए शेल प्रोफ़ाइल दिखाता है;
- Linux डिफ़ॉल्ट टर्मिनल ऑटो-डिटेक्ट होता है और पहले दिखाया जाता है;
- सामान्य और एडमिन/एलिवेटेड मोड शामिल हैं;
- डिफ़ॉल्ट शॉर्टकट: Alt+T;

### स्थानीयकरण

- स्लोवेनियन भाषा जोड़ी गई (@anderlli0053 को धन्यवाद);

### UI / UX सुधार

- फ़ॉन्ट सेलेक्टर जोड़ा: इंस्टॉल किए गए सिस्टम फ़ॉन्ट से UI फ़ॉन्ट चुनें;
- फ़ाइल या डायरेक्ट्री तुरंत बनाने के लिए "नया बनाएँ" मेनू जोड़ा;
- खाली डायरेक्ट्री में नेविगेट करते समय खाली स्थिति व्यू दिखाना;
- सूची फ़िल्टर होने पर स्टेटस बार छिपी हुई गणना के साथ कुल आइटम दिखाता है;
- नए बनाए, कॉपी किए, और मूव किए गए आइटम स्वचालित रूप से दृश्य में स्क्रॉल होते हैं;
- क्लिपबोर्ड टूलबार प्रत्येक पैन में बजाय पैन के नीचे एक बार प्रदर्शित;
- नाम बदलें मोडल डिज़ाइन सरलीकृत;
- छोटी विंडो आकारों पर ड्रॉपडाउन में समा जाने वाले रिस्पॉन्सिव टूलबार आइकन;
- सेटिंग्स से खाली "नेविगेशन" टैब हटाया;
- डायरेक्ट्री का नाम बदलने पर अब सभी टैब, वर्कस्पेस, पसंदीदा, टैग, इतिहास, और बार-बार उपयोग किए गए आइटम में उसका पथ अपडेट होता है;
- फ़ाइल या डायरेक्ट्री हटाने पर अब उसे सभी संग्रहीत सूचियों से हटा दिया जाता है और प्रभावित टैब को होम पर नेविगेट किया जाता है;
- पसंदीदा, टैग, इतिहास, और बार-बार उपयोग किए गए आइटम में गैर-मौजूद पथ अब स्टार्टअप पर ऑटो-क्लीन होते हैं;

### बग फ़िक्स

- ग्लोबल सर्च इंडेक्सिंग स्थिति रियल-टाइम में अपडेट न होने की समस्या ठीक की;
- स्प्लिट व्यू पैन अन्य पैन से उसकी डायरेक्ट्री हटाने या नाम बदलने पर अपडेट न होने की समस्या ठीक की;
- संग्रहीत पथ मौजूद न होने पर टैब त्रुटि के साथ लोड होने की समस्या ठीक की;
- सिस्टम आइकन सभी समान प्रकार की फ़ाइलों के लिए प्रति-फ़ाइल अद्वितीय आइकन के बजाय एक ही आइकन दिखाने की समस्या ठीक की;
- स्प्लिट व्यू के दूसरे पैन में कीबोर्ड शॉर्टकट काम न करने की समस्या ठीक की;
- पेज नेविगेशन के बाद कीबोर्ड शॉर्टकट काम करना बंद करने की समस्या ठीक की;
- अनमाउंट पर फ़िल्टर कीडाउन लिसनर क्लीन न होने से मेमोरी लीक की समस्या ठीक की;
- Linux: "इसके साथ खोलें" मेनू में डिफ़ॉल्ट ऐप रिट्रीवल के लिए समर्थन जोड़ा;

---

## [2.0.0-alpha.6] - January 2026

**सारांश:** नया क्या है विंडो, क्विक व्यू, कॉन्टेक्स्ट मेनू सुधार, और नई सेटिंग्स।

### नया क्या है विंडो

एक परिवर्तन लॉग विंडो जो प्रत्येक रिलीज़ के लिए नई सुविधाएँ और सुधार दिखाती है।

- अपडेट के बाद स्वचालित रूप से दिखाई देती है (अक्षम किया जा सकता है);
- सभी रिलीज़ ब्राउज़ करें;
- प्रत्येक सुविधा के लिए विस्तृत विवरण और स्क्रीनशॉट देखें;

### क्विक व्यू

हल्की प्रीव्यू विंडो का उपयोग करके फ़ाइलों को पूरी तरह खोले बिना प्रीव्यू करें।

- फ़ाइलों को तुरंत देखने के लिए `Space` दबाएँ या कॉन्टेक्स्ट मेनू में "क्विक व्यू" विकल्प चुनें;
- `Space` या `Escape` से तुरंत बंद करें।
- इमेज, वीडियो, ऑडियो, टेक्स्ट फ़ाइलें, PDF, और अधिक का समर्थन;

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/alpha-6/quick-view.mp4"></video>

### डायरेक्ट्री आकार गणना

- डायरेक्ट्री का आकार अब स्वचालित रूप से गणना किया जाता है;
- जैसे ही आप कोई डायरेक्ट्री खोलते हैं, आप सभी सबडायरेक्ट्री और फ़ाइलों सहित सभी डायरेक्ट्री का कुल आकार देख सकते हैं;

![इसके साथ खोलें](./public/changelog/assets/alpha-6/size.png)

### नए कॉन्टेक्स्ट मेनू विकल्प

#### इसके साथ खोलें

- चुनें कि किस एप्लिकेशन से फ़ाइल खोलनी है;
- फ़्लैग के साथ एप्लिकेशन में फ़ाइलें खोलने के लिए कस्टम प्रीसेट सेटअप करें;
- किसी भी फ़ाइल प्रकार के लिए सभी संगत एप्लिकेशन देखें;
- विशिष्ट फ़ाइल प्रकारों के लिए डिफ़ॉल्ट एप्लिकेशन सेट करें;

![इसके साथ खोलें](./public/changelog/assets/alpha-6/open-with.png)

#### शेल एक्सटेंशन

- Windows शेल कॉन्टेक्स्ट मेनू आइटम एक्सेस करें;
- थर्ड-पार्टी शेल एक्सटेंशन (7-Zip, Git, आदि) एक्सेस करें;

![शेल एक्सटेंशन](./public/changelog/assets/alpha-6/shell-extensions.png)

### नई सेटिंग्स

#### ड्राइव पहचान

- रिमूवेबल ड्राइव कनेक्ट होने पर ऐप फ़ोकस करता है (अक्षम किया जा सकता है);
- रिमूवेबल ड्राइव के लिए Windows Explorer ऑटो-ओपन व्यवहार नियंत्रित करें;

#### टाइपिंग पर फ़िल्टर

वर्तमान डायरेक्ट्री में आइटम को तुरंत फ़िल्टर करने के लिए नेविगेटर में कहीं भी टाइप करना शुरू करें;

#### सेटिंग्स सर्च शॉर्टकट

सेटिंग्स सर्च तक त्वरित पहुँच के लिए नया कीबोर्ड शॉर्टकट;

#### उपयोगकर्ता सांख्यिकी डेटा

- सांख्यिकी सेटिंग्स अनुभाग जोड़ा;
- डैशबोर्ड पेज पर आप इतिहास, पसंदीदा, और बार-बार उपयोग किए गए आइटम देख, नेविगेट, और साफ़ कर सकते हैं;

### खोज सुधार

अधिक विश्वसनीय और अप-टू-डेट परिणामों के लिए हाइब्रिड इंडेक्स्ड + डायरेक्ट सर्च सिस्टम के साथ बेहतर ग्लोबल सर्च।

- खोज अब लगातार 1 सेकंड से कम समय (~1 TB पूरी तरह भरी हुई ड्राइव) लेती है, चाहे फ़ाइलें आपकी ड्राइव पर कहीं भी हों;
- जब आप अपने "प्राथमिकता पथ" (जिन्हें आप अक्सर खोलते हैं) खोजते हैं, तो आपको तुरंत परिणाम मिलते हैं और यह फ़ाइलें तब भी ढूंढता है जब वे अभी बनाई गई हों और अभी तक इंडेक्स न हुई हों।

#### प्राथमिकता पथ में शामिल हैं:
- उपयोगकर्ता डायरेक्ट्री: डाउनलोड, दस्तावेज़, डेस्कटॉप, चित्र, वीडियो, संगीत;
- पसंदीदा;
- हाल में खोले गए;
- बार-बार उपयोग किए गए;
- टैग किए गए;

---

## [2.0.0-alpha.5] - January 2026

**सारांश:** फ़ाइल ऑपरेशन, ग्लोबल सर्च, और शॉर्टकट कस्टमाइज़ेशन।

### ग्लोबल सर्च

शक्तिशाली फ़ुल-डिस्क सर्च जो आपकी सभी ड्राइव पर फ़ाइलों को इंडेक्स और खोजता है। टाइपो के साथ भी फ़ाइलें खोजने के लिए फ़ज़ी मैचिंग, स्वचालित आवधिक री-इंडेक्सिंग, बार-बार उपयोग की जाने वाली डायरेक्ट्री के लिए प्राथमिकता इंडेक्सिंग, और तेज़ इंडेक्सिंग के लिए वैकल्पिक पैरेलल स्कैनिंग शामिल है।

![ग्लोबल सर्च](./public/changelog/assets/alpha-5/search.png)

### फ़ाइल ऑपरेशन

प्रगति ट्रैकिंग सहित कॉपी, मूव, और हटाने की कार्यक्षमता के साथ पूर्ण फ़ाइल ऑपरेशन समर्थन। इसमें इन-प्लेस फ़ाइल और फ़ोल्डर नाम बदलना भी शामिल है।

### शॉर्टकट संपादक

ऐप में सभी कीबोर्ड शॉर्टकट कस्टमाइज़ करें। वर्तमान बाइंडिंग देखें, विवाद पहचानें, और डिफ़ॉल्ट पर रीसेट करें।

### नेविगेटर सुधार

न्यूनतम ग्लिफ़ के बजाय फ़ाइलों और डायरेक्ट्री के लिए नेटिव सिस्टम आइकन प्रदर्शित करने का विकल्प जोड़ा। स्क्रॉल करते समय सेटिंग्स नेविगेशन टैब अब पेज पर स्थिर रहते हैं।

---

## [2.0.0-alpha.4] - January 2026

**सारांश:** होम पेज, विज़ुअल इफ़ेक्ट्स, और उपयोगकर्ता कस्टमाइज़ेशन विकल्प।

### होम पेज

एक सुंदर होम पेज जिसमें एनिमेटेड मीडिया बैनर, ड्राइव सूची, और दस्तावेज़, डाउनलोड, चित्र, और अधिक जैसी सामान्य उपयोगकर्ता डायरेक्ट्री तक त्वरित पहुँच शामिल है।

### विज़ुअल इफ़ेक्ट्स

सेटिंग्स में अनुकूलन योग्य विज़ुअल इफ़ेक्ट्स अनुभाग जो ऐप बैकग्राउंड में ब्लर, ओपेसिटी, और नॉइज़ इफ़ेक्ट जोड़ता है। प्रत्येक पेज के लिए अलग सेटिंग्स का समर्थन करता है।

### उपयोगकर्ता डायरेक्ट्री संपादक

अपने उपयोगकर्ता डायरेक्ट्री कार्ड को कस्टम शीर्षक, आइकन, और पथ के साथ कस्टमाइज़ करें। होम पेज पर अपनी त्वरित एक्सेस डायरेक्ट्री की दिखावट को व्यक्तिगत बनाएँ।

### बैनर पोज़ीशन संपादक

अपने होम पेज बैनर बैकग्राउंड की स्थिति को बारीकी से समायोजित करें। सही दिखावट के लिए ज़ूम, क्षैतिज और ऊर्ध्वाधर पोज़ीशनिंग समायोजित करें।

### सेटिंग्स सुधार

- सेटिंग्स सर्च अब किसी भी भाषा में काम करती है, केवल वर्तमान भाषा में नहीं;
- ऐप अब रीलोड पर पहले टैब खोलने के बजाय अंतिम देखे गए सेटिंग्स टैब को बहाल करेगा;

---

## [2.0.0-alpha.3] - December 2025

**सारांश:** टैब, वर्कस्पेस, और नए डिज़ाइन सिस्टम के साथ नेविगेटर व्यू।

### नेविगेटर व्यू

वर्कस्पेस का समर्थन करने वाले आधुनिक टैब सिस्टम, एकीकृत नियंत्रणों के साथ नई विंडो टूलबार डिज़ाइन, और कुशल फ़ाइल प्रबंधन के लिए दोहरे-पैन नेविगेशन के साथ मुख्य फ़ाइल ब्राउज़िंग अनुभव।

### वीडियो थंबनेल

नेविगेटर में वीडियो फ़ाइलों के लिए प्रीव्यू थंबनेल जोड़े गए।

### डिज़ाइन सिस्टम माइग्रेशन

बेहतर कोड गुणवत्ता के साथ अधिक विशाल, आधुनिक डिज़ाइन के लिए ऐप को Vuetify से Sigma-UI में माइग्रेट किया गया।

---

## [2.0.0-alpha.1] - January 2024

**सारांश:** आधुनिक तकनीकों का उपयोग करके पूर्ण पुनर्लेखन।

### Tauri माइग्रेशन

Sigma File Manager v2 को Vue 3 Composition API, TypeScript, और Tauri v2 का उपयोग करके शुरू से फिर से बनाया गया है। Windows पर ऐप इंस्टॉलेशन आकार 153 MB से घटकर मात्र 4 MB रह गया। इंस्टॉल किए गए ऐप का आकार 419 MB से घटकर 12 MB रह गया।

### रीसाइज़ेबल पैन

रीसाइज़ेबल पैन सुविधा जोड़ी गई जो आपको नेविगेटर व्यू को आधे में विभाजित करने और 2 डायरेक्ट्री के साथ साइड बाय साइड काम करने की अनुमति देती है।

### प्रारंभिक सुविधाएँ

डायरेक्ट्री लिस्टिंग के साथ बुनियादी फ़ाइल नेविगेशन, मिनिमाइज़, मैक्सिमाइज़, और बंद नियंत्रणों के साथ विंडो प्रबंधन, और प्रारंभिक सेटिंग्स पेज संरचना।
