# Translation review

**Status: nobody has reviewed these translations.** A machine wrote all the Hindi and Marathi below.

While `VITE_SHOW_TRANSLATED_GUIDANCE` is not `true` (the default), parts 1 and 2 are never shown:
people who choose Hindi or Marathi get this text in English, and Call 112 stays on screen. Part 3
(buttons and labels) is always shown.

How to review, with a fluent reader who also knows first aid:

1. Read part 1 word by word against the English. Then part 2, then part 3.
2. Fix the text in `src/i18n/guidance.ts`, `src/i18n/hi.ts` and `src/i18n/mr.ts`.
3. Run `npx vitest run -u` to rebuild this file. Do not edit it by hand: a test compares it with the code.
4. Set `reviewed: true` for the finished language in `src/i18n/guidance.ts` (and update the test that
   expects `false`). That removes the "not yet reviewed" label.
5. Build with `VITE_SHOW_TRANSLATED_GUIDANCE=true`. The switch covers both languages, so finish both first.

With the switch on, Gemini also writes a Hindi or Marathi copy of its summary. Nobody can review that in
advance, so it is never given a match badge and the English original stays one tap away on each step.

`{1}` and `{2}` stand for a number, name or word filled in by the app.

## Part 1. First-aid guidance

### bleeding
- **English:** Severe bleeding. Press firmly on the wound with a clean cloth and keep pressing. Do not remove a soaked cloth; add another on top. Raise the injured limb if possible.
- **Hindi:** बहुत खून बहना। साफ़ कपड़े से घाव को ज़ोर से दबाएँ और दबाए रखें। भीगा हुआ कपड़ा न हटाएँ; उसके ऊपर दूसरा कपड़ा रखें। हो सके तो घायल हाथ या पैर को ऊपर उठाएँ।
- **Marathi:** खूप रक्तस्त्राव. स्वच्छ कापडाने जखम घट्ट दाबा आणि दाबून ठेवा. भिजलेले कापड काढू नका; त्यावर दुसरे कापड ठेवा. शक्य असल्यास जखमी हात किंवा पाय वर उचला.

### burns
- **English:** Burns and scalds. Cool the burn under cool running water for at least 10 minutes. Do not use ice, butter or toothpaste. Remove rings and tight items near the burn before swelling starts.
- **Hindi:** जलना और झुलसना। जली हुई जगह को कम से कम 10 मिनट तक बहते ठंडे पानी के नीचे रखें। बर्फ़, मक्खन या टूथपेस्ट न लगाएँ। सूजन आने से पहले जली हुई जगह के पास की अँगूठी और तंग चीज़ें उतार दें।
- **Marathi:** भाजणे आणि पोळणे. भाजलेली जागा किमान 10 मिनिटे वाहत्या थंड पाण्याखाली धरा. बर्फ, लोणी किंवा टूथपेस्ट लावू नका. सूज येण्याआधी भाजलेल्या जागेजवळच्या अंगठ्या आणि घट्ट वस्तू काढा.

### choking
- **English:** Choking. If the person can cough, let them cough. If they cannot breathe, give up to five firm back blows between the shoulder blades, then up to five abdominal thrusts, and call 112.
- **Hindi:** गले में कुछ अटकना। अगर व्यक्ति खाँस सकता है, तो उसे खाँसने दें। अगर सांस नहीं ले पा रहा, तो कंधों के बीच पीठ पर पाँच बार तक ज़ोर से थपकी दें, फिर पाँच बार तक पेट पर दबाव दें, और 112 पर कॉल करें।
- **Marathi:** घशात काही अडकणे. व्यक्ती खोकू शकत असेल तर खोकू द्या. श्वास घेता येत नसेल तर दोन्ही खांद्यांच्या मध्ये पाठीवर पाच वेळांपर्यंत जोराने थोपटा, मग पोटावर पाच वेळांपर्यंत दाब द्या, आणि 112 वर कॉल करा.

