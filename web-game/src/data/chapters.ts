import { ChapterConfig } from '../types/game';

export const CHAPTERS: ChapterConfig[] = [
  {
    id: 'ch1_wings_of_youth',
    index: 1,
    title: {
      en: 'Ch 1: Pankhon Ki Udaan',
      hi: 'अध्याय 1: पंखों की उड़ान'
    },
    subtitle: {
      en: 'Aruna-Putra — Wings of Youth',
      hi: 'अरुण-पुत्र — बाल्यावस्था की पहली उड़ान'
    },
    biome: 'mountain_canyon',
    characterId: 'jatayu_young',
    objectiveSummary: {
      en: 'Follow brother Sampati through 5 wind currents, ride mountain thermals, and reach the cliff eyrie.',
      hi: 'बड़े भाई सम्पाती के साथ 5 वायु-चक्र पार करें और पर्वत शिखर तक पहुँचें।'
    },
    noFailState: true,
    ringCount: 5,
    finishLine: {
      position: [0, 28, -425],
      minRingsRequired: 3,
      label: { en: 'Cliff Nest Arch', hi: 'पर्वत शिखर घोंसला' },
      style: 'cliff_nest'
    },
    scrolls: [
      {
        id: 'scroll_ch1_1',
        title: { en: 'Lineage of Aruna', hi: 'अरुण का वंश' },
        lore: {
          en: 'Valmiki Ramayana (Aranya Kanda 14): Jatayu and Sampati are sons of Aruna, charioteer of Surya, and nephews of Garuda.',
          hi: 'वाल्मीकि रामायण (अरण्यकाण्ड 14): जटायु और सम्पाती सूर्य के सारथी अरुण के पुत्र तथा गरुड़ के भतीजे हैं।'
        },
        position: [18, 22, -95]
      },
      {
        id: 'scroll_ch1_2',
        title: { en: 'The Winged Brotherhood', hi: 'भाइयों की उड़ान' },
        lore: {
          en: 'From youth, Jatayu and Sampati tested their flight across mountain peaks and sacred rivers.',
          hi: 'बाल्यकाल से ही दोनों भाई पर्वतों और नदियों के ऊपर अपनी उड़ान की परीक्षा लिया करते थे।'
        },
        position: [-24, 34, -205]
      },
      {
        id: 'scroll_ch1_3',
        title: { en: 'Vayu’s Updrafts', hi: 'वायु का वरदान' },
        lore: {
          en: 'Riding warm canyon thermals let divine sky-birds soar effortlessly without tiring their wings.',
          hi: 'घाटियों की उष्ण वायु-धाराएँ दिव्य पक्षियों को बिना थके आकाश में ऊँचा उठाती हैं।'
        },
        position: [12, 46, -330]
      }
    ],
    dialogues: [
      {
        id: 'ch1_d1',
        triggerProgress: 0.02,
        speaker: { en: 'Sampati', hi: 'सम्पाती' },
        line: {
          en: 'Chhote! Hawa se ladna nahi, uske saath behna seekh!',
          hi: 'छोटे! हवा से लड़ना नहीं, उसके साथ बहना सीख!'
        },
        durationSec: 4.5,
        cameraPreset: 'side_story'
      },
      {
        id: 'ch1_d2',
        triggerProgress: 0.4,
        speaker: { en: 'Sampati', hi: 'सम्पाती' },
        line: {
          en: 'Hold Action to Sun Dive — then pull up inside the golden thermal!',
          hi: 'एक्शन दबाकर नीचे गोता लगाओ — फिर सुनहरी वायु-धारा में ऊपर उठो!'
        },
        durationSec: 4.5
      },
      {
        id: 'ch1_d3',
        triggerProgress: 0.92,
        speaker: { en: 'Young Jatayu', hi: 'बाल जटायु' },
        line: {
          en: 'Bhaiya... jab pita Aruna Surya ka rath chalate hain, kya hum Surya tak pahunch sakte hain?',
          hi: 'भैया... जब पिता अरुण सूर्य का रथ चलाते हैं, क्या हम स्वयं सूर्य तक पहुँच सकते हैं?'
        },
        durationSec: 5.0,
        cameraPreset: 'side_story'
      }
    ]
  },

  {
    id: 'ch2_surya_yatra',
    index: 2,
    title: {
      en: 'Ch 2: Surya Yatra',
      hi: 'अध्याय 2: सूर्य यात्रा'
    },
    subtitle: {
      en: 'The Solar Race & Sampati’s Shield',
      hi: 'सूर्य की दौड़ और सम्पाती का बलिदान'
    },
    biome: 'surya_sky',
    characterId: 'jatayu_youth',
    objectiveSummary: {
      en: 'Climb through 6 solar wind rings while dodging solar flares and cooling off inside mist clouds.',
      hi: 'सूर्य की तपिश और ज्वालाओं से बचते हुए शीतल बादलों के बीच 6 चक्र पार करें।'
    },
    hasHeatMechanic: true,
    ringCount: 6,
    finishLine: {
      position: [0, 88, -485],
      minRingsRequired: 4,
      label: { en: 'Solar Corona Gate', hi: 'सूर्य प्रभा द्वार' },
      style: 'solar_corona'
    },
    scrolls: [
      {
        id: 'scroll_ch2_1',
        title: { en: 'The Midday Zenith', hi: 'मध्याह्न सूर्य का तेज' },
        lore: {
          en: 'At noon, Surya’s fierce radiance scorched the atmosphere beyond what young wings could bear.',
          hi: 'मध्याह्न में सूर्य की प्रचण्ड किरणों ने दोनों भाइयों के पंखों को झुलसाना आरम्भ कर दिया।'
        },
        position: [-20, 44, -120]
      },
      {
        id: 'scroll_ch2_2',
        title: { en: 'Brother’s Living Shield', hi: 'भाई का रक्षा-कवच' },
        lore: {
          en: 'Sampati spread his huge wings above Jatayu to absorb the solar fire, sacrificing his own flight.',
          hi: 'सम्पाती ने छोटे भाई को बचाने के लिए अपने विशाल पंख सूर्य के सामने ढाल बना दिए।'
        },
        position: [22, 62, -250]
      },
      {
        id: 'scroll_ch2_3',
        title: { en: 'Fall onto Vindhyachal', hi: 'विन्ध्याचल पर पतन' },
        lore: {
          en: 'Wingless Sampati fell onto the Vindhya peaks — where he later guided Hanuman’s search party to Lanka.',
          hi: 'पंख जल जाने पर सम्पाती विन्ध्य पर्वत पर गिरे, जहाँ आगे चलकर उन्होंने हनुमान जी को लंका का मार्ग बताया।'
        },
        position: [0, 82, -390]
      }
    ],
    dialogues: [
      {
        id: 'ch2_d1',
        triggerProgress: 0.04,
        speaker: { en: 'Youth Jatayu', hi: 'युवा जटायु' },
        line: {
          en: 'Dekho bhaiya! Badal neeche reh gaye — aaj main Surya ko chhoo loonga!',
          hi: 'देखो भैया! बादल नीचे रह गए — आज मैं सूर्य को छू लूँगा!'
        },
        durationSec: 4.5
      },
      {
        id: 'ch2_d2',
        triggerProgress: 0.5,
        speaker: { en: 'Sampati', hi: 'सम्पाती' },
        line: {
          en: 'Sambhal ke Jatayu! Garmi badh rahi hai — neele badalon mein pankh thande rakh!',
          hi: 'संभल के जटायु! ताप बढ़ रहा है — नीले बादलों में अपने पंख शीतल रख!'
        },
        durationSec: 4.5
      },
      {
        id: 'ch2_d3',
        triggerProgress: 0.94,
        speaker: { en: 'Sampati', hi: 'सम्पाती' },
        line: {
          en: 'Neeche mud ja Jatayu! Main hoon na — mere rehte tujhe aanch nahi aayegi!',
          hi: 'नीचे मुड़ जा जटायु! मैं हूँ न — मेरे रहते तुझे आँच नहीं आएगी!'
        },
        durationSec: 5.5,
        cameraPreset: 'side_story'
      }
    ]
  },

  {
    id: 'ch3_panchavati',
    index: 3,
    title: {
      en: 'Ch 3: Dandakaranya',
      hi: 'अध्याय 3: दण्डकारण्य के रक्षक'
    },
    subtitle: {
      en: 'Guardian of Panchavati',
      hi: 'पंचवटी और ऋषि आश्रमों की रक्षा'
    },
    biome: 'panchavati_forest',
    characterId: 'jatayu_adult',
    objectiveSummary: {
      en: 'Patrol Panchavati skyways, use Wing Gust (Tap) to deflect dark arrows, and Talon Strike (Release Dive) to stop 5 Rakshasa scouts.',
      hi: 'पंचवटी के आकाश में गश्त करें: विंग गस्ट से बाण रोकें और टैलन स्ट्राइक से 5 राक्षस गुप्तचरों को परास्त करें।'
    },
    hasCombat: true,
    ringCount: 5,
    finishLine: {
      position: [0, 26, -455],
      minRingsRequired: 3,
      minScoutsRequired: 3,
      label: { en: 'Panchavati Ashram Dome', hi: 'पंचवटी आश्रम रक्षक गुंबद' },
      style: 'ashram_dome'
    },
    scrolls: [
      {
        id: 'scroll_ch3_1',
        title: { en: 'Dasharatha’s Friend', hi: 'महाराज दशरथ के मित्र' },
        lore: {
          en: 'Jatayu greeted Shri Ram warmly: "Know me, dear child, as your father King Dasharatha’s lifelong friend."',
          hi: 'जटायु ने श्रीराम से कहा: "हे वत्स, मुझे अपने पिता महाराज दशरथ का अभिन्न मित्र जानो।"'
        },
        position: [-26, 26, -110]
      },
      {
        id: 'scroll_ch3_2',
        title: { en: 'Oath of Janasthana', hi: 'जनस्थान की प्रतिज्ञा' },
        lore: {
          en: 'Whenever Shri Ram and Lakshmana left the ashram, aged Jatayu watched over Mata Sita from the treetops.',
          hi: 'जब श्रीराम और लक्ष्मण आश्रम से बाहर जाते, वृद्ध जटायु माता सीता की रक्षा हेतु आकाश से पहरा देते।'
        },
        position: [28, 30, -240]
      },
      {
        id: 'scroll_ch3_3',
        title: { en: 'The Golden Illusion', hi: 'मायावी स्वर्ण मृग' },
        lore: {
          en: 'Maricha took the form of a golden deer to lure Shri Ram away from Panchavati before Ravana’s arrival.',
          hi: 'रावण के षड्यंत्र से मारीच स्वर्ण मृग बनकर श्रीराम को कुटिया से दूर ले गया।'
        },
        position: [-10, 35, -365]
      }
    ],
    dialogues: [
      {
        id: 'ch3_d1',
        triggerProgress: 0.03,
        speaker: { en: 'Warrior Jatayu', hi: 'योद्धा जटायु' },
        line: {
          en: 'Putra Ram, main Maharaj Dasharath ka mitra hoon. Panchavati mein koi bhay nahi.',
          hi: 'पुत्र राम, मैं महाराज दशरथ का मित्र हूँ। पंचवटी में कोई भय नहीं।'
        },
        durationSec: 4.5
      },
      {
        id: 'ch3_d2',
        triggerProgress: 0.42,
        speaker: { en: 'Warrior Jatayu', hi: 'योद्धा जटायु' },
        line: {
          en: 'Tap Action for Wing Gust to deflect arrows — Dive & Release for Talon Strike!',
          hi: 'तीर मोड़ने के लिए टैप करें (विंग गस्ट) — गोता लगाकर छोड़ें (टैलन स्ट्राइक)!'
        },
        durationSec: 4.8
      },
      {
        id: 'ch3_d3',
        triggerProgress: 0.9,
        speaker: { en: 'Narrator', hi: 'कथावाचक' },
        line: {
          en: 'Far below, a golden deer vanishes into the mist... and a dark storm rolls over Panchavati.',
          hi: 'नीचे वन में एक स्वर्ण मृग ओझल होता है... और पंचवटी के ऊपर काले मेघ घिर आते हैं।'
        },
        durationSec: 4.8
      }
    ]
  },

  {
    id: 'ch4_pushpak_duel',
    index: 4,
    title: {
      en: 'Ch 4: Pushpak Akash-Yuddha',
      hi: 'अध्याय 4: पुष्पक आकाश-युद्ध'
    },
    subtitle: {
      en: 'The Climax Stand Against Ravana',
      hi: 'रावण से महासंग्राम — धर्म की रक्षा'
    },
    biome: 'storm_ravine',
    characterId: 'jatayu_elder',
    objectiveSummary: {
      en: 'Intercept Ravana’s golden chariot! Phase 1: Shatter his Bow. Phase 2: Break Chariot & Royal Umbrella. Phase 3: Defend Dharma.',
      hi: 'रावण का रथ रोकें! चरण 1: धनुष तोड़ें। चरण 2: रथ व छत्र ध्वस्त करें। चरण 3: अंतिम धर्म-युद्ध।'
    },
    hasCombat: true,
    hasBoss: true,
    ringCount: 0,
    scrolls: [
      {
        id: 'scroll_ch4_1',
        title: { en: 'Dharma Before Weapons', hi: 'युद्ध से पूर्व धर्म-उपदेश' },
        lore: {
          en: 'At 60,000 years of age, Jatayu first warned Ravana that abducting Mata Sita meant Lanka’s destruction.',
          hi: 'साठ हज़ार वर्ष की आयु में भी जटायु ने पहले रावण को धर्म का मार्ग चुनने की चेतावनी दी।'
        },
        position: [-22, 30, -90]
      },
      {
        id: 'scroll_ch4_2',
        title: { en: 'Shattering the Chariot', hi: 'रथ, सारथी और छत्र का नाश' },
        lore: {
          en: 'Valmiki describes Jatayu smashing Ravana’s pearl bow, slaying the steeds, and felling the royal umbrella.',
          hi: 'वाल्मीकि रामायण में जटायु ने रावण का रत्नजड़ित धनुष, रथ के अश्व, सारथी और राजछत्र चकनाचूर कर दिए।'
        },
        position: [24, 34, -195]
      },
      {
        id: 'scroll_ch4_3',
        title: { en: 'The Severed Wings', hi: 'खड्ग प्रहार' },
        lore: {
          en: 'Unhorsed and bleeding, Ravana drew his sword (Asi) and severed Jatayu’s wings and talons.',
          hi: 'रथहीन होने पर क्रोधित रावण ने खड्ग निकालकर वृद्ध जटायु के पंख काट दिए।'
        },
        position: [0, 38, -295]
      }
    ],
    dialogues: [
      {
        id: 'ch4_d1',
        triggerProgress: 0.02,
        speaker: { en: 'Elder Jatayu', hi: 'महावीर जटायु' },
        line: {
          en: 'Ravan! Ruk! Mere jeevit rehte tu Maa Sita ko nahi le ja sakta!',
          hi: 'रावण! रुक! मेरे जीवित रहते तू माँ सीता को नहीं ले जा सकता!'
        },
        durationSec: 4.5,
        cameraPreset: 'boss_lockon'
      },
      {
        id: 'ch4_d2',
        triggerProgress: 0.38,
        speaker: { en: 'Ravana', hi: 'रावण' },
        line: {
          en: 'Ek vriddh pakshi Dashanan ka maarg rokega? Apna ant dekh!',
          hi: 'एक वृद्ध पक्षी दशानन का मार्ग रोकेगा? अपना अंत देख!'
        },
        durationSec: 4.2,
        cameraPreset: 'boss_lockon'
      },
      {
        id: 'ch4_d3',
        triggerProgress: 0.72,
        speaker: { en: 'Elder Jatayu', hi: 'महावीर जटायु' },
        line: {
          en: 'Tera dhanush aur rath dono toot chuke — ab dharm ki shakti dekh!',
          hi: 'तेरा धनुष और रथ दोनों टूट चुके — अब धर्म की शक्ति देख!'
        },
        durationSec: 4.5,
        cameraPreset: 'boss_lockon'
      }
    ]
  },

  {
    id: 'ch5_moksha',
    index: 5,
    title: {
      en: 'Ch 5: Shri Ram Ki God Mein',
      hi: 'अध्याय 5: श्रीराम की गोद में (मोक्ष)'
    },
    subtitle: {
      en: 'The Final Word & Liberation',
      hi: 'अंतिम संदेश और परम गति'
    },
    biome: 'moksha_grove',
    characterId: 'jatayu_elder',
    objectiveSummary: {
      en: 'Gather your final strength, awaken 3 memories of your life, and reach Shri Ram to deliver the southern clue.',
      hi: 'अंतिम शक्ति जुटाकर 3 स्मृति-ज्योति जगाएँ और श्रीराम तक दक्षिण दिशा का संदेश पहुँचाएँ।'
    },
    noFailState: true,
    noInterstitialZone: true, // Strictly protected from ads
    ringCount: 3,
    finishLine: {
      position: [0, 12, -210],
      minRingsRequired: 3,
      label: { en: 'Shri Ram Banyan Glade', hi: 'श्रीराम वटवृक्ष मोक्ष स्थल' },
      style: 'moksha_banyan'
    },
    scrolls: [
      {
        id: 'scroll_ch5_1',
        title: { en: 'The Crucial Clue', hi: 'दक्षिण दिशा का संकेत' },
        lore: {
          en: 'Jatayu’s dying words revealed Ravana’s identity and the southern direction of Mata Sita’s abduction.',
          hi: 'अंतिम श्वास में जटायु ने ही श्रीराम को बताया कि रावण माता सीता को दक्षिण दिशा में ले गया है।'
        },
        position: [-8, 12, -55]
      },
      {
        id: 'scroll_ch5_2',
        title: { en: 'A Son’s Antyeshti', hi: 'पुत्र समान अंतिम संस्कार' },
        lore: {
          en: 'Shri Ram wept as for King Dasharatha and personally performed Jatayu’s funeral rites.',
          hi: 'श्रीराम ने महाराज दशरथ के समान शोक मनाते हुए स्वयं जटायु का अंतिम संस्कार किया।'
        },
        position: [9, 12, -110]
      },
      {
        id: 'scroll_ch5_3',
        title: { en: 'Vinda Muhurta Moksha', hi: 'विन्द मुहूर्त में मोक्ष' },
        lore: {
          en: 'Passing away in Shri Ram’s lap after defending dharma granted Jatayu immediate Moksha.',
          hi: 'धर्म रक्षा के उपरांत श्रीराम की गोद में प्राण त्यागने से जटायु को तत्काल मोक्ष प्राप्त हुआ।'
        },
        position: [0, 12, -165]
      }
    ],
    dialogues: [
      {
        id: 'ch5_d1',
        triggerProgress: 0.05,
        speaker: { en: 'Elder Jatayu', hi: 'महावीर जटायु' },
        line: {
          en: 'Prabhu... mera rakt bhoomi par gira hai... par mera sankalp abhi shesh hai...',
          hi: 'प्रभु... मेरा रक्त भूमि पर गिरा है... पर मेरा संकल्प अभी शेष है...'
        },
        durationSec: 4.5,
        cameraPreset: 'moksha'
      },
      {
        id: 'ch5_d2',
        triggerProgress: 0.85,
        speaker: { en: 'Elder Jatayu', hi: 'महावीर जटायु' },
        line: {
          en: 'Prabhu... Ravan Maa Sita ko lekar Dakshin disha ki or gaya hai...',
          hi: 'प्रभु... रावण माँ सीता को लेकर दक्षिण दिशा की ओर गया है...'
        },
        durationSec: 5.0,
        cameraPreset: 'moksha'
      },
      {
        id: 'ch5_d3',
        triggerProgress: 0.96,
        speaker: { en: 'Shri Ram', hi: 'श्रीराम' },
        line: {
          en: 'Hey pitritulya Jatayu! Tumhara balidaan amar rahega. Main tumhe param Moksha pradaan karta hoon.',
          hi: 'हे पितृतुल्य जटायु! तुम्हारा बलिदान अमर रहेगा। मैं तुम्हें परम मोक्ष प्रदान करता हूँ।'
        },
        durationSec: 6.0,
        cameraPreset: 'moksha'
      }
    ]
  },

  {
    id: 'endless_sky_trial',
    index: 0,
    title: {
      en: 'Endless Sky Trial',
      hi: 'अनंत आकाश यात्रा'
    },
    subtitle: {
      en: 'Panchavati Patrol & Shards Run',
      hi: 'दैनिक उड़ान व पंख-मुद्रा संग्राम'
    },
    biome: 'endless_sky',
    characterId: 'jatayu_elder',
    objectiveSummary: {
      en: 'Soar infinitely through wind rings, thermals, and sky patrols with any unlocked hero to earn Feather Shards!',
      hi: 'किसी भी पात्र के साथ अनंत आकाश में चक्र और वायु-धाराएँ पार कर स्वर्ण मुद्राएँ अर्जित करें।'
    },
    isEndless: true,
    hasCombat: true,
    ringCount: 999,
    scrolls: [],
    dialogues: [
      {
        id: 'endless_d1',
        triggerProgress: 0.01,
        speaker: { en: 'Sky Guardian', hi: 'आकाश रक्षक' },
        line: {
          en: 'Chain wind rings and thermals for high-speed multipliers!',
          hi: 'लगातार वायु-चक्र पार कर अपनी गति और अंक बढ़ाएँ!'
        },
        durationSec: 4.0
      }
    ]
  }
];

export function getChapterByIndex(index: number): ChapterConfig {
  return CHAPTERS.find((c) => c.index === index) ?? CHAPTERS[0];
}
