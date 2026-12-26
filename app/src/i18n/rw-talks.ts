// The words the redesign adds to the section "talks" (T-090): keys rw.talks.<word>, in all 17 languages, polite form. Read by say() through
// i18n/rw.ts; checked by i18n/rw.test.ts.
import type { Dicts } from "../i18n-core.ts";

const words = (dot_waits: string, hour: string, failed: string, failed_text: string) =>
  ({ "rw.talks.dot_waits": dot_waits, "rw.talks.hour": hour, "rw.talks.failed": failed, "rw.talks.failed_text": failed_text });

export const TALKS: Dicts = {
  ru: words("Беседа с точкой ждёт вас.", "Беседа гаснет после часа тишины.", "Не получилось", "Попробуйте ещё раз."),
  en: words("A talk with a dot is waiting for you.", "A talk fades after an hour of silence.", "That didn’t work", "Please try again."),
  az: words("Nöqtəli söhbət sizi gözləyir.", "Söhbət bir saatlıq sükutdan sonra sönür.", "Alınmadı", "Yenidən cəhd edin."),
  be: words("Гутарка з кропкай чакае вас.", "Гутарка гасне пасля гадзіны цішыні.", "Не атрымалася", "Паспрабуйце яшчэ раз."),
  de: words("Ein Gespräch mit Punkt wartet auf Sie.", "Ein Gespräch erlischt nach einer Stunde Stille.", "Das hat nicht geklappt", "Bitte versuchen Sie es noch einmal."),
  el: words("Μια συζήτηση με κουκκίδα σας περιμένει.", "Μια συζήτηση σβήνει μετά από μία ώρα σιωπής.", "Δεν τα καταφέραμε", "Δοκιμάστε ξανά."),
  es: words("Una charla con un punto le espera.", "Una charla se apaga tras una hora de silencio.", "No ha funcionado", "Inténtelo de nuevo."),
  fr: words("Une discussion avec un point vous attend.", "Une discussion s’éteint après une heure de silence.", "Cela n’a pas marché", "Veuillez réessayer."),
  hy: words("Կետով զրույցը սպասում է ձեզ։", "Զրույցը մարում է մեկ ժամ լռությունից հետո։", "Չստացվեց", "Փորձեք նորից։"),
  ka: words("წერტილიანი საუბარი გელოდებათ.", "საუბარი ერთსაათიანი დუმილის შემდეგ ქრება.", "არ გამოვიდა", "სცადეთ კიდევ ერთხელ."),
  kk: words("Нүктесі бар әңгіме сізді күтіп тұр.", "Әңгіме бір сағат үнсіздіктен кейін сөнеді.", "Болмады", "Қайталап көріңіз."),
  ky: words("Чекити бар маек сизди күтүп турат.", "Маек бир саат унчукпагандан кийин өчөт.", "Болбой калды", "Кайра аракет кылыңыз."),
  pl: words("Rozmowa z kropką czeka na Państwa.", "Rozmowa gaśnie po godzinie ciszy.", "Nie udało się", "Proszę spróbować jeszcze raz."),
  ro: words("O discuție cu punct vă așteaptă.", "O discuție se stinge după o oră de liniște.", "Nu a reușit", "Încercați din nou."),
  tg: words("Суҳбати нуқтадор шуморо интизор аст.", "Суҳбат пас аз як соати хомӯшӣ хомӯш мешавад.", "Нашуд", "Бори дигар кӯшиш кунед."),
  uk: words("Розмова з крапкою чекає на вас.", "Розмова згасає після години тиші.", "Не вийшло", "Спробуйте ще раз."),
  uz: words("Nuqtali suhbat sizni kutmoqda.", "Suhbat bir soat jimlikdan keyin so‘nadi.", "Bo‘lmadi", "Qaytadan urinib ko‘ring."),
};
