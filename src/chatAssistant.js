import { getClinicCopy } from './translations.js'

const urgentTerms = ['chest pain', 'difficulty breathing', 'trouble breathing', 'cannot breathe', 'sudden weakness', 'face drooping', 'loss of bladder', 'loss of bowel', 'major accident', 'severe injury', 'सीने में दर्द', 'सांस लेने में कठिनाई', 'अचानक कमजोरी', 'चेहरा टेढ़ा', 'गंभीर चोट', 'छातीत दुखणे', 'श्वास घेण्यास त्रास', 'अचानक अशक्तपणा', 'चेहरा वाकडा', 'गंभीर दुखापत']

const replies = {
  en: {
    urgent: 'This may need urgent medical attention. Please contact local emergency services or go to the nearest emergency department now. I can’t assess emergencies in chat.',
    hours: 'The clinic is open',
    address: 'The clinic is at',
    directions: 'You can use the Get Directions link in the Contact section.',
    phone: 'You can call',
    whatsapp: 'or contact the clinic on WhatsApp at',
    therapist: 'is the physiotherapist at the centre. The listed qualifications are',
    services: 'The listed services include:',
    listed: 'is listed under',
    conditions: 'conditions the centre treats. Whether a particular treatment is suitable depends on an in-person assessment; please contact the clinic to discuss your situation.',
    conditionsList: 'The centre lists these conditions:',
    general: 'Physiotherapy uses individualized assessment and movement-based care to work on mobility, strength, balance, coordination and function. What is appropriate depends on the person and their condition, so a physiotherapist should assess individual symptoms. I can share the centre’s listed services or help you contact the clinic.',
    fallback: 'I can help with clinic hours, location, phone, listed services and conditions, or general physiotherapy information. I can’t diagnose symptoms or recommend a personal treatment plan. For individual advice, please speak with a physiotherapist.',
  },
  hi: {
    urgent: 'यह आपातकालीन चिकित्सा स्थिति हो सकती है। कृपया तुरंत स्थानीय आपातकालीन सेवा से संपर्क करें या नज़दीकी आपातकालीन विभाग जाएँ। मैं चैट में आपात स्थिति का आकलन नहीं कर सकता।',
    hours: 'क्लिनिक का समय है:',
    address: 'क्लिनिक का पता है:',
    directions: 'रास्ते के लिए संपर्क अनुभाग में “रास्ता देखें” लिंक खोलें।',
    phone: 'आप इस नंबर पर कॉल कर सकते हैं:',
    whatsapp: 'या इसी नंबर पर WhatsApp संदेश भेज सकते हैं:',
    therapist: 'केंद्र की फिजियोथेरेपिस्ट हैं। उनकी बताई गई योग्यताएँ हैं:',
    services: 'केंद्र में उपलब्ध सेवाएँ:',
    listed: 'केंद्र द्वारा उपचार की जाने वाली समस्याओं में शामिल है:',
    conditions: 'किसी व्यक्ति के लिए कौन-सा उपचार उपयुक्त है, यह व्यक्तिगत जाँच के बाद तय होता है। अपनी स्थिति पर चर्चा करने के लिए क्लिनिक से संपर्क करें।',
    conditionsList: 'केंद्र इन समस्याओं का पुनर्वास करता है:',
    general: 'फिजियोथेरेपी में व्यक्ति की स्थिति का आकलन करके गतिशीलता, शक्ति, संतुलन, समन्वय और दैनिक कार्यों पर काम किया जाता है। उपयुक्त देखभाल व्यक्ति और उसकी स्थिति पर निर्भर करती है, इसलिए लक्षणों का आकलन फिजियोथेरेपिस्ट से करवाएँ। मैं केंद्र की सेवाओं की जानकारी दे सकता हूँ या संपर्क करने में मदद कर सकता हूँ।',
    fallback: 'मैं क्लिनिक के समय, पते, फ़ोन, उपलब्ध सेवाओं और समस्याओं या सामान्य फिजियोथेरेपी की जानकारी दे सकता हूँ। मैं रोग की पहचान या व्यक्तिगत उपचार योजना नहीं दे सकता। व्यक्तिगत सलाह के लिए फिजियोथेरेपिस्ट से बात करें।',
  },
  mr: {
    urgent: 'ही आपत्कालीन वैद्यकीय स्थिती असू शकते. कृपया त्वरित स्थानिक आपत्कालीन सेवांशी संपर्क करा किंवा जवळच्या आपत्कालीन विभागात जा. मी चॅटमध्ये आपत्कालीन स्थितीचे मूल्यांकन करू शकत नाही.',
    hours: 'क्लिनिकची वेळ:',
    address: 'क्लिनिकचा पत्ता:',
    directions: 'मार्ग पाहण्यासाठी संपर्क विभागातील “मार्ग पाहा” लिंक वापरा.',
    phone: 'तुम्ही या क्रमांकावर फोन करू शकता:',
    whatsapp: 'किंवा याच क्रमांकावर WhatsApp संदेश पाठवू शकता:',
    therapist: 'या केंद्राच्या फिजिओथेरपिस्ट आहेत. त्यांची नमूद पात्रता:',
    services: 'केंद्रात उपलब्ध सेवा:',
    listed: 'केंद्रात उपचारासाठी नमूद केलेल्या समस्यांमध्ये समाविष्ट आहे:',
    conditions: 'एखाद्या व्यक्तीसाठी कोणता उपचार योग्य आहे हे प्रत्यक्ष तपासणीनंतर ठरते. तुमच्या परिस्थितीबद्दल चर्चा करण्यासाठी क्लिनिकशी संपर्क करा.',
    conditionsList: 'केंद्रात या समस्यांसाठी पुनर्वसन दिले जाते:',
    general: 'फिजिओथेरपीमध्ये व्यक्तीच्या स्थितीचे मूल्यांकन करून हालचाल, ताकद, संतुलन, समन्वय आणि दैनंदिन कार्यांवर काम केले जाते. योग्य उपचार व्यक्ती आणि तिच्या स्थितीवर अवलंबून असतात; लक्षणांचे मूल्यांकन फिजिओथेरपिस्टकडून करून घ्या. मी केंद्रातील सेवा सांगू शकतो किंवा संपर्कासाठी मदत करू शकतो.',
    fallback: 'मी क्लिनिकची वेळ, पत्ता, फोन, उपलब्ध सेवा आणि समस्या किंवा सर्वसाधारण फिजिओथेरपीची माहिती देऊ शकतो. मी निदान किंवा वैयक्तिक उपचार योजना देऊ शकत नाही. वैयक्तिक सल्ल्यासाठी फिजिओथेरपिस्टशी बोला.',
  },
}