### unconscious
- **English:** Unconscious but breathing. Lay the person on their side with the head tilted back so the airway stays open. Do not give food or drink. Stay with them and call 112.
- **Hindi:** बेहोश, पर सांस चल रही है। व्यक्ति को करवट से लिटाएँ और सिर को पीछे की ओर झुकाएँ, ताकि सांस का रास्ता खुला रहे। खाना या पानी न दें। उसके साथ रहें और 112 पर कॉल करें।
- **Marathi:** बेशुद्ध, पण श्वास चालू आहे. व्यक्तीला कुशीवर झोपवा आणि डोके मागे झुकवा, म्हणजे श्वासाचा मार्ग मोकळा राहील. खायला किंवा प्यायला देऊ नका. त्यांच्याजवळ राहा आणि 112 वर कॉल करा.

### not-breathing
- **English:** Not breathing, no response. Call 112 at once. Push hard and fast in the centre of the chest, about twice per second, and keep going until help arrives or the person recovers.
- **Hindi:** सांस नहीं चल रही, कोई जवाब नहीं। तुरंत 112 पर कॉल करें। छाती के बीच में ज़ोर से और तेज़ी से दबाएँ, एक सेकंड में लगभग दो बार, और मदद आने तक या व्यक्ति के ठीक होने तक जारी रखें।
- **Marathi:** श्वास चालत नाही, प्रतिसाद नाही. लगेच 112 वर कॉल करा. छातीच्या मध्यभागी जोराने आणि वेगाने दाबा, सेकंदाला साधारण दोन वेळा, आणि मदत येईपर्यंत किंवा व्यक्ती सावरेपर्यंत चालू ठेवा.

### head-injury
- **English:** Head injury. Keep the person still and calm. Do not give food or drink. Get medical care urgently, and call 112 if there is vomiting, drowsiness, confusion, a seizure, or if they take blood thinners.
- **Hindi:** सिर की चोट। व्यक्ति को स्थिर और शांत रखें। खाना या पानी न दें। जल्दी इलाज दिलाएँ। उल्टी, सुस्ती, उलझन या दौरा हो, या वह खून पतला करने की दवा लेता हो, तो 112 पर कॉल करें।
- **Marathi:** डोक्याला मार. व्यक्तीला स्थिर आणि शांत ठेवा. खायला किंवा प्यायला देऊ नका. तातडीने वैद्यकीय मदत मिळवा. उलटी, गुंगी, गोंधळ किंवा फिट असेल, किंवा रक्त पातळ करणारे औषध घेत असतील, तर 112 वर कॉल करा.

### fracture
- **English:** Suspected fracture. Keep the injured part still and supported in the position found. Do not try to straighten it. Cover any open wound with a clean cloth and get the person to a hospital.
- **Hindi:** हड्डी टूटने का शक। घायल हिस्से को जैसा है वैसा ही स्थिर रखें और सहारा दें। उसे सीधा करने की कोशिश न करें। खुले घाव को साफ़ कपड़े से ढकें और व्यक्ति को अस्पताल ले जाएँ।
- **Marathi:** हाड मोडल्याची शंका. जखमी भाग आहे त्याच स्थितीत स्थिर ठेवा आणि आधार द्या. तो सरळ करण्याचा प्रयत्न करू नका. उघडी जखम स्वच्छ कापडाने झाका आणि व्यक्तीला रुग्णालयात न्या.

### snakebite
- **English:** Snakebite. Keep the person calm and still. Splint the bitten limb and keep it still. Do not cut or suck the wound, and do not tie a tourniquet. Reach a hospital quickly; anti-venom is given only there.
- **Hindi:** सांप का काटना। व्यक्ति को शांत और स्थिर रखें। काटे गए हाथ या पैर पर खपच्ची बाँधें और उसे हिलने न दें। घाव को न काटें, न चूसें, और कसकर पट्टी (टूर्निकेट) न बाँधें। जल्दी अस्पताल पहुँचें; ज़हर की दवा केवल वहीं मिलती है।
- **Marathi:** साप चावणे. व्यक्तीला शांत आणि स्थिर ठेवा. चावलेल्या हाताला किंवा पायाला फळीचा आधार बांधा आणि तो हलू देऊ नका. जखम कापू नका, चोखू नका आणि घट्ट आवळपट्टी बांधू नका. लवकर रुग्णालयात पोहोचा; विषावरचे औषध फक्त तिथेच मिळते.

