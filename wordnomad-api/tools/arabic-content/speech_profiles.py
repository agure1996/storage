"""How locals really talk: the speech profiles for Khaleeji and Egyptian, and the Cairo conversation scenes.

    python3 speech_profiles.py ../../src/main/resources/content/ar-SA/en-GB/conversation.json

Writes them into conversation.json (profiles, the Cairo scenes, and the dialect of every scene), keeping the rest.
A phrase is (text, transliteration, meaning, reply or None, reply transliteration or None, note or None).
Local speech is written without vowel marks, as locals write it; the transliteration carries the pronunciation.
"""
import json
import sys

SECTION_TITLES = {
    "greetings": "Greetings and their replies",
    "address": "Calling people",
    "reactions": "Reactions and little words",
    "blessings": "Everyday blessings",
    "politeness": "Politeness and hospitality",
    "loanwords": "Borrowed words",
    "avoid": "Say this, not that",
}

KHALEEJI = {
    "dialect": "ar-AE",
    "summary": "Gulf Arabic as Saudis and Emiratis share it: warm, generous with greetings and blessings, quick to welcome you. ق is usually said g (قهوة, gahwa).",
    "habits": [
        "Greetings come in pairs: every greeting has a fixed, warmer reply, and saying more back is expected (هلا → هلا والله).",
        "One greeting asks how you are several times (شلونك؟ شلون الأهل؟ عساك طيب؟): answer each with الحمد لله.",
        "Hospitality first: guests hear حياك or يا هلا and are offered coffee and dates. Refusing once is polite; the host insists.",
        "God is in everyday talk: إن شاء الله for any plan, ما شاء الله for praise, الحمد لله after 'how are you'.",
        "Respect follows age: طال عمرك to elders and officials, يا خوي and يا أختي between equals.",
        "English slips in for modern life: okay, sorry, weekend, mall.",
    ],
    "sections": {
        "greetings": [
            ("السلام عليكم", "as-salāmu ʿalēkum", "Peace be upon you", "وعليكم السلام", "wa ʿalēkum as-salām", "The standard greeting: entering a shop, a majlis, or meeting anyone."),
            ("هلا", "halā", "Hi", "هلا والله", "halā wallāh", "Answer with more warmth than you were given."),
            ("صباح الخير", "ṣabāḥ il-khēr", "Good morning", "صباح النور", "ṣabāḥ in-nūr", None),
            ("مساء الخير", "masāʾ il-khēr", "Good evening", "مساء النور", "masāʾ in-nūr", None),
            ("شلونك؟", "shlōnak?", "How are you?", "بخير الله يسلمك", "bkhēr, allāh ysallmak", "To a woman: shlōnik. The reply means 'fine, God keep you'."),
            ("كيف حالك؟", "kēf ḥālak?", "How are you?", "الحمد لله، وانت؟", "il-ḥamdu lillāh, w-inta?", None),
            ("حياك الله", "ḥayyāk allāh", "Welcome (God greet you)", "الله يحييك", "allāh yḥayyīk", "Said to a guest or a customer."),
            ("مع السلامة", "maʿ as-salāma", "Goodbye", "الله يسلمك", "allāh ysallmak", None),
            ("في أمان الله", "fī amān illāh", "Goodbye (in God's safety)", "في أمان الكريم", "fī amān il-karīm", None),
        ],
        "address": [
            ("يا خوي", "yā khūy", "brother, mate", None, None, "To a man about your age, even a stranger."),
            ("يا أختي", "yā ukhti", "sister", None, None, "To a woman, politely."),
            ("يا الغالي", "yā l-ghāli", "my dear", None, None, "Warm, to a friend."),
            ("طال عمرك", "ṭāl ʿumrak", "may your life be long", None, None, "Respectful: to elders, officials and customers."),
            ("يا شيخ", "yā shēkh", "sir", None, None, "Respect, and friendly between men."),
            ("يا عمي", "yā ʿammi", "uncle", None, None, "To an older man, even one you don't know."),
            ("يا خالة", "yā khāla", "auntie", None, None, "To an older woman."),
        ],
        "reactions": [
            ("والله؟", "wallāh?", "Really?", None, None, None),
            ("زين", "zēn", "good, okay", None, None, None),
            ("تمام", "tamām", "fine, perfect", None, None, None),
            ("يعني", "yaʿni", "I mean, like", None, None, "The everyday filler while you think."),
            ("أكيد", "akīd", "sure", None, None, None),
            ("يا سلام", "yā salām", "wow, how nice", None, None, None),
            ("ما عليه", "mā ʿalēh", "never mind, no worries", None, None, None),
            ("خلاص", "khalāṣ", "done, that's it, enough", None, None, None),
            ("يالله", "yalla", "come on, let's go", None, None, None),
        ],
        "blessings": [
            ("إن شاء الله", "in shāʾ allāh", "God willing", None, None, "With any future plan, even 'see you tomorrow'."),
            ("ما شاء الله", "mā shāʾ allāh", "what God has willed", None, None, "When praising a person, a child or a home, so the praise carries no envy."),
            ("الحمد لله", "il-ḥamdu lillāh", "praise God", None, None, "The answer to 'how are you', and after a meal."),
            ("يعطيك العافية", "yaʿṭīk il-ʿāfya", "God give you strength", "الله يعافيك", "allāh yʿāfīk", "Thanks someone for their work: a waiter, a driver, a colleague."),
            ("بسم الله", "bismillāh", "in God's name", None, None, "Before eating, starting something, or offering food."),
            ("عساك طيب", "ʿasāk ṭayyib", "I hope you're well", "الحمد لله، وانت بعد", "il-ḥamdu lillāh, w-inta baʿad", None),
            ("الله يرحمه", "allāh yarḥamuh", "God rest his soul", None, None, "When someone mentions a person who has died."),
        ],
        "politeness": [
            ("تفضل", "tfaḍḍal", "please, go ahead, come in", None, None, "To a woman: tfaḍḍali."),
            ("لو سمحت", "law samaḥt", "excuse me, please", None, None, None),
            ("مشكور", "mashkūr", "thanks", "العفو", "il-ʿafu", "To a woman: mashkūra."),
            ("أبشر", "abshir", "sure thing, consider it done", None, None, "The very Gulf answer to a request, from shop staff and friends."),
            ("على راسي", "ʿala rāsi", "gladly ('on my head')", None, None, None),
            ("ما قصرت", "mā gaṣṣart", "you did more than enough", None, None, "Warm thanks for help or hospitality."),
            ("السموحة", "is-samūḥa", "sorry, excuse me", None, None, None),
            ("تبي قهوة؟", "tabi gahwa?", "Would you like coffee?", None, None, "Guests are offered coffee. Gently shake the cup when you've had enough."),
        ],
        "loanwords": [
            ("أوكي", "ōkē", "okay", None, None, None),
            ("سوري", "sōri", "sorry", None, None, None),
            ("ويكند", "wīkend", "weekend", None, None, None),
            ("مول", "mōl", "mall", None, None, None),
            ("موبايل", "mobāyl", "mobile phone", None, None, None),
            ("باي", "bāy", "bye", None, None, None),
        ],
        "avoid": [
            ("ماذا", "mādhā", "what (MSA)", None, None, "Say وش (wish) or شو (shū)."),
            ("أريد", "urīd", "I want (MSA)", None, None, "Say أبي (abi)."),
            ("الآن", "al-ān", "now (MSA)", None, None, "Say الحين (il-ḥīn)."),
            ("جدا", "jiddan", "very (MSA)", None, None, "Say وايد (wāyid) or مرة (marra)."),
            ("إيه", "ēh", "what (Egyptian)", None, None, "In the Gulf إيه means 'yes'. For 'what', say وش."),
            ("عايز", "ʿāyiz", "I want (Egyptian)", None, None, "Say أبي (abi)."),
        ],
    },
}

