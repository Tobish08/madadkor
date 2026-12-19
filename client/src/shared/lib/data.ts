import raw from '../data/madadkorData.json';
export type Lang = 'tj'|'ru'|'en';
export type Country = typeof raw.countries[number];
export const DATA = raw;
export const LANGS: Lang[] = ['tj','ru','en'];
export const languageName: Record<Lang,string> = {tj:'Тоҷикӣ',ru:'Русский',en:'English'};
export const copy = {
  brandLine: {tj:'САФАРИ БЕХАТАР · МАДАДКОР',ru:'БЕЗОПАСНЫЙ ПУТЬ · МАДАДКОР',en:'SAFER ROUTES · MADADKOR'},
  intro: {tj:'Коратонро дар хориҷ\nбо нақша оғоз кунед.',ru:'Работа за границей.\nПродуманный маршрут.',en:'Your next move,\nwith a safer plan.'},
  subIntro: {tj:'Роҳнамо барои сафар ба хотири кор.',ru:'Надёжный план для работы за рубежом.',en:'A practical guide to working abroad.'},
  welcome: {tj:'Ба Madadkor хуш омадед',ru:'Добро пожаловать в Madadkor',en:'Welcome to Madadkor'},
  login: {tj:'Ворид шудан',ru:'Войти',en:'Log in'}, signup: {tj:'Сабти ном',ru:'Создать аккаунт',en:'Create account'},
  email: {tj:'Почтаи электронӣ',ru:'Электронная почта',en:'Email address'}, password: {tj:'Рамз',ru:'Пароль',en:'Password'}, fullName: {tj:'Ном',ru:'Имя',en:'Your name'},
  continue: {tj:'Идома додан',ru:'Продолжить',en:'Continue'}, or: {tj:'Ё',ru:'ИЛИ',en:'OR'}, guest: {tj:'Аввал шинос шавам',ru:'Продолжить без аккаунта',en:'Explore as guest'},
  noAccount: {tj:'Ҳанӯз ҳисоб надоред?',ru:'Нет аккаунта?',en:'New to Madadkor?'}, hasAccount: {tj:'Аллакай ҳисоб доред?',ru:'Уже зарегистрированы?',en:'Already have an account?'},
  authFine: {tj:'Маълумоти шумо ҳифз мешавад. Мо шиносномаро намепурсем.',ru:'Ваши данные защищены. Мы не запрашиваем паспорт.',en:'Your account is private. We never ask for your passport.'},
  plan: {tj:'Нақша',ru:'Маршрут',en:'My plan'}, check: {tj:'Санҷиш',ru:'Проверка',en:'Job check'}, ask: {tj:'Ёрдамчӣ',ru:'Помощник',en:'Ask Madadkor'}, sos: {tj:'SOS',ru:'SOS',en:'SOS'},
  greeting: {tj:'Биёед роҳи мувофиқро ёбем',ru:'Найдём подходящий путь',en:'Let’s find your next step'}, plannerIntro: {tj:'Маълумоти худро пур кунед — AI кишварҳо ва ҷойҳои кори ҷориро муқоиса мекунад.',ru:'Расскажите о себе — AI сравнит страны и найдёт актуальные вакансии.',en:'Share a little about yourself. AI will compare destinations and current job listings.'},
  destination: {tj:'КИШВАРИ САФАР',ru:'СТРАНА НАЗНАЧЕНИЯ',en:'YOUR DESTINATION'}, visa: {tj:'ҚАДАМҲОИ РАВОДИД',ru:'ВИЗОВЫЕ ШАГИ',en:'VISA CHECKLIST'}, budget: {tj:'Буҷети оғоз',ru:'Бюджет на старте',en:'Starting budget'}, approximate: {tj:'тақрибан',ru:'примерно',en:'approx.'},
  warning: {tj:'ҚОИДАИ БЕХАТАРӢ',ru:'ПОМНИТЕ О БЕЗОПАСНОСТИ',en:'A SAFETY RULE'}, neverPay: {tj:'Барои ваъдаи кор пешпардохт накунед.',ru:'Не платите за обещанное трудоустройство.',en:'Never pay upfront for a promised job.'}, verify: {tj:'Қоидаҳо тағйир меёбанд. Пеш аз сафар аз манбаъҳои расмӣ санҷед.',ru:'Правила меняются. Перед поездкой сверяйте их с официальными источниками.',en:'Rules change. Verify current requirements with official sources before travel.'},
  scanTitle: {tj:'Таҳлили пешниҳоди кор',ru:'Разбор предложения о работе',en:'Review a job offer'}, scanSub: {tj:'AI шартҳо ва нишонаҳои хатарро шарҳ медиҳад.',ru:'ИИ объяснит условия, отметит риски и подскажет, что уточнить у работодателя.',en:'Understand the terms, spot warning signs and see what to ask the employer.'}, paste: {tj:'Матни вакансия',ru:'Текст вакансии',en:'Job offer'}, placeholder: {tj:'Матни пешниҳодро дар ин ҷо гузоред…',ru:'Вставьте текст объявления здесь…',en:'Paste the offer text here…'}, scanButton: {tj:'Санҷидани аломатҳои хатар',ru:'Проверить на тревожные признаки',en:'Check for warning signs'}, noRisk: {tj:'Аломати маъмули хатар ёфт нашуд. Ин кафолат нест.',ru:'Явных признаков не найдено. Это не гарантия безопасности.',en:'No common warning signs found. That is not a safety guarantee.'}, foundRisk: {tj:'Пешпардохт ё гирифтани шиноснома зикр шудааст. Пул насупоред ва пешниҳоди корро мустақилона санҷед.',ru:'Есть просьба о предоплате или паспорте. Не платите и проверьте работодателя независимо.',en:'The offer mentions upfront payment or passport handover. Do not pay; verify the employer independently.'},
  sosIntro: {tj:'Ба ёрии фаврӣ муроҷиат кунед. Агар ҳоло дар хатар бошед, фавран ба хадамоти маҳаллӣ занг занед.',ru:'Обратитесь в службу поддержки. Если вы в опасности, немедленно позвоните в местную экстренную службу.',en:'Reach out for support. If you are in immediate danger, call local emergency services now.'},
  sosTitle: {tj:'Ёрӣ ҳангоми\nвазъияти фаврӣ',ru:'Помощь в\nэкстренной ситуации',en:'Help when you\nneed it most'}, call: {tj:'Занг задан',ru:'Позвонить',en:'Call'},
  assistantTitle: {tj:'Аз Madadkor\nсавол пурсед',ru:'Спросите\nMadadkor',en:'Ask Madadkor'}, assistantSub: {tj:'Ҷавоби сода ва эҳтиёткорона барои қадами навбатӣ.',ru:'Понятный и осторожный ответ о следующем шаге.',en:'Get clear, careful guidance for your next step.'},
  assistantPlaceholder: {tj:'Саволи худро нависед…',ru:'Задайте вопрос…',en:'Ask a question…'}, assistantSend: {tj:'Пурсидан',ru:'Спросить',en:'Ask'}, assistantDisclaimer: {tj:'Ёрдамчии AI. Барои қарорҳои муҳим маълумотро аз манбаи расмӣ санҷед.',ru:'AI-помощник. Важную информацию проверяйте по официальным источникам.',en:'AI assistant. Verify important details with official sources.'},
  signOut: {tj:'Баромадан',ru:'Выйти',en:'Sign out'}, saved: {tj:'Нақша сабт шуд',ru:'План сохранён',en:'Plan saved'}, save: {tj:'Сабти нақша',ru:'Сохранить маршрут',en:'Save my plan'},
} satisfies Record<string,Record<Lang,string>>;
export const value = (key: keyof typeof copy, lang: Lang) => copy[key][lang];
