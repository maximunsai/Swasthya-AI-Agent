// Mock database of government health schemes
const schemes = [
  {
    id: 1,
    name: 'Ayushman Bharat (PM-JAY)',
    nameHi: 'आयुष्मान भारत (पीएम-जेएवाई)',
    description: 'Provides health coverage up to ₹5 lakh per family per year for secondary and tertiary care hospitalization.',
    descriptionHi: 'प्रति परिवार प्रति वर्ष 5 लाख रुपये तक का स्वास्थ्य कवरेज प्रदान करता है।',
    eligibility: 'Available to families based on deprivation criteria in the SECC database.',
    eligibilityHi: 'SECC डेटाबेस में गरीबी मानदंडों के आधार पर परिवारों के लिए उपलब्ध है।',
    documents: ['Aadhaar card', 'Ration card', 'Income certificate'],
    documentsHi: ['आधार कार्ड', 'राशन कार्ड', 'आय प्रमाण पत्र'],
    incomeLimit: 500000,
    requiresRationCard: true
  },
  {
    id: 2,
    name: 'Aarogyasri (Telangana)',
    nameHi: 'आरोग्यश्री (तेलंगाना)',
    description: 'Provides financial assistance to families living below poverty line for treatment of serious ailments.',
    descriptionHi: 'गंभीर बीमारियों के इलाज के लिए गरीबी रेखा से नीचे जीवन जीने वाले परिवारों को वित्तीय सहायता प्रदान करता है।',
    eligibility: 'White ration card holders and families with annual income below ₹2.5 lakh in rural areas and ₹3 lakh in urban areas.',
    eligibilityHi: 'सफेद राशन कार्ड धारक और ग्रामीण क्षेत्रों में 2.5 लाख रुपये और शहरी क्षेत्रों में 3 लाख रुपये से कम वार्षिक आय वाले परिवार।',
    documents: ['White ration card', 'Aadhaar card', 'Income certificate'],
    documentsHi: ['सफेद राशन कार्ड', 'आधार कार्ड', 'आय प्रमाण पत्र'],
    incomeLimit: 300000,
    requiresRationCard: true
  },
  {
    id: 3,
    name: 'Chief Minister\'s Relief Fund (Telangana)',
    nameHi: 'मुख्यमंत्री राहत कोष (तेलंगाना)',
    description: 'Provides financial assistance for medical treatment to families in distress.',
    descriptionHi: 'संकट में परिवारों को चिकित्सा उपचार के लिए वित्तीय सहायता प्रदान करता है।',
    eligibility: 'Families with annual income below ₹3 lakh and facing financial hardship for medical treatment.',
    eligibilityHi: '3 लाख रुपये से कम वार्षिक आय वाले और चिकित्सा उपचार के लिए वित्तीय कठिनाइयों का सामना करने वाले परिवार।',
    documents: ['Aadhaar card', 'Income certificate', 'Medical reports'],
    documentsHi: ['आधार कार्ड', 'आय प्रमाण पत्र', 'चिकित्सा रिपोर्ट'],
    incomeLimit: 300000,
    requiresRationCard: false
  }
];

export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).end();
  }

  const { income, hasRationCard, language } = req.body;
  const lang = language || 'en';
  
  // Parse income to number
  const incomeNum = income ? parseInt(income) : 0;
  
  // Filter schemes based on eligibility
  const eligibleSchemes = schemes.filter(scheme => {
    // Check income limit
    if (incomeNum > scheme.incomeLimit) return false;
    
    // Check ration card requirement
    if (scheme.requiresRationCard && !hasRationCard) return false;
    
    return true;
  });
  
  // Format response based on language
  const formattedSchemes = eligibleSchemes.map(scheme => {
    return {
      name: lang === 'hi' ? scheme.nameHi : scheme.name,
      description: lang === 'hi' ? scheme.descriptionHi : scheme.description,
      eligibility: lang === 'hi' ? scheme.eligibilityHi : scheme.eligibility,
      documents: lang === 'hi' ? scheme.documentsHi : scheme.documents
    };
  });
  
  res.status(200).json({ schemes: formattedSchemes });
}