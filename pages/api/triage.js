export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).end();
  }

  const { message, language } = req.body;
  
  // Medical keywords for triage (simplified for demo)
  const emergencyKeywords = {
    en: ['chest pain', 'difficulty breathing', 'severe bleeding', 'unconscious', 'heart attack', 'stroke'],
    hi: ['सीने में दर्द', 'सांस लेने में कठिनाई', 'गंभीर रक्तस्राव', 'बेहोश', 'दिल का दौरा', 'लकवा'],
  };
  
  const urgentKeywords = {
    en: ['high fever', 'broken bone', 'deep cut', 'vomiting blood', 'severe pain', 'dehydration'],
    hi: ['उच्च बुखार', 'हड्डी टूटना', 'गहरा कट', 'खून उल्टी', 'तीव्र दर्द', 'डिहाइड्रेशन'],
  };
  
  const nonUrgentKeywords = {
    en: ['cold', 'cough', 'headache', 'mild fever', 'stomach ache', 'rash'],
    hi: ['जुकाम', 'खांसी', 'सिरदर्द', 'हल्का बुखार', 'पेट दर्द', 'चकत्ते'],
  };

  let urgency = 'non-urgent';
  let response = '';
  const lang = language || 'en';
  
  // Check for emergency symptoms
  if (emergencyKeywords[lang].some(keyword => message.toLowerCase().includes(keyword))) {
    urgency = 'emergency';
    response = lang === 'hi' 
      ? "आपके लक्षणों के आधार पर, यह एक आपातकालीन स्थिति प्रतीत होती है। कृपया तुरंत 108 पर कॉल करें या नजदीकी अस्पताल जाएं। मैं आपको नजदीकी अस्पताल खोजने में मदद कर सकता हूं।"
      : "Based on your symptoms, this seems like an emergency. Please call 108 immediately or go to the nearest hospital. I can help you find the nearest hospital.";
  } 
  // Check for urgent symptoms
  else if (urgentKeywords[lang].some(keyword => message.toLowerCase().includes(keyword))) {
    urgency = 'urgent';
    response = lang === 'hi' 
      ? "आपके लक्षणों के आधार पर, आपको शीघ्र चिकित्सा ध्यान देना चाहिए। मैं आपको नजदीकी क्लिनिक या अस्पताल खोजने में मदद कर सकता हूं।"
      : "Based on your symptoms, you should seek medical attention soon. I can help you find the nearest clinic or hospital.";
  } 
  // Check for non-urgent symptoms
  else if (nonUrgentKeywords[lang].some(keyword => message.toLowerCase().includes(keyword))) {
    urgency = 'non-urgent';
    response = lang === 'hi' 
      ? "आपके लक्षणों के आधार पर, यह गैर-आपातकालीन प्रतीत होता है। आप घर पर देखभाल कर सकते हैं या डॉक्टर से नियमित अपॉइंटमेंट ले सकते हैं।"
      : "Based on your symptoms, this seems non-urgent. You can try home care remedies or schedule a routine appointment with a doctor.";
  } 
  // If no keywords match
  else {
    response = lang === 'hi' 
      ? "मुझे आपके लक्षणों के बारे में अधिक जानकारी चाहिए। कृपया अपने मुख्य लक्षण बताएं, जैसे कि दर्द, बुखार, या अन्य समस्याएं।"
      : "I need more information about your symptoms. Please describe your main symptoms, such as pain, fever, or other issues.";
  }

  // Add disclaimer
  const disclaimer = lang === 'hi' 
    ? " याद रखें, मैं एक चिकित्सा पेशेवर नहीं हूं और निदान नहीं कर सकता। कृपया उचित चिकित्सा सलाह के लिए एक डॉक्टर से परामर्श करें।"
    : " Remember, I am not a medical professional and cannot give a diagnosis. Please consult a doctor for proper medical advice.";

  res.status(200).json({ 
    response: response + disclaimer, 
    urgency 
  });
}