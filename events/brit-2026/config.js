// הגדרות האירוע. כל הנתיבים יחסיים לתיקייה הזו.
// מילים שמורות בנוסחים: {שם בהזמנה} {שם פרטי} {שם משפחה}, ובוואטסאפ גם {קישור}. {א|ב|ג|ד} = ארבע צורות לפי נוסח הפניה (יחיד, יחידה, רבים, רבות).
// נוסח הדף (pageTemplate) הוא HTML כמו שהעורך שומר. בוואטסאפ: *טקסט* = הדגשה.
window.CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbza3nzwuP0mCGCZoVjnNQxd0tUPKknyodH5s0kzQZxeHQhATqJRFZi7asBpvpW9FxqZ/exec',
  SITE_URL: '', // ריק = אותה כתובת של דף הניהול
  title: 'הזמנה לברית',

  // תצוגת הקישור בוואטסאפ (נקראת מ-index.html של האירוע, שנוצר ב-node tools/build-event.mjs)
  share: {
    title: 'ברית',
    description: 'בשבח והודיה לה\' יתברך\nאנו שמחים ונרגשים להודיעך\nעל שמחת ברית המילה של בננו',
    image: 'img/og.png'
  },

  theme: {
    bg: '#eaf3fb',
    bgImage: 'img/sky.webp',
    mapImage: 'img/map.jpg', // מפת הגעה (ריק = בלי מפה)
    decor: [
      { src: 'img/items/carriage.png', css: 'left:6%;top:4%;height:min(20vh,30vw)' },
      { src: 'img/items/teddy.png', css: 'right:5%;top:5%;height:min(14vh,22vw)' },
      { src: 'img/items/pacifier.png', css: 'right:5%;top:33%;height:min(8vh,13vw)' },
      { src: 'img/items/bottle.png', css: 'left:5%;top:36%;height:min(12vh,19vw)' },
      { src: 'img/items/chair.png', css: 'left:6%;bottom:3%;height:min(26vh,40vw)' },
      { src: 'img/items/cup.png', css: 'right:7%;bottom:4%;height:min(13vh,20vw)' }
    ]
  },

  // הברית כבר התקיימה והשרת שלה ישן, לכן הנוסחים שלה נשארים כאן. אירועים חדשים שומרים נוסחים בגיליון ועורכים אותם בדף הניהול.
  pageTemplate:
    '<p><strong style="color: #7a5a3c; font-size: 1.7em">{שם בהזמנה} {היקר|היקרה|היקרים|היקרות}</strong></p>' +
    '<p>בשבח והודיה לה&#39; יתברך</p>' +
    '<p>אנו שמחים ונרגשים {להודיעך|להודיעך|להודיעכם|להודיעכן}</p>' +
    '<p>על שמחת ברית המילה של בננו</p>' +
    '<p><br></p>' +
    '<p>שתתקיים בעז&quot;ה</p>' +
    '<p><strong style="color: #7a5a3c">יום שלישי כ&quot;ה בתשרי ה&#39;תשפ&quot;ז (06/10/2026)</strong></p>' +
    '<p><strong style="color: #7a5a3c">הברית בשעה 16:45 בעתודה לשכונה הדרומית של הישוב אביתר</strong></p>' +
    '<p><strong style="color: #7a5a3c">ולאחר מכן סעודת המצווה בבית הכנסת עץ יהודה בישוב אביתר</strong></p>' +
    '<p><br></p>' +
    '<p><strong style="color: #c62828">על מנת שנוכל להיערך נשמח {לאישורך|לאישורך|לאישורכם|לאישורכן}</strong></p>',

  messageTemplate:
    '{שם בהזמנה} {היקר|היקרה|היקרים|היקרות},\nבשבח והודיה לה\' יתברך\nאנו שמחים ונרגשים {להודיעך|להודיעך|להודיעכם|להודיעכן} על שמחת ברית המילה של בננו\n*שתחול בעז"ה ביום שלישי זה!*\nפרטים נוספים ואישור הגעה בקישור:\n{קישור}'
};
