// The words the redesign adds to the section "lost" (T-090): keys rw.lost.<word>, in all 17 languages, polite form. Read by say() through
// i18n/rw.ts; checked by i18n/rw.test.ts. gone_text is here too: app.link_gone.line said it in the familiar form.
import type { Dicts } from "../i18n-core.ts";

export const LOST: Dicts = {
  ru: {
    "rw.lost.check": "Проверьте связь. Чтобы помочь, регистрироваться не нужно.",
    "rw.lost.gone_text": "По ссылке больше ничего нет. Посмотрите, что рядом сейчас.",
    "rw.lost.help_say": "Объявление увидят соседи рядом. Они смогут отметить, где видели питомца.",
  },
  en: {
    "rw.lost.check": "Check your connection. No sign-up needed to help.",
    "rw.lost.gone_text": "Nothing is at this link any more. See what is around you now.",
    "rw.lost.help_say": "Neighbours nearby will see the notice. They can mark where they saw the pet.",
  },
  az: {
    "rw.lost.check": "Bağlantını yoxlayın. Kömək etmək üçün qeydiyyat lazım deyil.",
    "rw.lost.gone_text": "Bu keçiddə artıq heç nə yoxdur. İndi yaxınlıqda nə olduğuna baxın.",
    "rw.lost.help_say": "Elanı yaxınlıqdakı qonşular görəcək. Onlar heyvanı harada gördüklərini qeyd edə bilərlər.",
  },
  be: {
    "rw.lost.check": "Праверце сувязь. Каб дапамагчы, рэгістравацца не трэба.",
    "rw.lost.gone_text": "Па спасылцы больш нічога няма. Паглядзіце, што побач зараз.",
    "rw.lost.help_say": "Аб’яву ўбачаць суседзі побач. Яны змогуць адзначыць, дзе бачылі гадаванца.",
  },
  de: {
    "rw.lost.check": "Prüfen Sie Ihre Verbindung. Zum Helfen ist keine Anmeldung nötig.",
    "rw.lost.gone_text": "Unter diesem Link gibt es nichts mehr. Sehen Sie nach, was gerade in Ihrer Nähe ist.",
    "rw.lost.help_say": "Nachbarn in der Nähe sehen die Anzeige. Sie können markieren, wo sie das Tier gesehen haben.",
  },
  el: {
    "rw.lost.check": "Ελέγξτε τη σύνδεσή σας. Για να βοηθήσετε δεν χρειάζεται εγγραφή.",
    "rw.lost.gone_text": "Σε αυτόν τον σύνδεσμο δεν υπάρχει πια τίποτα. Δείτε τι υπάρχει κοντά σας τώρα.",
    "rw.lost.help_say": "Την αγγελία θα τη δουν οι γείτονες κοντά σας. Μπορούν να σημειώσουν πού είδαν το ζώο.",
  },
  es: {
    "rw.lost.check": "Compruebe la conexión. Para ayudar no hace falta registrarse.",
    "rw.lost.gone_text": "En este enlace ya no hay nada. Vea qué hay cerca ahora.",
    "rw.lost.help_say": "Los vecinos cercanos verán el anuncio. Podrán marcar dónde vieron a la mascota.",
  },
  fr: {
    "rw.lost.check": "Vérifiez votre connexion. Pour aider, pas besoin de vous inscrire.",
    "rw.lost.gone_text": "Il n’y a plus rien à ce lien. Regardez ce qu’il y a près de vous maintenant.",
    "rw.lost.help_say": "Les voisins proches verront l’annonce. Ils pourront indiquer où ils ont vu l’animal.",
  },
  hy: {
    "rw.lost.check": "Ստուգեք կապը։ Օգնելու համար գրանցվել պետք չէ։",
    "rw.lost.gone_text": "Այս հղումով այլևս ոչինչ չկա։ Տեսեք, թե ինչ կա հիմա մոտակայքում։",
    "rw.lost.help_say": "Հայտարարությունը կտեսնեն մոտակա հարևանները։ Նրանք կկարողանան նշել, թե որտեղ են տեսել կենդանուն։",
  },
  ka: {
    "rw.lost.check": "შეამოწმეთ კავშირი. დასახმარებლად რეგისტრაცია საჭირო არ არის.",
    "rw.lost.gone_text": "ამ ბმულზე აღარაფერია. ნახეთ, რა არის ახლა ახლოს.",
    "rw.lost.help_say": "განცხადებას ახლომახლო მეზობლები ნახავენ. მათ შეეძლებათ მონიშნონ, სად ნახეს ცხოველი.",
  },
  kk: {
    "rw.lost.check": "Байланысты тексеріңіз. Көмектесу үшін тіркелудің қажеті жоқ.",
    "rw.lost.gone_text": "Бұл сілтемеде енді ештеңе жоқ. Қазір жақын жерде не бар екенін қараңыз.",
    "rw.lost.help_say": "Хабарландыруды жақын маңдағы көршілер көреді. Олар жануарды қайдан көргенін белгілей алады.",
  },
  ky: {
    "rw.lost.check": "Байланышты текшериңиз. Жардам берүү үчүн катталуунун кереги жок.",
    "rw.lost.gone_text": "Бул шилтемеде эми эч нерсе жок. Азыр жакын жерде эмне бар экенин караңыз.",
    "rw.lost.help_say": "Кулактандырууну жакын жердеги кошуналар көрөт. Алар жаныбарды кайдан көргөнүн белгилей алышат.",
  },
  pl: {
    "rw.lost.check": "Proszę sprawdzić połączenie. Aby pomóc, nie trzeba się rejestrować.",
    "rw.lost.gone_text": "Pod tym linkiem nic już nie ma. Proszę zobaczyć, co jest teraz w pobliżu.",
    "rw.lost.help_say": "Ogłoszenie zobaczą sąsiedzi w pobliżu. Będą mogli zaznaczyć, gdzie widzieli zwierzę.",
  },
  ro: {
    "rw.lost.check": "Verificați conexiunea. Pentru a ajuta nu trebuie să vă înregistrați.",
    "rw.lost.gone_text": "La acest link nu mai este nimic. Vedeți ce este acum în apropiere.",
    "rw.lost.help_say": "Anunțul va fi văzut de vecinii din apropiere. Ei vor putea marca unde au văzut animalul.",
  },
  tg: {
    "rw.lost.check": "Пайвастро тафтиш кунед. Барои кӯмак бақайдгирӣ лозим нест.",
    "rw.lost.gone_text": "Дар ин пайванд дигар чизе нест. Бинед, ки ҳоло дар наздикӣ чӣ ҳаст.",
    "rw.lost.help_say": "Эълонро ҳамсояҳои наздик мебинанд. Онҳо метавонанд қайд кунанд, ки ҳайвонро дар куҷо дидаанд.",
  },
  uk: {
    "rw.lost.check": "Перевірте зв’язок. Щоб допомогти, реєструватися не потрібно.",
    "rw.lost.gone_text": "За посиланням більше нічого немає. Подивіться, що поруч зараз.",
    "rw.lost.help_say": "Оголошення побачать сусіди поруч. Вони зможуть позначити, де бачили улюбленця.",
  },
  uz: {
    "rw.lost.check": "Aloqani tekshiring. Yordam berish uchun roʻyxatdan oʻtish shart emas.",
    "rw.lost.gone_text": "Bu havolada endi hech narsa yoʻq. Hozir yaqin atrofda nima borligini koʻring.",
    "rw.lost.help_say": "Eʼlonni yaqin atrofdagi qoʻshnilar koʻradi. Ular hayvonni qayerda koʻrganini belgilashlari mumkin.",
  },
};