EGYPTIAN = {
    "dialect": "ar-EG",
    "summary": "Cairo Arabic, the dialect most Arabs know from films and TV: fast, playful and full of warm titles. ج is said g (gamīl) and ق is a catch in the throat (ʾahwa); both are written as in MSA.",
    "habits": [
        "Replies outdo the greeting: صباح الخير gets صباح النور or صباح الفل, and أهلا gets أهلا بيك.",
        "Everyone gets a title: strangers are باشا, أستاذ or حضرتك; older people are حاج, حاجة or عم; in shops يا فندم.",
        "Humour and teasing are normal, even with shopkeepers, and a joke usually helps a deal.",
        "Haggling is expected at markets and in taxis without a meter: start low, smile, and walk away slowly.",
        "God is in everyday talk: إن شاء الله, الحمد لله, and thanks are often a blessing back (ربنا يخليك).",
        "'Not' wraps the verb: ما…ش around verbs (مبحبش, I don't like) and مش before everything else (مش عارف).",
        "English and French slip in: ميرسي, أوكيه, سوري, بونسوار.",
    ],
    "sections": {
        "greetings": [
            ("السلام عليكم", "is-salāmu ʿalēkum", "Peace be upon you", "وعليكم السلام", "wi ʿalēkum is-salām", None),
            ("أهلا", "ahlan", "Hi", "أهلا بيك", "ahlan bīk", "To a woman: ahlan bīki."),
            ("صباح الخير", "ṣabāḥ il-khēr", "Good morning", "صباح النور", "ṣabāḥ in-nūr", "Friends say صباح الفل (ṣabāḥ il-full, 'a jasmine morning')."),
            ("مساء الخير", "masāʾ il-khēr", "Good evening", "مساء النور", "masāʾ in-nūr", None),
            ("إزيك؟", "izzayyak?", "How are you?", "الحمد لله، كويس", "il-ḥamdu lillāh, kwayyis", "To a woman: izzayyik."),
            ("عامل إيه؟", "ʿāmil ēh?", "How are you doing?", "تمام، الحمد لله", "tamām, il-ḥamdu lillāh", "To a woman: ʿamla ēh?"),
            ("أخبارك إيه؟", "akhbārak ēh?", "What's your news?", "كله تمام", "kullu tamām", None),
            ("مع السلامة", "maʿa s-salāma", "Goodbye", "الله يسلمك", "allāh yisallimak", None),
            ("تصبح على خير", "tiṣbaḥ ʿala khēr", "Good night", "وانت من أهله", "w-inta min ahlu", "The reply means 'and you are one of its people'."),
        ],
        "address": [
            ("يا باشا", "ya bāsha", "boss, sir", None, None, "Friendly, to any man."),
            ("حضرتك", "ḥaḍritak", "you (polite)", None, None, "To strangers, customers and elders. To a woman: ḥaḍritik."),
            ("يا أستاذ", "ya ustāz", "sir", None, None, "To a man you don't know."),
            ("يا فندم", "ya fandim", "sir, madam", None, None, "Very polite, in shops and offices. On its own, فندم? means 'pardon?'."),
            ("يا حاج", "ya ḥāgg", "to an older man", None, None, "To an older woman: ya ḥagga."),
            ("يا عم", "ya ʿamm", "mate, uncle", None, None, "Friendly, to a man."),
            ("يا ست الكل", "ya sitt il-kull", "'lady of all'", None, None, "Warm, to a woman, especially an older one."),
            ("يا حبيبي", "ya ḥabībi", "my dear", None, None, "Between friends, all the time."),
            ("يا معلم", "ya miʿallim", "chief", None, None, "To a driver, a craftsman or a café owner."),
        ],
        "reactions": [
            ("بجد؟", "bi-gadd?", "Seriously?", None, None, None),
            ("يا سلام", "ya salām", "wow", None, None, "Also sarcastic, by tone."),
            ("طب", "ṭab", "well, OK then", None, None, None),
            ("ماشي", "māshi", "fine, OK", None, None, None),
            ("خلاص", "khalāṣ", "OK, done, enough", None, None, None),
            ("تمام", "tamām", "perfect", None, None, None),
            ("أوي", "ʾawi", "very", None, None, "After the word: حلو أوي, very nice."),
            ("معلش", "maʿlesh", "never mind, sorry", None, None, None),
            ("إيه ده", "ēh da", "what's this?!", None, None, "Surprise, good or bad."),
            ("عيب", "ʿēb", "shame on you", None, None, "Playful scolding, or refusing payment from a guest."),
        ],
        "blessings": [
            ("إن شاء الله", "in shāʾ allāh", "God willing", None, None, "With any plan."),
            ("الحمد لله", "il-ḥamdu lillāh", "praise God", None, None, None),
            ("ما شاء الله", "ma shāʾ allāh", "what God has willed", None, None, "When praising someone or something."),
            ("ربنا يخليك", "rabbina yikhallīk", "God keep you", None, None, "Warm thanks."),
            ("ربنا معاك", "rabbina maʿāk", "God be with you", None, None, "Encouragement, or a goodbye before something hard."),
            ("يا رب", "ya rabb", "please God", None, None, "Hoping for something."),
            ("بسم الله", "bismillāh", "in God's name", None, None, None),
            ("الله يرحمه", "allāh yirḥamu", "God rest his soul", None, None, None),
        ],
        "politeness": [
            ("لو سمحت", "law samaḥt", "excuse me, please", None, None, "To a woman: law samaḥti."),
            ("اتفضل", "itfaḍḍal", "please, here you are, come in", None, None, "To a woman: itfaḍḍali."),
            ("شكرا", "shukran", "thanks", "العفو", "il-ʿafw", None),
            ("متشكر", "mutshakkir", "thank you", "العفو", "il-ʿafw", "A woman says mutshakkira."),
            ("من فضلك", "min faḍlak", "please", None, None, "For a polite request."),
            ("ولا يهمك", "wala yhimmak", "don't worry about it", None, None, "The answer to thanks or sorry."),
            ("تحت أمرك", "taḥt amrak", "at your service", None, None, None),
            ("لا والله ما ينفع", "la wallāhi ma yinfaʿ", "no really, I couldn't", None, None, "Offers and payment are refused once or twice out of politeness. Insist, and they accept."),
        ],
        "loanwords": [
            ("أوكيه", "okē", "okay", None, None, None),
            ("ميرسي", "mersi", "thanks", None, None, "From French; very common."),
            ("سوري", "sori", "sorry", None, None, None),
            ("باي", "bāy", "bye", None, None, None),
            ("أسانسير", "asansēr", "lift", None, None, "From French ascenseur."),
            ("بونسوار", "bonswār", "good evening", None, None, "From French; a bit playful."),
        ],
        "avoid": [
            ("ماذا", "mādhā", "what (MSA)", None, None, "Say إيه (ēh), after the verb: عايز إيه؟"),
            ("أين", "ayna", "where (MSA)", None, None, "Say فين (fēn), at the end: السوق فين؟"),
            ("الآن", "al-ān", "now (MSA)", None, None, "Say دلوقتي (dilwaʾti)."),
            ("أريد", "urīd", "I want (MSA)", None, None, "Say عايز (ʿāyiz); a woman says عايزة."),
            ("وش", "wish", "what (Gulf)", None, None, "Egyptians say إيه."),
            ("أبي", "abi", "I want (Gulf)", None, None, "In Egypt it sounds like 'my father'. Say عايز."),
            ("زين", "zēn", "good (Gulf)", None, None, "Say كويس (kwayyis)."),
        ],
    },
}