### heat-illness
- **English:** Heatstroke. Move the person to shade, remove extra clothing and cool the body with water and fanning. Give small sips of water only if fully awake. Call 112 if confused or not sweating.
- **Hindi:** लू लगना। व्यक्ति को छाया में ले जाएँ, अतिरिक्त कपड़े हटाएँ और पानी व पंखे से शरीर को ठंडा करें। पूरी तरह होश में हो, तभी थोड़ा-थोड़ा पानी दें। उलझन हो या पसीना न आ रहा हो, तो 112 पर कॉल करें।
- **Marathi:** उष्माघात. व्यक्तीला सावलीत न्या, जास्तीचे कपडे काढा आणि पाणी व वारा घालून शरीर थंड करा. पूर्ण शुद्धीत असेल तरच थोडे थोडे पाणी द्या. गोंधळ असेल किंवा घाम येत नसेल तर 112 वर कॉल करा.

### flood
- **English:** Flood safety. Move to higher ground early. Do not walk or drive through floodwater. Switch off electricity at the mains if it is safe, and follow local authority evacuation advice.
- **Hindi:** बाढ़ में सुरक्षा। जल्दी ऊँची जगह पर जाएँ। बाढ़ के पानी में न चलें और न गाड़ी चलाएँ। सुरक्षित हो तो मुख्य स्विच से बिजली बंद करें, और स्थानीय प्रशासन की जगह खाली करने की सलाह मानें।
- **Marathi:** पुरात सुरक्षितता. लवकर उंच जागी जा. पुराच्या पाण्यातून चालू नका किंवा गाडी चालवू नका. सुरक्षित असेल तर मुख्य स्विचवरून वीज बंद करा, आणि स्थानिक प्रशासनाचा स्थलांतराचा सल्ला पाळा.

## Part 2. Safety text