export function localClinicReply(question, language = 'en') {
  const clinic = getClinicCopy(language)
  const text = replies[language] || replies.en
  const query = question.toLowerCase().trim()

  if (urgentTerms.some((term) => query.includes(term))) {
    return text.urgent
  }

  if (/(hour|open|close|sunday|when.*visit|timing|समय|कब खुल|रविवार|समय|वेळ|कधी|रविवार|सुरू)/.test(query)) {
    return `${text.hours} ${clinic.hours}.`
  }

  if (/(where|address|location|direction|find the clinic|पता|कहाँ|लोकेशन|रास्ता|पत्ता|कुठे|ठिकाण|मार्ग)/.test(query)) {
    return `${text.address} ${clinic.address}. ${text.directions}`
  }

  if (/(phone|call|contact|whatsapp|number|फ़ोन|फोन|संपर्क|व्हाट्सएप|क्रमांक)/.test(query)) {
    return `${text.phone} ${clinic.phoneDisplay} ${text.whatsapp} ${clinic.phoneDisplay}.`
  }

  if (/(physiotherapist|therapist|doctor|who.*(treat|work|clinic)|siddhi|qualification|फिजियोथेरेपिस्ट|चिकित्सक|डॉक्टर|योग्यता|फिजिओथेरपिस्ट|डॉक्टर|पात्रता)/.test(query)) {
    return `${clinic.physiotherapist.name} ${text.therapist} ${clinic.physiotherapist.qualifications}. ${clinic.physiotherapist.introduction}`
  }

  if (/(service|offer|provide|treatment|what can you help|सेवा|उपलब्ध|सुविधा)/.test(query)) {
    return `${text.services} ${clinic.services.join('; ')}.`
  }

  const condition = clinic.conditions.find((category) => {
    const categoryMatch = query.includes(category.title.toLowerCase())
    const itemMatch = category.items.some((item) => query.includes(item.toLowerCase()))
    return categoryMatch || itemMatch
  })
  if (condition) {
    const matchingItem = condition.items.find((item) => query.includes(item.toLowerCase()))
    return matchingItem
      ? `${matchingItem} ${text.listed} ${condition.title}. ${text.conditions}`
      : `${text.conditionsList} ${condition.title}: ${condition.items.join('; ')}.`
  }

  if (/(physio|physiotherapy|rehabilitation|exercise|pain|recover|recovery|फिजियो|पुनर्वास|व्यायाम|दर्द|फिजिओ|पुनर्वसन|व्यायाम|वेदना)/.test(query)) {
    return text.general
  }

  return text.fallback
}
