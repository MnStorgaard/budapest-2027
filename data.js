// All trip facts live here. Prices checked 16 Dec 2026. HUF converted at 100 HUF = 1.93 DKK.
const TRIPS = [
  { id: "wed", days: ["wed", "thu", "fri", "sat", "sun"], nights: 4, date: "5.–9. maj", iso: "2027-05-05",
    title: "Onsdag til søndag", tag: "Vores anbefaling", img: "images/city.jpg",
    text: "Tre hele dage i byen. Afsted onsdag eftermiddag eller aften, hjemme igen søndag eftermiddag." },
  { id: "thu", days: ["thu", "fri", "sat", "sun"], nights: 3, date: "6.–9. maj", iso: "2027-05-06",
    title: "Torsdag morgen til søndag", tag: "Alternativ", img: "images/bastion.jpg",
    text: "Tidligt op på helligdagen, og så er I i Budapest til frokost. To hele dage plus torsdagen." }
];
// id, trip, outbound airline + times, return airline + times, total DKK for four incl. cabin bag
const FLIGHTS = [
  { id: "w1", trip: "wed", out: ["Ryanair", "14.20", "16.10"], back: ["Ryanair", "12.40", "14.40"], total: 11104, note: "Billigst" },
  { id: "w2", trip: "wed", out: ["Wizz Air", "14.40", "16.35"], back: ["Ryanair", "12.40", "14.40"], total: 11609 },
  { id: "w3", trip: "wed", out: ["Wizz Air", "14.40", "16.35"], back: ["Wizz Air", "12.10", "14.10"], total: 12845 },
  { id: "w5", trip: "wed", out: ["Ryanair", "14.20", "16.10"], back: ["Norwegian", "15.55", "17.45"], total: 14357, note: "Sen hjemrejse" },
  { id: "w4", trip: "wed", out: ["SAS", "17.50", "19.40"], back: ["Ryanair", "12.40", "14.40"], total: 14977, note: "Sen onsdag, søndag middag" },
  { id: "w7", trip: "wed", out: ["SAS", "17.50", "19.40"], back: ["Wizz Air", "12.10", "14.10"], total: 16125, note: "Sen onsdag, søndag middag" },
  { id: "w6", trip: "wed", out: ["SAS", "17.50", "19.40"], back: ["Norwegian", "15.55", "17.45"], total: 17172 },
  { id: "t1", trip: "thu", out: ["SAS", "07.55", "09.45"], back: ["Wizz Air", "12.10", "14.10"], total: 18330, note: "Billigste morgenfly" },
  { id: "t2", trip: "thu", out: ["SAS", "07.55", "09.45"], back: ["Norwegian", "15.55", "17.45"], total: 18812, note: "Sen hjemrejse" },
  { id: "t3", trip: "thu", out: ["SAS", "07.55", "09.45"], back: ["Ryanair", "12.40", "14.40"], total: 20412 },
  { id: "t4", trip: "thu", out: ["Norwegian", "12.30", "14.15"], back: ["Wizz Air", "12.10", "14.10"], total: 15967 }
];
// price = DKK for four rooms. stars = Booking classification. img = photo served from the hotel's own website.
const HOTELS = [
  { id: "d5", name: "Danubius District V", stars: 3, web: "https://www.danubiushotels.com/en/our-hotels-budapest/danubius-district-v", img: "https://www.danubiushotels.com/w/accomms/0_1000/0/any/Large-DH_District_V_kulso_1-maxi4276.jpg", alt: "Hotellets facade", area: "Sas utca 24 · 5. distrikt", score: "8,8", loc: "9,8", price: { thu: 15095, wed: 18869 }, food: true, cancel: true, tag: "Vores valg",
    text: "Fire minutters gang fra basilikaen. Morgenmad er med, og I kan afbestille gratis helt frem til ankomstdagen.", slug: "h2-budapest", q: "Danubius Hotel District V, Sas utca 24, Budapest" },
  { id: "me", name: "Medos", stars: 3, web: "https://medoshotel.hu/en/", img: "https://medoshotel.hu/wp-content/uploads/2026/09/comfort-twin-2.jpg", alt: "Comfort-værelse", area: "Jókai tér 9 · 6. distrikt", score: "8,6", loc: "9,5", price: { thu: 9869, wed: 12988 }, food: true, cancel: false, tag: "Billigst",
    text: "Tæt på metroen ved Oktogon og gåafstand til barerne. Enkelt hotel, men morgenmaden er med.", slug: "medosz", q: "Medos Hotel, Jókai tér 9, Budapest" },
  { id: "re", name: "12 Revay", stars: 3, web: "https://12revay.accenthotels.com/en", img: "https://12revay.accenthotels.com/media/cache/heroSlideImage/uploads/12Revay/1920x1280%20-%20Slider%20desktop/Accent_12Revay_1920x1280_008.jpg", alt: "Hotellets facade", area: "Révay utca 12 · 6. distrikt", score: "8,9", loc: "9,7", price: { thu: 14231, wed: 18305 }, food: false, cancel: false,
    text: "I en sidegade ved basilikaen. Prisen er uden morgenmad og uden ret til afbestilling.", slug: "12-revay", q: "12 Revay Hotel, Révay utca 12, Budapest" },
  { id: "ze", name: "Zenit Palace", stars: 4, web: "https://budapest.zenithoteles.com/en/", img: "https://api.zenithoteles.com/hotels/45/images/IaSAyQEKT79K3TF.webp", alt: "Den overdækkede gårdhave", area: "Apáczai Csere János utca 7 · 5. distrikt", score: "9,0", loc: "9,8", price: { thu: 14248, wed: 18159 }, food: false, cancel: false, tag: "Ved floden",
    text: "50 meter fra Donau, med overdækket gårdhave. Morgenmad koster ca. 135 kr. ekstra om dagen.", slug: "zenit-budapest-palace", q: "Hotel Zenit Budapest Palace, Budapest" },
  { id: "an", name: "Three Corners Anna", stars: 3, web: "https://threecorners.com/budapest/hotel-anna/", img: "https://threecorners.com/wp-content/uploads/2022/12/Anna-Hotel-45_Executive-room-scaled.jpg", alt: "Executive-værelse", area: "Gyulai Pál utca 14 · 8. distrikt", score: "9,2", loc: null, price: { thu: 15520, wed: 19009 }, food: false, cancel: true,
    text: "Roligere gade, stadig tæt på det jødiske kvarter. Gratis afbestilling, men prisen er uden morgenmad.", slug: "the-three-corners-anna", q: "Three Corners Hotel Anna, Gyulai Pál utca 14, Budapest" },
  { id: "ma", name: "Mera", stars: 4, web: "https://merahotel.hu/?lang=en", img: "https://merahotel.hu/wp-content/uploads/2021/09/Standard-szoba-960x720.jpg", alt: "Superior-værelse", area: "Bajcsy-Zsilinszky út 31 · 6. distrikt", score: "9,3", loc: "9,6", price: { thu: 17142, wed: 21903 }, food: true, cancel: false, tag: "Højeste score",
    text: "Det bedst bedømte af de seks, med terrasse og morgenmad. Også det dyreste.", slug: "mera", q: "Mera Hotel, Bajcsy-Zsilinszky út 31, Budapest" }
];
// Airbnb flats with four bedrooms, at most 0.9 km from Deák tér, price for the whole flat. until = free cancellation until (wed trip).
// They share one list with the hotels, so votes and budgets work across both.
HOTELS.push(
  { id: "ed", flat: true, room: "14023335", name: "Airbnb ved Szimpla", title: "Ved Szimpla Kert", score: "4,92", reviews: 265, baths: 4, price: { wed: 10040, thu: 8276 }, until: "", dist: "0,7 km", img: "https://a0.muscache.com/im/pictures/50fb17e2-87a9-49e2-a4b0-a1f475d99891.jpg?im_w=720", q: "47.49813,19.06298", tag: "Vores valg",
    text: "Eget bad til hver og få skridt til ruinbarerne. Den laveste pris af de seks, og karakteren holder efter 265 omtaler." },
  { id: "mq", flat: true, room: "1729544530560929308", name: "Airbnb ved Madách tér", title: "Ved Madách tér", score: "5,0", reviews: 8, baths: 2, price: { wed: 12535, thu: 9857 }, until: "4. maj", dist: "0,2 km", img: "https://a0.muscache.com/im/pictures/hosting/Hosting-1729544530560929308/original/245f4e49-103e-4f09-8dec-d465db7c3d70.jpeg?im_w=720", q: "47.49836,19.05592", tag: "Mest centralt",
    text: "Bussen fra lufthavnen stopper næsten ved døren. Topkarakter, men kun otte omtaler endnu." },
  { id: "kl", flat: true, room: "2317415", name: "Airbnb ved Klauzál tér", title: "Ved Klauzál tér", score: "4,87", reviews: 278, baths: 4, price: { wed: 13054, thu: 10723 }, until: "5. april", dist: "0,9 km", img: "https://a0.muscache.com/im/pictures/371a1395-6d23-4815-a403-e97054d403a2.jpg?im_w=720", q: "47.49822,19.06583", tag: "",
    text: "Eget bad til hvert værelse og en balkon mod parken i det jødiske kvarter. Solidt afprøvet." },
  { id: "go", flat: true, room: "1567617600587743837", name: "Airbnb på Király utca", title: "På Király utca", score: "4,86", reviews: 28, baths: 2, price: { wed: 15452, thu: 13385 }, until: "4. maj", dist: "0,7 km", img: "https://a0.muscache.com/im/pictures/hosting/Hosting-1567617600587743837/original/c4014d4b-aa7c-47a8-a309-408efdc2a78f.jpeg?im_w=720", q: "47.5014,19.0621", tag: "",
    text: "To etager med privat terrasse og to køkkener, fem minutter fra Operaen. Vender mod gården, så der er ro." },
  { id: "a5", flat: true, room: "32312134", name: "Airbnb Area 51", title: "Area 51", score: "4,88", reviews: 229, baths: 4, price: { wed: 17700, thu: 14160 }, until: "5. april", dist: "0,9 km", img: "https://a0.muscache.com/im/pictures/21247d7b-91fe-47b8-b0f8-5cb0d2b68778.jpg?im_w=720", q: "47.501,19.0649", tag: "",
    text: "Rå, moderne stil med gulvvarme og eget bad til hvert værelse. Midt mellem barer og natsporvogn." },
  { id: "ba", flat: true, room: "1700862245501785596", name: "Airbnb ved Basilikaen", title: "Udsigt til Basilikaen", score: "5,0", reviews: 13, baths: 3, price: { wed: 19088, thu: 15433 }, until: "5. april", dist: "0,4 km", img: "https://a0.muscache.com/im/pictures/hosting/Hosting-1700862245501785596/original/7ce626d8-cd77-4f80-af6f-d52ac98472d7.jpeg?im_w=720", q: "47.5006,19.0507", tag: "Mest luksus",
    text: "Ny luksuslejlighed med balkon mod basilikaen. Ingen fester: lejligheden har støjmåler." }
);
const CATS = { bad: "Bade", mad: "Mad og vin", hist: "Historie", akt: "Aktivt og skævt", by: "Byen og udsigt" };
// slots: day+part (m = morning, a = afternoon, e = evening). late = works after 21. h = hours incl. short walk.
const days = (ds, ps) => ds.flatMap(d => [...ps].map(p => d + "-" + p));
const ACTS = [
  { id: "slot", cat: "hist", name: "Slotsbjerget", area: "buda", h: 3, price: 35, s: 2, slots: days(["thu", "fri", "sat"], "ma"), pref: ["fri-m", "sat-m"],
    text: "Fiskerbastionen, Matthiaskirken og Buda Slot i én gåtur. Kom før kl. 9, hvis I vil have udsigten for jer selv.", fact: "Terrasserne er gratis. 35 kr. dækker de øverste tårne.", url: "https://hungaryunlocked.com/fishermans-bastion-budapest-guide/" },
  { id: "parl", cat: "hist", name: "Parlamentet indefra", area: "pest", h: 1.25, price: 275, s: 2, rain: 1, slots: days(["thu", "fri", "sat"], "ma"), pref: ["thu-m", "thu-a"],
    text: "45 minutter med audioguide forbi trapperne, kuplen og kronjuvelerne.", fact: "Kan være udsolgt 1–3 uger før.", book: ["Start af april", "Parlamentet: vælg tidspunkt"], url: "https://www.parlament.hu/web/visitors/ticket-prices" },
  { id: "dusk", cat: "by", name: "Kædebroen i skumringen", area: "river", h: 1.5, price: 0, s: 2, late: 1, slots: days(["wed", "thu", "fri", "sat"], "e"), pref: ["wed-e", "thu-e"],
    text: "Gå over til Buda, drej til højre langs floden, og se Parlamentet lyse op. En god første aften.", fact: "Gratis." },
  { id: "cita", cat: "by", name: "Citadella", area: "buda", h: 2, price: 0, s: 2, late: 1, slots: days(["wed", "thu", "fri", "sat"], "ae"), pref: ["fri-a", "sat-a"],
    text: "Den klassiske udsigt over hele byen, genåbnet i foråret 2026 efter mange år bag hegn.", fact: "Park og udsigt er gratis kl. 6–24. Udstillingen koster ca. 95 kr.", url: "https://gellerthegy.com/en/citadella" },
  { id: "rnat", cat: "bad", name: "Natbad i Rudas", area: "buda", h: 2.5, price: 290, s: 2, late: 1, rain: 1, slots: ["fri-e", "sat-e"], pref: ["fri-e"],
    text: "Osmannisk bad fra 1500-tallet og varm tagpool over Donau, åbent fra kl. 22 til 3.", fact: "Kun fredag og lørdag. Billetten sælges kun online.", book: ["2–3 uger før", "Natbad i Rudas: billet online"], url: "https://www.rudasfurdo.hu/en/opening-hours" },
  { id: "boat", cat: "akt", name: "Egen båd på Donau", area: "river", h: 1.5, price: 340, s: 2, slots: days(["wed", "thu", "fri", "sat"], "e"), pref: ["thu-e", "sat-e"],
    text: "En time med skipper forbi Parlamentet, når lyset bliver tændt. Dyrere end en turbåd, men I har den for jer selv.", fact: "Ca. 280–375 kr. pr. person ved fire.", book: ["2 uger før", "Båd: spørg efter en tid ved solnedgang"], url: "https://www.budapest-trip.com/guides/private-boat-hire-budapest/" },
  { id: "szim", cat: "mad", name: "Szimpla Kert", area: "pest", h: 1.5, price: 0, s: 2, late: 1, slots: days(["wed", "thu", "fri", "sat"], "e"), pref: ["sat-e", "wed-e"],
    text: "Ruinbaren, de andre er bygget efter. Kom før kl. 20 for at undgå køen, eller tag den som sidste stop.", fact: "Gratis adgang, åbent til kl. 4.", url: "https://hungaryunlocked.com/szimpla-kert-budapest-guide/" },
  { id: "hall", cat: "mad", name: "Den store markedshal", area: "pest", h: 1.5, price: 0, s: 2, rain: 1, slots: ["thu-m", "thu-a", "fri-m", "fri-a", "sat-m"], pref: ["sat-m", "thu-m"],
    text: "Paprika og salami i stuen, frokostboder på balkonen. God til en hurtig frokost.", fact: "Lørdag lukker den kl. 16.", url: "https://hungaryunlocked.com/great-market-hall-budapest-guide/" },
  { id: "cave", cat: "akt", name: "Grottekravling under Buda", area: "hills", h: 3.5, price: 465, s: 1, rain: 1, slots: days(["thu", "fri", "sat"], "ma"), pref: ["sat-a", "thu-a"],
    text: "Heldragt, hjelm og 2,5–3 timer på maven gennem smalle gange. Kræver ingen erfaring.", fact: "Ikke for jer, der har det svært i små rum. Starttider er ikke bekræftet.", book: ["3–4 uger før", "Grottetur: tjek starttider og book engelsk guide"], url: "https://hungaryunlocked.com/budapest-caves-caving-guide/" },
  { id: "szec", cat: "bad", name: "Széchenyi-badet", area: "park", h: 3, price: 285, s: 1, slots: days(["thu", "fri", "sat"], "ma"), pref: ["sat-a", "thu-a"],
    text: "De store gule udendørsbassiner i Byparken. Mere folkeliv og mindre stemning end Rudas.", fact: "255 kr. på hverdage. Tag håndklæde med, det kan ikke lejes.", book: ["1 uge før", "Széchenyi: billet online"], url: "https://hungaryunlocked.com/sizzling-szechenyi-thermal-baths-a-must-visit-oasis/" },
  { id: "flip", cat: "akt", name: "Flippermuseet", area: "north", h: 2, price: 105, s: 1, late: 1, rain: 1, slots: ["wed-e", "thu-e", "fri-e", "sat-a", "sat-e"], pref: ["sat-e", "sat-a"],
    text: "Over 160 maskiner og frit spil på én billet. Oplagt til en turnering, når I er fire.", fact: "Ons–fre fra kl. 16, lørdag fra 13. Lukker kl. 24.", url: "https://hungaryunlocked.com/budapest-pinball-museum/" },
  { id: "syna", cat: "hist", name: "Dohány-synagogen", area: "pest", h: 1.5, price: 280, s: 1, rain: 1, slots: ["thu-m", "thu-a", "fri-m"], pref: ["thu-a", "fri-m"],
    text: "Europas største synagoge med 45 minutters guidet tur. Fortsæt ud i det jødiske kvarter bagefter.", fact: "Lukket lørdag, lukker tidligt fredag. Dæk skuldre og knæ.", url: "https://hungaryunlocked.com/dohany-street-synagogue-budapest-guide/" },
  { id: "wine", cat: "mad", name: "Vinsmagning under slottet", area: "buda", h: 2, price: 290, s: 1, rain: 1, slots: ["thu-e", "fri-a", "sat-a"], pref: ["fri-a", "sat-a"],
    text: "Syv ungarske vine i Fausts kælder under Hess András tér. Passer lige efter slotsbjerget.", fact: "Fra 39 euro. Bekræft, at smagningen stadig kører.", book: ["4–6 uger før", "Vinsmagning hos Faust: skriv og reservér"], url: "https://budacastlebudapest.com/faust-wine-cellar-buda-castle/" },
  { id: "basi", cat: "by", name: "Basilikaens tårn", area: "pest", h: 1, price: 95, s: 1, slots: [...days(["thu", "fri", "sat"], "ma"), "sun-m"], pref: ["thu-a", "fri-a"],
    text: "Den hurtigste udsigt i Pest. God til et hul på en time.", fact: "Tårnet er åbent kl. 9–19.", url: "https://www.trvlogue.com/en/st-stephens-basilica-budapest-tickets" },
  { id: "shoe", cat: "hist", name: "Skoene ved Donau og sporvogn 2", area: "river", h: 1, price: 0, s: 1, slots: [...days(["thu", "fri", "sat"], "ma"), "sun-m"], pref: ["thu-m", "fri-a"],
    text: "Stille mindested ved floden. Tag sporvogn 2 derfra langs kajen, den bedste tur for prisen af en billet.", fact: "Mindestedet er gratis." },
  { id: "mark", cat: "mad", name: "Søndagsmarked i Szimpla", area: "pest", h: 1.5, price: 0, s: 1, slots: ["sun-m"], pref: ["sun-m"],
    text: "Ruinbaren er bondemarked om søndagen, med ost, brød og livemusik i gården.", fact: "Søndag kl. 9–14. Kræver et sent fly hjem.", url: "https://hungaryunlocked.com/szimpla-kert-budapest-guide/" },
  { id: "bunk", cat: "hist", name: "Hospital in the Rock", area: "buda", h: 1.5, price: null, s: 0, rain: 1, slots: [...days(["thu", "fri", "sat"], "ma")], pref: ["fri-a", "sat-a"],
    text: "Krigshospital og atombunker i klippen under slottet. En times guidet tur.", fact: "Under ti personer kan ikke reservere tid. Kom 20 minutter før. Prisen har vi ikke bekræftet.", url: "https://sziklakorhaz.eu/en/information" },
  { id: "musi", cat: "by", name: "House of Music", area: "park", h: 2, price: 105, s: 0, rain: 1, slots: [...days(["thu", "fri", "sat"], "ma"), "sun-m"], pref: ["thu-a", "sun-m"],
    text: "Bygningen med træerne gennem taget. Udstilling med lyd i hovedtelefoner og Sound Dome.", fact: "Ligger ved siden af Széchenyi.", url: "https://hungaryunlocked.com/house-of-music-budapest-guide/" },
  { id: "rdag", cat: "bad", name: "Rudas om dagen", area: "buda", h: 2.5, price: 290, s: 0, slots: ["thu-a", "fri-a", "sat-m", "sat-a"], pref: ["sat-a", "fri-a"],
    text: "Samme bad og tagpool uden at blive oppe. Vælg den i stedet for natbadet.", fact: "Torsdag og fredag er den tyrkiske del for alle fra kl. 11.", url: "https://www.rudasfurdo.hu/en/opening-hours" },
  { id: "cruz", cat: "by", name: "Aftentur med turbåd", area: "river", h: 1.5, price: 185, s: 0, slots: days(["wed", "thu", "fri", "sat"], "e"), pref: ["thu-e", "wed-e"],
    text: "Det billigere alternativ til egen båd, med en drink inkluderet.", fact: "Fra ca. 25 euro.", book: ["1 uge før", "Turbåd: billet til aftenafgang"], url: "https://hungaryunlocked.com/unusual-things-to-do-budapest/" },
  { id: "meme", cat: "hist", name: "Memento Park", area: "far", h: 3.5, price: 60, s: 0, slots: days(["thu", "fri", "sat"], "ma"), pref: ["sat-m", "fri-a"],
    text: "Her endte Lenin og de andre statuer efter 1989. 10 km ude, så den tager en halv dag.", fact: "Åbent kl. 10–18. 30–40 minutter hver vej.", url: "https://hungaryunlocked.com/memento-park-budapest/" },
  { id: "pals", cat: "akt", name: "Pál-völgyi-grotten", area: "hills", h: 2, price: 75, s: 0, rain: 1, slots: days(["thu", "fri", "sat"], "ma"), pref: ["fri-a", "thu-a"],
    text: "Den oprejste udgave af grotterne, en time med guide og almindeligt tøj.", fact: "Tur hver time kl. 10.15–16.15. 11–12 grader indenfor.", url: "https://www.dunaipoly.hu/en/places/interpretation-sites/pal-volgyi-cave" },
  { id: "ecse", cat: "akt", name: "Ecseri loppemarked", area: "far", h: 3, price: 0, s: 0, slots: ["sat-m"], pref: ["sat-m"],
    text: "Sovjetiske ure, gamle skilte og rigtigt skrammel i byens udkant.", fact: "Bedst lørdag morgen. Tag kontanter med.", url: "https://hungaryunlocked.com/unusual-things-to-do-budapest/" }
];
// Restaurants: nights open (verified days only). late = kitchen works for a 21.30 arrival.
const FOOD = [
  { id: "gett", name: "Gettó Gulyás", s: 2, nights: ["wed", "thu", "fri", "sat"], late: 1, text: "Ungarske gryderetter i det jødiske kvarter. Det sikre første valg.", fact: "Wesselényi u. 18 · dagligt 12–23 · gulaschsuppe ca. 60 kr.", book: 1 },
  { id: "n28", name: "N28 Wine and Kitchen", s: 2, nights: ["wed", "thu", "fri", "sat"], text: "Moderne ungarsk med Michelin Bib Gourmand. Menuen skifter dagligt.", fact: "Nagymező u. 28 · tir–lør · hovedret ca. 185 kr.", book: 1 },
  { id: "maze", name: "Mazel Tov", s: 2, nights: ["wed", "thu", "fri", "sat"], late: 1, text: "Mellemøstlige retter til deling i en overdækket gårdhave med livemusik.", fact: "Akácfa u. 47 · til 23, weekend til 24 · hummus ca. 60 kr.", book: 1 },
  { id: "rose", name: "Rosenstein", s: 1, nights: ["wed", "thu", "fri", "sat"], text: "Klassisk ungarsk-jødisk familiekøkken. Prøv gåselåret.", fact: "Mosonyi u. 3 · man–lør 12–23 · gåselår ca. 160 kr.", book: 1 },
  { id: "time", name: "Time Out Market", s: 1, nights: ["wed", "thu", "fri", "sat"], text: "Madhal, hvor alle fire kan vælge forskelligt. Intet krav om bord.", fact: "Blaha Lujza tér 1 · køkkener til kl. 22" },
  { id: "cabr", name: "Cabrio", s: 0, nights: ["wed", "thu", "fri", "sat"], text: "Naturvin og små retter med Bib Gourmand.", fact: "Kamermayer Károly tér · ons–lør", book: 1 },
  { id: "bork", name: "Borkonyha", s: 0, nights: ["wed", "thu", "fri", "sat"], text: "Michelin-stjerne uden stivhed. Hvis I vil have én stor aften.", fact: "Sas u. 3 · fire retter ca. 755 kr.", book: 1 }
];