CAIRO_SCENES = [
    {"id": "koshary", "label": "في محل الكشري", "partner": "عم سيد", "partnerVoice": "MALE", "place": "Koshary shop, Downtown Cairo",
     "goal": "Order koshary (small or large, with or without extras), ask how much it is, and pay.",
     "role": "Am Sayed, a fast, joking koshary seller in Downtown Cairo. Ask small or large, offer extra fried onions or hot sauce, say the price, and send the learner off with a blessing.",
     "openingLine": "أهلا يا باشا! كشري صغير ولا كبير؟", "openingTranslation": "Hi boss! Small or large koshary?"},
    {"id": "taksi-masr", "label": "في التاكسي", "partner": "عم حسن", "partnerVoice": "MALE", "place": "Taxi, Cairo",
     "goal": "Say where you want to go, agree a price before you set off, and chat about the traffic.",
     "role": "Am Hassan, a chatty Cairo taxi driver with no meter. Ask where to, name a price that is a bit high, accept a little less after friendly haggling, complain cheerfully about the traffic, then say goodbye.",
     "openingLine": "اتفضل يا أستاذ، على فين إن شاء الله؟", "openingTranslation": "Please, sir, where to, God willing?"},
    {"id": "metro", "label": "في المترو", "partner": "منى", "partnerVoice": "FEMALE", "place": "Metro station, Cairo",
     "goal": "Ask how to get to Tahrir Square, which line and stop, and buy a ticket.",
     "role": "Mona, a helpful woman working at a Cairo metro ticket window. Explain the stop (Sadat, for Tahrir) and the line, sell a ticket, say the price, and wish a good trip.",
     "openingLine": "أيوه يا فندم، أقدر أساعدك في إيه؟", "openingTranslation": "Yes, sir/madam, how can I help you?"},
    {"id": "khan", "label": "في خان الخليلي", "partner": "الحاج محمود", "partnerVoice": "MALE", "place": "Khan el-Khalili bazaar, Cairo",
     "goal": "Ask the price of a lantern, haggle it down, and buy it.",
     "role": "Hagg Mahmoud, a charming old trader in Khan el-Khalili selling lanterns and souvenirs. Start with a high price, haggle with humour, give a final 'special' price, and thank the learner warmly.",
     "openingLine": "اتفضل، اتفرج براحتك! الفانوس ده عاجبك؟", "openingTranslation": "Come in, look around as you like! Do you like this lantern?"},
    {"id": "kushk", "label": "في الكشك", "partner": "عم رمضان", "partnerVoice": "MALE", "place": "Street kiosk, Cairo",
     "goal": "Buy a cold drink and phone credit, and check the total.",
     "role": "Am Ramadan, an easy-going kiosk owner on a Cairo street. Ask what the learner wants, ask which network for the phone credit, add up the total, and give the change with a joke.",
     "openingLine": "أؤمر يا باشا، عايز إيه؟", "openingTranslation": "At your service, boss, what do you want?"},
    {"id": "geran", "label": "الجيران", "partner": "دينا", "partnerVoice": "FEMALE", "place": "New neighbour, Maadi, Cairo",
     "goal": "Say your name, where you are from, what you do, and how long you have lived here.",
     "role": "Dina, a friendly new neighbour in Maadi, Cairo, getting to know the learner: name, where they are from, their work, how long they have been in Cairo. Invite them for tea, then say goodbye.",
     "openingLine": "أهلا! أنا دينا، جارتك الجديدة. اسمك إيه؟", "openingTranslation": "Hi! I'm Dina, your new neighbour. What's your name?"},
    {"id": "dardasha", "label": "دردشة", "partner": "كريم", "partnerVoice": "MALE", "place": "Café, Zamalek, Cairo",
     "goal": "Talk about anything you like for a few messages.",
     "role": "Karim, a relaxed young Cairene at a café in Zamalek who is happy to chat about anything: follow the learner's lead, react, joke a little, and share something about himself.",
     "openingLine": "أهلا! عامل إيه النهارده؟ نتكلم في إيه؟", "openingTranslation": "Hi! How are you doing today? What shall we talk about?"},
]


