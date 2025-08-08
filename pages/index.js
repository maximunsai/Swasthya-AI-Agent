import { useState, useRef, useEffect } from 'react';
import Head from 'next/head';

export default function Home() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [language, setLanguage] = useState('en');
  const [step, setStep] = useState('welcome'); // welcome, symptoms, triage, facilities, schemes
  const [userInfo, setUserInfo] = useState({
    location: '',
    income: '',
    hasRationCard: false,
  });
  
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const synthesisRef = useRef(null);

  // Initialize speech recognition and synthesis
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = language === 'hi' ? 'hi-IN' : 'en-IN';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    synthesisRef.current = window.speechSynthesis;
  }, [language]);

  // Scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initialize conversation
  useEffect(() => {
    const welcomeMessage = {
      role: 'agent',
      content: language === 'hi' 
        ? "नमस्ते! मैं स्वास्थ्य सहायक हूं। मैं आपको आवश्यक स्वास्थ्य सेवाएं खोजने में मदद करूंगा। कृपया बताएं कि आप कैसा महसूस कर रहे हैं?"
        : "Hello! I'm Swasthya Sahayak. I'm here to help you find the care you need. Let's take this one step at a time. Please tell me how you are feeling?"
    };
    setMessages([welcomeMessage]);
  }, [language]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = { role: 'user', content: input };
    setMessages((prev) => [...prev, userMessage]);
    const userInput = input;
    setInput('');

    try {
      let response;
      
      if (step === 'welcome' || step === 'symptoms') {
        // Process symptom triage
        const triageResponse = await fetch('/api/triage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: userInput, language }),
        });
        const triageData = await triageResponse.json();
        
        response = {
          role: 'agent',
          content: triageData.response,
          urgency: triageData.urgency,
        };
        
        setStep('triage');
      } else if (step === 'triage') {
        // Ask for location
        response = {
          role: 'agent',
          content: language === 'hi' 
            ? "आपके नजदीकी स्वास्थ्य सुविधाएं खोजने में मदद करने के लिए, कृपया अपना पिनकोड या इलाका बताएं।"
            : "To help you find nearby healthcare facilities, please provide your pincode or area.",
        };
        
        setUserInfo({...userInfo, location: userInput});
        setStep('facilities');
      } else if (step === 'facilities') {
        // Get healthcare facilities
        const facilitiesResponse = await fetch('/api/facilities', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            location: userInfo.location, 
            urgency: messages.find(m => m.urgency)?.urgency || 'non-urgent',
            language 
          }),
        });
        const facilitiesData = await facilitiesResponse.json();
        
        let facilitiesText = language === 'hi'
          ? `आपके क्षेत्र में निम्नलिखित स्वास्थ्य सुविधाएं उपलब्ध हैं:\n\n`
          : `Here are some healthcare facilities in your area:\n\n`;
        
        facilitiesData.facilities.forEach(facility => {
          facilitiesText += `• ${facility.name}\n`;
          facilitiesText += `  ${facility.address}\n`;
          facilitiesText += `  ${facility.hours}\n\n`;
        });
        
        response = {
          role: 'agent',
          content: facilitiesText,
        };
        
        // Ask about government schemes
        setTimeout(() => {
          const schemeMessage = {
            role: 'agent',
            content: language === 'hi'
              ? "क्या आप सरकारी स्वास्थ्य योजनाओं के बारे में जानना चाहेंगे?"
              : "Would you like to know about government health schemes you might be eligible for?",
          };
          setMessages(prev => [...prev, schemeMessage]);
          setStep('schemes');
        }, 1000);
      } else if (step === 'schemes') {
        // Get government schemes
        const schemesResponse = await fetch('/api/schemes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            income: userInfo.income, 
            hasRationCard: userInfo.hasRationCard,
            language 
          }),
        });
        const schemesData = await schemesResponse.json();
        
        if (schemesData.schemes.length > 0) {
          let schemesText = language === 'hi'
            ? "आप निम्नलिखित सरकारी स्वास्थ्य योजनाओं के लिए पात्र हो सकते हैं:\n\n"
            : "You may be eligible for the following government health schemes:\n\n";
          
          schemesData.schemes.forEach(scheme => {
            schemesText += `• ${scheme.name}\n`;
            schemesText += `  ${scheme.description}\n\n`;
          });
          
          response = {
            role: 'agent',
            content: schemesText,
          };
        } else {
          response = {
            role: 'agent',
            content: language === 'hi'
              ? "मुझे आपके लिए उपयुक्त कोई सरकारी स्वास्थ्य योजना नहीं मिली। कृपया अपने नजदीकी स्वास्थ्य केंद्र से संपर्क करें।"
              : "I couldn't find any government health schemes that match your profile. Please contact your nearest health center for more information.",
          };
        }
      }
      
      setMessages((prev) => [...prev, response]);
      
      // Speak the response
      if (synthesisRef.current && response) {
        const utterance = new SpeechSynthesisUtterance(response.content);
        utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
        synthesisRef.current.speak(utterance);
      }
    } catch (error) {
      console.error('Error:', error);
      const errorMessage = {
        role: 'agent',
        content: language === 'hi'
          ? "क्षमा करें, मुझे आपकी समस्या को समझने में कठिनाई हो रही है। कृपया फिर से प्रयास करें।"
          : "I'm sorry, I'm having trouble understanding. Please try again.",
      };
      setMessages((prev) => [...prev, errorMessage]);
    }
  };

  const handleListen = () => {
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleLanguageChange = (e) => {
    setLanguage(e.target.value);
  };

  const handleIncomeChange = (e) => {
    setUserInfo({...userInfo, income: e.target.value});
  };

  const handleRationCardChange = (e) => {
    setUserInfo({...userInfo, hasRationCard: e.target.value === 'yes'});
  };

  return (
    <div className="container">
      <Head>
        <title>Swasthya Sahayak</title>
        <meta name="description" content="AI Health Assistant for India" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main>
        <h1>Swasthya Sahayak</h1>
        <p className="subtitle">
          {language === 'hi' 
            ? "आपका विश्वसनीय स्वास्थ्य सहायक। मैं आपको आवश्यक देखभाल खोजने में मदद करने के लिए यहाँ हूँ। आइए इसे एक कदम चलते हैं।"
            : "Your trusted health assistant. I am here to help you find the care you need. Let's take this one step at a time."}
        </p>

        <div className="controls">
          <div className="language-selector">
            <label htmlFor="language">Language / भाषा:</label>
            <select id="language" value={language} onChange={handleLanguageChange}>
              <option value="en">English</option>
              <option value="hi">हिंदी (Hindi)</option>
            </select>
          </div>
          
          {step === 'schemes' && (
            <div className="user-info">
              <div className="income-input">
                <label htmlFor="income">
                  {language === 'hi' ? "वार्षिक पारिवारिक आय (₹):" : "Annual Family Income (₹):"}
                </label>
                <input 
                  type="number" 
                  id="income" 
                  value={userInfo.income} 
                  onChange={handleIncomeChange}
                  placeholder={language === 'hi' ? "उदाहरण: 300000" : "Example: 300000"}
                />
              </div>
              
              <div className="ration-card">
                <label>
                  {language === 'hi' ? "क्या आपके पास राशन कार्ड है?" : "Do you have a ration card?"}
                </label>
                <div>
                  <label>
                    <input 
                      type="radio" 
                      name="rationCard" 
                      value="yes" 
                      checked={userInfo.hasRationCard}
                      onChange={handleRationCardChange}
                    />
                    {language === 'hi' ? " हाँ" : " Yes"}
                  </label>
                  <label>
                    <input 
                      type="radio" 
                      name="rationCard" 
                      value="no" 
                      checked={!userInfo.hasRationCard}
                      onChange={handleRationCardChange}
                    />
                    {language === 'hi' ? " नहीं" : " No"}
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="chat-container">
          {messages.map((msg, index) => (
            <div key={index} className={`message ${msg.role}`}>
              {msg.content}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="input-container">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={language === 'hi' 
              ? "अपने लक्षण या प्रश्न टाइप करें..." 
              : "Type your symptoms or question..."}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          />
          <button onClick={handleListen} className={isListening ? 'listening' : ''}>
            {isListening 
              ? (language === 'hi' ? "रुकें" : "Stop") 
              : (language === 'hi' ? "बोलें" : "Speak")}
          </button>
          <button onClick={handleSend}>
            {language === 'hi' ? "भेजें" : "Send"}
          </button>
        </div>
        
        <div className="disclaimer">
          {language === 'hi'
            ? "अस्वीकरण: मैं एक चिकित्सा पेशेवर नहीं हूं। मेरी सलाह का उपयोग चिकित्सक से परामर्श के विकल्प के रूप में न करें।"
            : "Disclaimer: I am not a medical professional. Do not use my advice as a substitute for consulting a doctor."}
        </div>
      </main>

      <style jsx>{`
        .container {
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }
        h1 {
          color: #2c8a5f;
          text-align: center;
          margin-bottom: 10px;
        }
        .subtitle {
          text-align: center;
          color: #555;
          margin-bottom: 20px;
        }
        .controls {
          display: flex;
          justify-content: space-between;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }
        .language-selector, .user-info {
          margin-bottom: 15px;
        }
        .language-selector select {
          padding: 8px;
          border-radius: 4px;
          border: 1px solid #ddd;
        }
        .user-info {
          display: flex;
          flex-wrap: wrap;
          gap: 15px;
        }
        .income-input, .ration-card {
          display: flex;
          flex-direction: column;
        }
        .income-input input {
          padding: 8px;
          border-radius: 4px;
          border: 1px solid #ddd;
          margin-top: 5px;
        }
        .ration-card div {
          display: flex;
          gap: 15px;
          margin-top: 5px;
        }
        .chat-container {
          border: 1px solid #ddd;
          height: 400px;
          overflow-y: auto;
          padding: 15px;
          margin-bottom: 20px;
          border-radius: 8px;
          background-color: #f9f9f9;
        }
        .message {
          margin: 10px 0;
          padding: 12px 15px;
          border-radius: 18px;
          max-width: 80%;
          line-height: 1.5;
        }
        .message.user {
          background-color: #dcf8c6;
          margin-left: auto;
          text-align: right;
        }
        .message.agent {
          background-color: #e6f7ff;
        }
        .input-container {
          display: flex;
          gap: 10px;
          margin-bottom: 15px;
        }
        input {
          flex: 1;
          padding: 12px;
          border: 1px solid #ddd;
          border-radius: 20px;
          font-size: 16px;
        }
        button {
          padding: 12px 20px;
          background-color: #2c8a5f;
          color: white;
          border: none;
          border-radius: 20px;
          cursor: pointer;
          font-weight: bold;
          transition: background-color 0.3s;
        }
        button:hover {
          background-color: #247a51;
        }
        button.listening {
          background-color: #e74c3c;
        }
        .disclaimer {
          text-align: center;
          color: #777;
          font-size: 14px;
          font-style: italic;
          margin-top: 20px;
        }
        @media (max-width: 600px) {
          .controls {
            flex-direction: column;
          }
          .user-info {
            flex-direction: column;
          }
          .input-container {
            flex-direction: column;
          }
          button {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}