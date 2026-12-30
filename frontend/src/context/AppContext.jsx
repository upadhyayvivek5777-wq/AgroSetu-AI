import { createContext, useContext, useState, useEffect } from 'react';
const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
const dict = {
  en: { dashboard:'Dashboard', farms:'Farms & Fields', crops:'Crops', soilWeather:'Soil & Weather', ai:'AI Photo Check', activities:'Activities', harvest:'Harvest & Sale', finance:'Finance', mandi:'Mandi & Market', schemes:'Govt Schemes', notifications:'Notifications', profile:'Profile', admin:'Admin', login:'Login', register:'Register', logout:'Logout', welcome:'Welcome to AgroSetu AI', tagline:'Farmer → Farm → Field → Soil → Crop → Weather → AI → Harvest → Mandi → Income', loading:'Loading...', empty:'No records yet. Add your first record.', save:'Save', add:'Add', delete:'Delete', demo:'DEMO', report:'Report', wazan:'Wazan Hisaab', calendar:'Crop Calendar', spray:'Spray Today?', search:'Search', cancel:'Cancel', confirmDelete:'Yes, delete', photoTake:'Take Photo', photoUpload:'Upload Photo', diseaseCheck:'Disease Check', nutrientKami:'Nutrient Deficiency', printReport:'Print Report' },
  hi: { dashboard:'डैशबोर्ड', farms:'खेत और प्लॉट', crops:'फसल', soilWeather:'मिट्टी और मौसम', ai:'AI Photo Jaanch', activities:'काम-काज', harvest:'कटाई और बिक्री', finance:'हिसाब-किताब', mandi:'मंडी और बाज़ार', schemes:'सरकारी योजना', notifications:'सूचना', profile:'प्रोफ़ाइल', admin:'एडमिन', login:'लॉगिन', register:'रजिस्टर', logout:'लॉगआउट', welcome:'AgroSetu AI में स्वागत है', tagline:'किसान → खेत → प्लॉट → मिट्टी → फसल → मौसम → AI → कटाई → मंडी → आमदनी', loading:'लोड हो रहा है...', empty:'अभी कोई रिकॉर्ड नहीं है। पहला रिकॉर्ड जोड़ें।', save:'सेव करें', add:'जोड़ें', delete:'हटाएँ', demo:'डेमो', report:'रिपोर्ट', wazan:'वज़न हिसाब', calendar:'फसल कैलेंडर', spray:'आज स्प्रे करें?', search:'खोजें', cancel:'रद्द करें', confirmDelete:'हाँ, हटाएँ', photoTake:'Photo kheecho', photoUpload:'Photo upload karo', diseaseCheck:'Bimari jaanch', nutrientKami:'Khad ki kami', printReport:'Report print karein' },
};
export function AppProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('agrosetu_user')); } catch { return null; } });
  const [lang, setLangState] = useState(() => (localStorage.getItem('agrosetu_lang') === 'en' ? 'en' : 'hi'));
  const setLang = (v) => setLangState(v === 'en' ? 'en' : 'hi');
  useEffect(() => { localStorage.setItem('agrosetu_lang', lang); }, [lang]);
  const login = (token, u) => { localStorage.setItem('agrosetu_token', token); localStorage.setItem('agrosetu_user', JSON.stringify(u)); setUser(u); };
  const logout = () => { localStorage.removeItem('agrosetu_token'); localStorage.removeItem('agrosetu_user'); setUser(null); };
  // Backend restart ke baad purana login khatm ho to api.js ye signal
  // bhejta hai; user null hote hi Protected page login par le jayega.
  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('agrosetu-session-expired', onExpired);
    return () => window.removeEventListener('agrosetu-session-expired', onExpired);
  }, []);
  const t = (k) => dict[lang][k] || dict.en[k] || k;
  return <Ctx.Provider value={{ user, login, logout, lang, setLang, t }}>{children}</Ctx.Provider>;
}
