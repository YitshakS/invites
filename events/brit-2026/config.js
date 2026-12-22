// הגדרות האירוע. כל הנתיבים יחסיים לתיקייה הזו.
// הנוסחים (נוסח הדף ונוסח הוואטסאפ) נשמרים בגיליון ונערכים בדף הניהול, בלשונית "נוסחי ההזמנות".
window.CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbza3nzwuP0mCGCZoVjnNQxd0tUPKknyodH5s0kzQZxeHQhATqJRFZi7asBpvpW9FxqZ/exec',
  title: 'הזמנה לברית',

  // הכותרות נשמרות בגיליון. כאן רק תמונה מקובץ קיים, שמאפשרת שליחה בלי העלאת תמונה
  share: { image: 'img/og.png' },

  theme: {
    bg: '#eaf3fb',
    bgImage: 'img/sky.webp',
    decor: [
      { src: 'img/items/carriage.png', css: 'left:6%;top:4%;height:min(20vh,30vw)' },
      { src: 'img/items/teddy.png', css: 'right:5%;top:5%;height:min(14vh,22vw)' },
      { src: 'img/items/pacifier.png', css: 'right:5%;top:33%;height:min(8vh,13vw)' },
      { src: 'img/items/bottle.png', css: 'left:5%;top:36%;height:min(12vh,19vw)' },
      { src: 'img/items/chair.png', css: 'left:6%;bottom:3%;height:min(26vh,40vw)' },
      { src: 'img/items/cup.png', css: 'right:7%;bottom:4%;height:min(13vh,20vw)' }
    ]
  }
};