| Key | English | Hindi | Marathi |
| --- | --- | --- | --- |
| `safety.callNow` | Call 112 now | अभी 112 पर कॉल करें | आत्ता 112 वर कॉल करा |
| `safety.callDetail` | National emergency number. Say where you are and what happened. | राष्ट्रीय आपातकालीन नंबर। बताइए कि आप कहाँ हैं और क्या हुआ। | राष्ट्रीय आपत्कालीन क्रमांक. तुम्ही कुठे आहात आणि काय झाले ते सांगा. |
| `safety.callAmbulance` | Call 108 (ambulance) | 108 पर कॉल करें (एम्बुलेंस) | 108 वर कॉल करा (रुग्णवाहिका) |
| `safety.callAmbulanceDetail` | Ask for an ambulance. | एम्बुलेंस माँगें। | रुग्णवाहिका मागवा. |
| `safety.hospitalTitle` | Find a hospital near you | पास का अस्पताल खोजें | जवळचे रुग्णालय शोधा |
| `safety.hospitalDetail` | Opens a map search. Check that the hospital is open and takes emergencies. | नक्शे में खोज खुलेगी। देख लें कि अस्पताल खुला है और आपातकालीन मरीज़ लेता है। | नकाशावर शोध उघडेल. रुग्णालय सुरू आहे आणि आपत्कालीन रुग्ण घेते का ते पाहा. |
| `safety.copyTitle` | Copy summary for the hospital | अस्पताल के लिए सारांश कॉपी करें | रुग्णालयासाठी सारांश कॉपी करा |
| `safety.copyDetail` | Copies a short handoff in English that you can paste or show to emergency staff. | अंग्रेज़ी में छोटा सारांश कॉपी होगा, जिसे आप भेज सकते हैं या स्टाफ़ को दिखा सकते हैं। | इंग्रजीत छोटा सारांश कॉपी होईल. तो पाठवता येईल किंवा कर्मचाऱ्यांना दाखवता येईल. |
| `safety.silentText` | You can try a text to 112. It may not work in every state, so call if you can, or ask someone near you to call. | आप 112 को संदेश भेजकर देख सकते हैं। यह हर राज्य में काम करे, यह ज़रूरी नहीं। हो सके तो कॉल करें, या पास के किसी व्यक्ति से कॉल करवाएँ। | तुम्ही 112 ला संदेश पाठवून पाहू शकता. तो प्रत्येक राज्यात चालेलच असे नाही. शक्य असेल तर कॉल करा, किंवा जवळच्या व्यक्तीला कॉल करायला सांगा. |
| `safety.smsDefault` | Emergency. I cannot speak on a call. Please send help. | आपातकाल। मैं फ़ोन पर बोल नहीं सकता/सकती। कृपया मदद भेजें। | आपत्कालीन परिस्थिती. मी फोनवर बोलू शकत नाही. कृपया मदत पाठवा. |
| `safety.disclaimer` | Sankat Setu gives first steps only. It does not diagnose, is not connected to 112, and is not a substitute for a doctor or emergency services. In an emergency always call 112. | संकट सेतु केवल पहले कदम बताता है। यह बीमारी नहीं पहचानता, 112 से जुड़ा नहीं है, और डॉक्टर या आपातकालीन सेवा की जगह नहीं ले सकता। आपातकाल में हमेशा 112 पर कॉल करें। | संकट सेतू फक्त पहिली पावले सांगते. ते आजाराचे निदान करत नाही, 112 शी जोडलेले नाही, आणि डॉक्टर किंवा आपत्कालीन सेवेची जागा घेऊ शकत नाही. आपत्कालीन परिस्थितीत नेहमी 112 वर कॉल करा. |
| `safety.busy` | Service busy, try again in a minute. If this is an emergency, call 112 now. | सेवा व्यस्त है, एक मिनट बाद फिर कोशिश करें। अगर यह आपातकाल है, तो अभी 112 पर कॉल करें। | सेवा व्यस्त आहे, एका मिनिटाने पुन्हा प्रयत्न करा. आपत्कालीन परिस्थिती असेल तर आत्ता 112 वर कॉल करा. |
| `safety.failed` | Something went wrong. If this is an emergency, call 112 now. | कुछ गड़बड़ हुई। अगर यह आपातकाल है, तो अभी 112 पर कॉल करें। | काहीतरी चुकले. आपत्कालीन परिस्थिती असेल तर आत्ता 112 वर कॉल करा. |
| `safety.safeFallback` | We could not safely understand this input. Call 112 now if this is an emergency. | हम यह जानकारी ठीक से समझ नहीं पाए। अगर यह आपातकाल है, तो अभी 112 पर कॉल करें। | ही माहिती आम्हाला नीट समजली नाही. आपत्कालीन परिस्थिती असेल तर आत्ता 112 वर कॉल करा. |
| `safety.reflexKept` | The stored first steps for your words stay below. | आपके शब्दों के लिए पहले से रखे कदम नीचे बने रहेंगे। | तुमच्या शब्दांसाठी साठवलेली पावले खाली तशीच राहतील. |
| `safety.offline` | Offline: the AI check is unavailable. Phone calls may still work. | इंटरनेट नहीं है: AI जाँच उपलब्ध नहीं है। फ़ोन कॉल फिर भी लग सकती है। | इंटरनेट नाही: AI तपासणी उपलब्ध नाही. फोन कॉल तरीही लागू शकतो. |
| `safety.matches` | Key point matches | मुख्य बात इससे मेल खाती है: | मुख्य मुद्दा याच्याशी जुळतो: |
| `safety.guidanceOnly` | From our built-in guidance. Source page not confirmed yet | हमारे अपने निर्देशों से। स्रोत का पन्ना अभी पक्का नहीं किया गया | आमच्या साठवलेल्या सूचनांमधून. स्रोताचे पान अजून निश्चित केलेले नाही |
| `safety.unchecked` | Not checked | जाँचा नहीं गया | तपासलेले नाही |
| `safety.needsCheck` | Needs human check | किसी जानकार से पूछना ज़रूरी | जाणकार व्यक्तीला विचारणे गरजेचे |
| `safety.webVerified` | Web verified | वेब से जाँचा गया | वेबवरून तपासले |
| `safety.guidanceChecked` | Checked against built-in guidance | हमारे अपने निर्देशों से मिलाया गया | आमच्या साठवलेल्या सूचनांशी पडताळले |
| `safety.checkNotRun` | Guidance check did not run, so the AI steps below are not confirmed | निर्देशों से मिलान नहीं हो पाया, इसलिए नीचे के AI कदम पक्के नहीं हैं | सूचनांशी पडताळणी झाली नाही, त्यामुळे खालील AI पावले निश्चित नाहीत |
| `safety.summaryUnchecked` | The summary is the AI reading of what you told us. Nobody has checked it, so correct it if it is wrong. | यह सारांश AI ने आपकी बात से बनाया है। इसे किसी ने जाँचा नहीं है, गलत हो तो सुधारें। | हा सारांश AI ने तुमच्या बोलण्यावरून तयार केला आहे. तो कोणीही तपासलेला नाही, चुकीचा असेल तर दुरुस्त करा. |
| `safety.aiWording` | AI wording | AI के शब्द | AI चे शब्द |
| `safety.aiConflict` | The AI said something different. Do not rely on it | AI ने कुछ अलग कहा। उस पर भरोसा न करें | AI ने वेगळे सांगितले. त्यावर अवलंबून राहू नका |
| `safety.mentioned` | You mentioned: {1}. If this is happening now: | आपने लिखा: {1}। अगर यह अभी हो रहा है: | तुम्ही लिहिले: {1}. हे आत्ता घडत असेल तर: |
| `safety.reflexCall` | You mentioned: {1}. If this is happening now, call 112. | आपने लिखा: {1}। अगर यह अभी हो रहा है, तो 112 पर कॉल करें। | तुम्ही लिहिले: {1}. हे आत्ता घडत असेल तर 112 वर कॉल करा. |
| `safety.pacerNote` | Push once with each beat: 110 a minute, inside the 100 to 120 range in the source. It keeps time only. It cannot tell how well you are pushing. | हर ताल पर एक बार दबाएँ: एक मिनट में 110 बार, जो स्रोत में दिए 100 से 120 के बीच है। यह केवल लय बताता है। यह नहीं बता सकता कि आप ठीक से दबा रहे हैं या नहीं। | प्रत्येक ठोक्याला एकदा दाबा: मिनिटाला 110 वेळा, जे स्रोतातील 100 ते 120 च्या मध्ये आहे. हे फक्त लय दाखवते. तुम्ही नीट दाबत आहात का हे ते सांगू शकत नाही. |
| `safety.script.title` | Say this on the call | कॉल पर यह बताएँ | कॉलवर हे सांगा |
| `safety.script.where` | Where | कहाँ | कुठे |
| `safety.script.what` | What happened | क्या हुआ | काय झाले |
| `safety.script.who` | Who | किसे | कोणाला |
| `safety.script.medicines` | Medicines | दवाएँ | औषधे |
| `safety.script.allergies` | Allergies | एलर्जी | ॲलर्जी |
| `safety.script.unknown` | not known | पता नहीं | माहीत नाही |
| `safety.script.age` | age {1} | उम्र {1} साल | वय {1} वर्षे |
| `safety.script.note` | From what you told us. Check it before you say or share it. | यह आपकी बताई जानकारी से बना है। बोलने या साझा करने से पहले जाँच लें। | हे तुम्ही दिलेल्या माहितीवरून तयार केले आहे. सांगण्यापूर्वी किंवा शेअर करण्यापूर्वी तपासा. |
| `safety.concepts.not-breathing` | not breathing | सांस नहीं चल रही | श्वास चालत नाही |
| `safety.concepts.choking` | choking | गले में कुछ अटका है | घशात काही अडकले आहे |
| `safety.concepts.unconscious` | unconscious | बेहोश | बेशुद्ध |
| `safety.concepts.severe-bleeding` | heavy bleeding | बहुत खून बह रहा है | खूप रक्त वाहत आहे |
| `safety.concepts.anaphylaxis` | swollen throat or tongue | गले या जीभ में सूजन | घसा किंवा जीभ सुजणे |
| `safety.concepts.chest-pain` | chest pain | सीने में दर्द | छातीत दुखणे |
| `safety.concepts.stroke` | signs of a stroke | लकवे के लक्षण | पक्षाघाताची लक्षणे |
| `safety.concepts.seizure` | a seizure | दौरा | फिट येणे |
| `safety.concepts.breathing-difficulty` | trouble breathing | सांस लेने में तकलीफ़ | श्वास घ्यायला त्रास |
| `safety.concepts.snakebite` | a snakebite | सांप का काटना | साप चावणे |
| `safety.concepts.head-injury` | a head injury | सिर की चोट | डोक्याला मार |
| `safety.concepts.bleeding` | bleeding | खून बहना | रक्त वाहणे |
| `safety.concepts.burns` | a burn | जलना | भाजणे |
| `safety.concepts.heat-illness` | heatstroke | लू लगना | उष्माघात |
| `safety.concepts.fracture` | a broken bone | हड्डी टूटना | हाड मोडणे |
| `safety.concepts.flood` | a flood | बाढ़ | पूर |
| `safety.concepts.blood-thinner` | a blood thinner | खून पतला करने की दवा | रक्त पातळ करणारे औषध |
| `safety.severity.critical` | Critical | बेहद गंभीर | अत्यंत गंभीर |
| `safety.severity.high` | High severity | गंभीर | गंभीर |
| `safety.severity.medium` | Medium severity | मध्यम | मध्यम |
| `safety.severity.low` | Low severity | कम गंभीर | कमी गंभीर |
| `safety.reasons.low-confidence` | The AI was not confident about this situation. | AI को इस स्थिति के बारे में पक्का भरोसा नहीं था। | AI ला या परिस्थितीबद्दल खात्री नव्हती. |
| `safety.reasons.not-checked` | This could not be checked automatically. | इसकी अपने आप जाँच नहीं हो पाई। | हे आपोआप तपासता आले नाही. |
| `safety.reasons.not-supported` | The AI suggestion does not match our safety guidance. | AI का सुझाव हमारे सुरक्षा निर्देशों से मेल नहीं खाता। | AI ची सूचना आमच्या सुरक्षा सूचनांशी जुळत नाही. |
| `safety.reasons.not-covered` | Our built-in guidance does not cover this. Ask a professional. | हमारे निर्देशों में यह शामिल नहीं है। किसी जानकार से पूछें। | आमच्या सूचनांमध्ये हे नाही. जाणकार व्यक्तीला विचारा. |
| `safety.reasons.rule-not-found` | The matching guidance rule was not found. | मेल खाने वाला निर्देश नहीं मिला। | जुळणारी सूचना सापडली नाही. |
| `safety.flags.blood-thinner-head-injury` | Head injury while taking a blood thinner can cause bleeding inside the head. | खून पतला करने की दवा लेते हुए सिर की चोट से सिर के अंदर खून बह सकता है। | रक्त पातळ करणारे औषध घेत असताना डोक्याला मार लागल्यास डोक्यात रक्तस्त्राव होऊ शकतो. |
| `safety.flags.red-flag-symptom` | The described symptoms can be life-threatening and need emergency care. | बताए गए लक्षण जानलेवा हो सकते हैं और आपातकालीन इलाज ज़रूरी है। | सांगितलेली लक्षणे जीवघेणी असू शकतात आणि तातडीच्या उपचारांची गरज आहे. |
| `safety.flags.possible-anaphylaxis` | Swelling of the throat or tongue after an allergic trigger can block breathing. | एलर्जी के बाद गले या जीभ की सूजन से सांस रुक सकती है। | ॲलर्जीनंतर घसा किंवा जीभ सुजल्यास श्वास अडू शकतो. |

