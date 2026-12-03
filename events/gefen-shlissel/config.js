// הגדרות האירוע. כל הנתיבים יחסיים לתיקייה הזו.
// הנוסחים (נוסח הדף ונוסח הוואטסאפ) נשמרים בגיליון ונערכים בדף הניהול, בלשונית "נוסחי ההזמנות".
window.CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbzxbA38SY83Hu1DCn5YORE0rgTqxUCrcSI9NSnSf8PI_eL4VC_IxgTRv_foO1O7rKYl4A/exec',
  SITE_URL: '', // ריק = אותה כתובת של דף הניהול
  title: 'הזמנה לבת מצווה',

  // תצוגת הקישור בוואטסאפ (נקראת מ-index.html של האירוע, שנוצר ב-node tools/build-event.mjs). הכותרת והתיאור נערכים בדף הניהול, והתמונה מועלית שם
  share: {
    title: 'הזמנה לבת מצווה',
    description: 'בת המצווה של גפן שליסל'
  },

  theme: {
    bg: '#fbf3f1',
    bgImage: '', // למשל 'img/bg.jpg'
    mapImage: '', // למשל 'img/map.jpg'
    decor: []
  }
};
