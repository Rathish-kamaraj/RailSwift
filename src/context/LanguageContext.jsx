import React, { createContext, useContext, useState } from 'react';

const translations = {
  en: {
    "nav_home": "Home",
    "nav_search": "Search Trains",
    "nav_timetable": "Timetable",
    "nav_pnr": "PNR Status",
    "nav_track": "Track Train",
    "nav_bookings": "My Bookings",
    "nav_login": "Login",
    "hero_title": "Book Train Tickets Easily",
    "hero_subtitle": "Experience the fastest and most secure railway booking system.",
    "search_source": "From Station",
    "search_dest": "To Station",
    "search_button": "Search Trains",
    "popular_routes": "Popular Routes",
    "tab_express": "Express Trains",
    "tab_metro": "Chennai Metro",
    "tab_local": "Suburban Local",
    "book_tickets": "Get Tickets"
  },
  ta: {
    "nav_home": "முகப்பு",
    "nav_search": "ரயில்களைத் தேடுங்கள்",
    "nav_timetable": "கால அட்டவணை",
    "nav_pnr": "PNR நிலை",
    "nav_track": "ரயிலை கண்காணிக்க",
    "nav_bookings": "எனது முன்பதிவுகள்",
    "nav_login": "உள்நுழைய",
    "hero_title": "ரயில் டிக்கெட்டுகளை எளிதாக முன்பதிவு செய்யுங்கள்",
    "hero_subtitle": "வேகமான மற்றும் பாதுகாப்பான ரயில் முன்பதிவு அமைப்பை அனுபவியுங்கள்.",
    "search_source": "புறப்படும் இடம்",
    "search_dest": "சென்று சேருமிடம்",
    "search_button": "தேடுங்கள்",
    "popular_routes": "பிரபலமான வழித்தடங்கள்",
    "tab_express": "விரைவு ரயில்கள்",
    "tab_metro": "சென்னை மெட்ரோ",
    "tab_local": "புறநகர் ரயில்",
    "book_tickets": "டிக்கெட் பெற"
  }
};

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState('en');

  const t = (key) => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => useContext(LanguageContext);