## Part 3. Buttons and labels

| Key | English | Hindi | Marathi |
| --- | --- | --- | --- |
| `labels.tagline` | Tell us what is happening. Get first steps, and see what was checked. | बताइए क्या हो रहा है। पहले कदम जानिए और देखिए कि क्या जाँचा गया। | काय घडत आहे ते सांगा. पहिली पावले मिळवा आणि काय तपासले ते पाहा. |
| `labels.skipLink` | Skip to main content | मुख्य सामग्री पर जाएँ | मुख्य मजकुराकडे जा |
| `labels.language` | Language | भाषा | भाषा |
| `labels.inputLabel` | What is happening? | क्या हो रहा है? | काय घडत आहे? |
| `labels.filesLabel` | Add photos, PDFs or audio (up to 5 files, 10 MB each) | फ़ोटो, PDF या ऑडियो जोड़ें (5 फ़ाइलें तक, हर एक 10 MB तक) | फोटो, PDF किंवा ऑडिओ जोडा (5 फाइलपर्यंत, प्रत्येकी 10 MB पर्यंत) |
| `labels.analyse` | Get help steps | मदद के कदम देखें | मदतीची पावले पाहा |
| `labels.sample` | Try a sample | नमूना देखें | नमुना पाहा |
| `labels.edit` | Edit what you told us | अपनी जानकारी बदलें | तुम्ही दिलेली माहिती बदला |
| `labels.silentTitle` | Can't speak on a call? | फ़ोन पर बोल नहीं सकते? | फोनवर बोलता येत नाही? |
| `labels.textButton` | Text 112 | 112 को संदेश भेजें | 112 ला संदेश पाठवा |
| `labels.trustButton` | Alert someone you trust | किसी भरोसेमंद को बताएँ | विश्वासू व्यक्तीला कळवा |
| `labels.record` | Record your voice | आवाज़ रिकॉर्ड करें | आवाज रेकॉर्ड करा |
| `labels.stopRecording` | Stop recording | रिकॉर्डिंग रोकें | रेकॉर्डिंग थांबवा |
| `labels.deleteRecording` | Delete recording | रिकॉर्डिंग हटाएँ | रेकॉर्डिंग हटवा |
| `labels.recording` | Recording: {1} of {2} seconds | रिकॉर्डिंग: {2} में से {1} सेकंड | रेकॉर्डिंग: {2} पैकी {1} सेकंद |
| `labels.recordingReady` | Recording added. You can play it, delete it or continue. | रिकॉर्डिंग जुड़ गई। आप इसे सुन सकते हैं, हटा सकते हैं या आगे बढ़ सकते हैं। | रेकॉर्डिंग जोडले. तुम्ही ते ऐकू शकता, हटवू शकता किंवा पुढे जाऊ शकता. |
| `labels.recordingRemoved` | Recording deleted. | रिकॉर्डिंग हटा दी गई। | रेकॉर्डिंग हटवले. |
| `labels.micDenied` | The microphone is blocked or not available. Type what is happening instead. | माइक्रोफ़ोन बंद है या उपलब्ध नहीं है। क्या हो रहा है, लिखकर बताइए। | मायक्रोफोन बंद आहे किंवा उपलब्ध नाही. काय घडत आहे ते लिहून सांगा. |
| `labels.analysing` | Working on it. This usually takes a few seconds. | काम चल रहा है। इसमें आम तौर पर कुछ सेकंड लगते हैं। | काम सुरू आहे. साधारणपणे काही सेकंद लागतात. |
| `labels.done` | Steps are ready. | कदम तैयार हैं। | पावले तयार आहेत. |
| `labels.copied` | Copied. | कॉपी हो गया। | कॉपी झाले. |
| `labels.alertCopied` | Copied. Paste it in a message to someone you trust. | कॉपी हो गया। इसे किसी भरोसेमंद व्यक्ति को संदेश में भेजें। | कॉपी झाले. विश्वासू व्यक्तीला संदेशात पाठवा. |
| `labels.copyFailed` | Could not copy. Select the text and copy it yourself. | कॉपी नहीं हुआ। लिखावट चुनकर खुद कॉपी करें। | कॉपी झाले नाही. मजकूर निवडून स्वतः कॉपी करा. |
| `labels.copy` | Copy | कॉपी करें | कॉपी करा |
| `labels.share` | Share | साझा करें | शेअर करा |
| `labels.print` | Print | प्रिंट करें | प्रिंट करा |
| `labels.readAloud` | Read aloud | पढ़कर सुनाएँ | वाचून दाखवा |
| `labels.noVoice` | This device has no voice for this language, so the text cannot be read aloud. | इस डिवाइस में इस भाषा की आवाज़ नहीं है, इसलिए पढ़कर सुनाया नहीं जा सकता। | या उपकरणात या भाषेचा आवाज नाही, त्यामुळे वाचून दाखवता येत नाही. |
| `labels.open` | Open map | नक्शा खोलें | नकाशा उघडा |
| `labels.sources` | Source | स्रोत | स्रोत |
| `labels.situation` | What we understood | हमने क्या समझा | आम्हाला काय समजले |
| `labels.results` | Results | नतीजे | निकाल |
| `labels.doNow` | Do this now | अभी यह करें | आत्ता हे करा |
| `labels.otherHelp` | More help | और मदद | आणखी मदत |
| `labels.allSteps` | See all steps | सभी कदम देखें | सर्व पावले पाहा |
| `labels.oneStep` | One step at a time | एक-एक कदम देखें | एका वेळी एक पाऊल पाहा |
| `labels.stepOf` | Step {1} of {2} | कदम {1} / {2} | पाऊल {1} / {2} |
| `labels.next` | Next step | अगला कदम | पुढचे पाऊल |
| `labels.back` | Back | पीछे | मागे |
| `labels.stillUnknown` | Still unknown | अभी पता नहीं | अजून माहीत नाही |
| `labels.stageHeard` | Heard | सुना | ऐकले |
| `labels.stageUnderstood` | Understood | समझा | समजले |
| `labels.stageChecked` | Checked | जाँचा | तपासले |
| `labels.stageAct` | Act | करें | करा |
| `labels.stageDone` | done | पूरा | पूर्ण |
| `labels.stageFailed` | did not finish | पूरा नहीं हुआ | पूर्ण झाले नाही |
| `labels.checkedTitle` | What was checked | क्या जाँचा गया | काय तपासले |
| `labels.timing` | Understanding took {1} s and checking took {2} s, using {3}. | समझने में {1} सेकंड और जाँचने में {2} सेकंड लगे। मॉडल: {3}। | समजण्यास {1} सेकंद आणि तपासण्यास {2} सेकंद लागले. मॉडेल: {3}. |
| `labels.reflexTitle` | From your words | आपके शब्दों से | तुमच्या शब्दांवरून |
| `labels.reflexNote` | Stored first steps for the words you used. No AI is involved. | आपके शब्दों के लिए पहले से रखे कदम। इसमें AI का उपयोग नहीं है। | तुमच्या शब्दांसाठी आधीच साठवलेली पावले. यात AI वापरलेले नाही. |
| `labels.reflexReady` | First steps for your words are shown on the page. | आपके शब्दों के लिए पहले कदम पेज पर दिख रहे हैं। | तुमच्या शब्दांसाठी पहिली पावले पानावर दिसत आहेत. |
| `labels.topicsTitle` | First steps by topic | विषय के अनुसार पहले कदम | विषयानुसार पहिली पावले |
| `labels.pacerStart` | Start the push rhythm | दबाने की लय शुरू करें | दाबण्याची लय सुरू करा |
| `labels.pacerStop` | Stop the push rhythm | दबाने की लय रोकें | दाबण्याची लय थांबवा |
| `labels.pacerSound` | Beep with each push | हर बार दबाने पर बीप | प्रत्येक दाबाला बीप |
| `labels.englishOriginal` | English original | मूल अंग्रेज़ी | मूळ इंग्रजी |
| `labels.notReviewed` | Translation not yet reviewed | अनुवाद की जाँच अभी नहीं हुई है | भाषांतर अजून तपासलेले नाही |
| `labels.guidanceInEnglish` |  | प्राथमिक उपचार के कदम अभी अंग्रेज़ी में हैं, क्योंकि हिन्दी अनुवाद की जाँच किसी व्यक्ति ने नहीं की है। | प्रथमोपचाराची पावले सध्या इंग्रजीत आहेत, कारण मराठी भाषांतर अजून कोणत्याही व्यक्तीने तपासलेले नाही. |
| `labels.errorEmpty` | Add some text, a recording or a file first. | पहले कुछ लिखें, रिकॉर्ड करें या फ़ाइल जोड़ें। | आधी काही लिहा, रेकॉर्ड करा किंवा फाइल जोडा. |
| `labels.errorTooLong` | Text is too long. Keep it under {1} characters. | लिखावट बहुत लंबी है। {1} अक्षरों से कम रखें। | मजकूर खूप मोठा आहे. {1} अक्षरांपेक्षा कमी ठेवा. |
| `labels.errorTooMany` | Too many files. You can add up to {1}, including a recording. | फ़ाइलें बहुत ज़्यादा हैं। रिकॉर्डिंग मिलाकर {1} तक जोड़ सकते हैं। | फाइल खूप जास्त आहेत. रेकॉर्डिंग धरून {1} पर्यंत जोडता येतात. |
| `labels.errorType` | "{1}" is not supported. Use a JPEG, PNG, WebP, PDF or audio file. | "{1}" नहीं चलेगी। JPEG, PNG, WebP, PDF या ऑडियो फ़ाइल जोड़ें। | "{1}" चालणार नाही. JPEG, PNG, WebP, PDF किंवा ऑडिओ फाइल जोडा. |
| `labels.errorSize` | "{1}" is too large. Each file must be under {2} MB. | "{1}" बहुत बड़ी है। हर फ़ाइल {2} MB से छोटी होनी चाहिए। | "{1}" खूप मोठी आहे. प्रत्येक फाइल {2} MB पेक्षा लहान हवी. |