def profile(p):
    sections = []
    for sid, phrases in p["sections"].items():
        items = []
        for text, translit, meaning, reply, reply_translit, note in phrases:
            item = {"text": text, "transliteration": translit, "meaning": meaning}
            if reply:
                item["reply"] = reply
                item["replyTransliteration"] = reply_translit
            if note:
                item["note"] = note
            items.append(item)
        sections.append({"id": sid, "title": SECTION_TITLES[sid], "phrases": items})
    return {"dialect": p["dialect"], "summary": p["summary"], "habits": p["habits"], "sections": sections}


def main(path):
    with open(path, encoding="utf-8") as f:
        guide = json.load(f)
    cairo_ids = {s["id"] for s in CAIRO_SCENES}
    gulf = [dict(s, dialect="ar-AE") for s in guide["scenes"] if s["id"] not in cairo_ids]
    guide["scenes"] = gulf + [dict(s, dialect="ar-EG") for s in CAIRO_SCENES]
    guide["profiles"] = [profile(KHALEEJI), profile(EGYPTIAN)]
    for style in guide["styles"]:
        if style["id"] == "masri":
            style["rule"] = ("Speak clear, simple Egyptian Arabic as spoken in Cairo (e.g. إزيك، عامل إيه، عايز/عايزة، إيه، فين، كويس، دلوقتي، أوي، ماشي، تمام), "
                             "like a patient, friendly Cairene. Avoid heavy slang.")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(guide, f, ensure_ascii=False, indent=2)
        f.write("\n")
    phrases = sum(len(s["phrases"]) for p in guide["profiles"] for s in p["sections"])
    print(f"{len(gulf)} Gulf scenes, {len(CAIRO_SCENES)} Cairo scenes, 2 profiles with {phrases} phrases")


if __name__ == "__main__":
    main(sys.argv[1])
