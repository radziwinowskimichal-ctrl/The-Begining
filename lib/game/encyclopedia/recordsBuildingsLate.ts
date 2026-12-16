import type { EncyclopediaRecordBlueprint } from './types';

export const BUILDING_LATE_RECORDS: EncyclopediaRecordBlueprint[] = [
  {
    entryId: 'building:foundry',
    category: 'buildings',
    era: 2,
    art: 'building-foundry',
    relatedIds: ['tech:bronze_work', 'tech:iron_craft', 'resource:copper', 'tribe:solarii'],
    pl: {
      dating: 'ok. 2 600 p.n.e. – 400 n.e.',
      discipline: 'Archeometalurgia i historia hutnictwa',
      figureCaption: 'Odlewnia z tyglami szamotowymi, miechami nożnymi i kamiennymi formami do odlewu brązu.',
      lead: 'Odlewnia epoki brązu i antyku była pierwszym wyspecjalizowanym zakładem przemysłowym wymagającym ciągłego dopływu węgla drzewnego, rud z odległych kopalń oraz precyzyjnych form dwudzielnych i wosku traconego.',
      paragraphs: [
        'Wykopaliska w greckim Laurion, w rzymskim Rio Tinto czy synajskich warsztatach z Qantir (Pi-Ramzes) odsłoniły całe hale metalurgiczne z dziesiątkami równoległych palenisk, tyglami o pojemności kilku litrów stopu i kamiennymi kowadłami.',
        'W odlewniach epoki brązu wprowadzono metodę na wosk tracony: woskową figurkę lub ornament oblepiano gliną, wypalano (wosk wytapiał się przez otwory), a powstałą pustą formę wypełniano płynnym brązem — osiągając szczegóły niemożliwe do odkucia młotem.',
      ],
      scientificFacts: [
        'W Egipcie w Qantir (XIII w. p.n.e.) archeolodzy odkryli wielką królewską odlewnię brązu wyposażoną w kanały wentylacyjne przystosowane do pracy kilku zespołów miechów nożnych jednocześnie.',
        'Wytop jednej tony miedzi wymagał w starożytności zużycia od 10 do ponad 20 ton drewna zamienionego w węgiel drzewny, co prowadziło do lokalnego wylesiania wokół okręgów górniczych.',
        'Największe zachowane skarby odlewnicze epoki brązu w Europie Środkowej zawierają setki uszkodzonych narzędzi składowanych celowo jako „złom” do ponownego przetopienia.',
      ],
    },
    en: {
      dating: 'c. 2,600 BCE – 400 CE',
      discipline: 'Archaeometallurgy & Industrial History',
      figureCaption: 'Metal foundry equipped with foot-operated bellows, ceramic crucibles, and stone casting molds.',
      lead: 'Bronze and Classical foundries were antiquity’s first specialized industrial workshops, uniting charcoal logistics, imported ores, two-part molds, and lost-wax precision casting.',
      paragraphs: [
        'Excavations at Pi-Ramesses (Qantir) in Egypt, Laurion in Greece, and Rio Tinto in Iberia revealed multi-furnace casting halls handling liters of molten bronze at once.',
        'With lost-wax casting, artisans sculpted intricate wax models inside clay shells, melted out the wax, and poured molten alloy to reproduce details impossible by hammering.',
      ],
      scientificFacts: [
        'At 13th-century BCE Qantir in Egypt, a royal foundry ran rows of multi-person foot bellows feeding high-capacity crucibles.',
        'Smelting one ton of ancient copper typically consumed 10–20 tons of timber converted to charcoal.',
        'European Bronze Age “founder’s hoards” preserve hundreds of broken axes and sickles stockpiled specifically for recycling.',
      ],
    },
    de: {
      dating: 'ca. 2.600 v. Chr. – 400 n. Chr.',
      discipline: 'Archäometallurgie',
      figureCaption: 'Gießerei mit Tontiegeln, Fußblasebälgen und zweiteiligen Stein-Gussformen.',
      lead: 'Antike Gießereien waren erste spezialisierte Industriebetriebe für Serien- und Wachsausschmelzguss aus Kupfer, Zinn und Eisen.',
      paragraphs: [
        'Ausgrabungen wie im ägyptischen Qantir belegen ganze Werkshallen mit parallelen Schmelzöfen für Waffen und Werkzeuge.',
        'Mit dem Wachsausschmelzverfahren gossen Handwerker selbst filigrane Ornamente und Hohlfiguren, die sich mit keinem Hammer schmieden ließen.',
      ],
      scientificFacts: [
        'Die Schmelze einer Tonne Kupfer benötigte oft 10 bis 20 Tonnen Holz als Holzkohle.',
        'Der Wachsausschmelzguss erlaubte feinste Reliefs ohne Nachschmieden.',
        'Sogenannte Brucherzhorte belegen gezieltes Metall-Recycling.',
      ],
    },
  },
  {
    entryId: 'building:agora',
    category: 'buildings',
    era: 2,
    art: 'building-agora',
    relatedIds: ['tech:weights', 'tech:coinage', 'unit:caravan', 'tribe:solarii', 'building:wonder_forum'],
    pl: {
      dating: 'ok. 1 200 p.n.e. – 450 n.e.',
      discipline: 'Urbanistyka i historia prawa handlowego',
      figureCaption: 'Zacieniony portyk handlowy i plac miejski ze stołami kupieckimi, wagami wzorcowymi i miarami objętości.',
      lead: 'Agora grecka oraz lewantyńskie place bramne były zarazem halą targową, urzędem kontroli miar i sercem życia obywatelskiego starożytnych miast.',
      paragraphs: [
        'W starożytnych polis urzędnicy zwani agoranomami przechadzali się między straganami, pilnując dokładności wag przy użyciu państwowych odważników z ołowiu i brązu oraz zwalczając fałszerstwa żywności i monet.',
        'Wokół placu wyrastały z czasem zadaszone kolumnady (stoa), gdzie schronienie przed słońcem i deszczem znajdowali nie tylko kupcy z amforami oliwy czy ryb, lecz także filozofowie, sędziowie i poeci — dlatego z greckiej agory narodziła się debata publiczna.',
      ],
      scientificFacts: [
        'Na ateńskiej Agorze zachowały się kamienne płyty ze wzorcowymi otworami (sekoma) do natychmiastowej weryfikacji pojemności amfor i naczyń rynkowych.',
        'Wczesne stoiska na Agorze oddzielały strefy handlu — osobne rzędy służyły sprzedaży świeżych ryb, czosnku, garnków i niewolników.',
        'Wykopaliska na ateńskiej Agorze odsłoniły także setki glinianych skorupek (ostrakonów) używanych do tajnego głosowania nad wygnaniem polityków zagrażających demokracji.',
      ],
    },
    en: {
      dating: 'c. 1,200 BCE – 450 CE',
      discipline: 'Ancient Urbanism & Market Law',
      figureCaption: 'Colonnaded civic marketplace housing merchant tables, bronze check-weights, and standard jars.',
      lead: 'More than an open bazaar, the Levantine gate-square and Greek agora fused regulated commodity trade, state weight inspection, and civic public debate in one central plaza.',
      paragraphs: [
        'Civic magistrates (agoranomoi) patrolled stalls checking bronze and lead market weights, policing food spoilage, and settling commercial disputes.',
        'Shaded stoas bordering the plaza sheltered fishmongers, olive-oil dealers, bankers, and philosophers alike—making the marketplace the cradle of public debate.',
      ],
      scientificFacts: [
        'At Athens’ Agora, limestone measuring blocks (sekomata) provided calibrated cutouts to verify liquid and grain vessels on the spot.',
        'Market districts grouped goods into distinct lanes for garlic, salted fish, olive oil, pottery, and banking tables.',
        'Excavations on the Athenian Agora recovered hundreds of painted pottery sherds (ostraka) cast in votes to exile overly ambitious politicians.',
      ],
    },
    de: {
      dating: 'ca. 1.200 v. Chr. – 450 n. Chr.',
      discipline: 'Antiker Städtebau & Marktgeschichte',
      figureCaption: 'Marktplatz mit Säulenhallen, Wechselbänken und staatlichen Eichmaßen.',
      lead: 'Die Agora vereinte regulierten Warenhandel, staatliche Maßkontrolle und politische Bürgerversammlung im Herzen der Stadt.',
      paragraphs: [
        'Marktaufseher (Agoranomoi) prüften Gewichte und Münzen, während Säulenhallen (Stoai) Händlern, Richtern und Philosophen gleichermaßen Schatten boten.',
        'Getrennte Sektoren für Fisch, Öl, Töpferwaren und Geldwechsler machten den Platz zum wirtschaftlichen und politischen Nervenzentrum der Polis.',
      ],
      scientificFacts: [
        'Eichtische (Sekomata) auf der Athener Agora erlaubten sofortige Kontrolle von Hohlmaßen.',
        'Scherbengerichte (Ostrakismos) nutzten Tonscherben zur Abstimmung über politische Verbannung.',
        'Verschiedene Waren besaßen feste Marktsektoren für Fisch, Öl, Töpferwaren und Geldwechsler.',
      ],
    },
  },
  {
    entryId: 'building:tablet_house',
    category: 'buildings',
    era: 2,
    art: 'building-tablet_house',
    relatedIds: ['tech:writing', 'tribe:sylvanii', 'building:academy', 'building:wonder_library'],
    pl: {
      dating: 'ok. 3 200 – 500 p.n.e.',
      discipline: 'Asyriologia i historia edukacji',
      figureCaption: 'Sumeryjska „Edubba” — dom tabliczek ze stertami glinianych ćwiczeń szkolnych, rylcami trzcinowymi i katalogiem rachunków.',
      lead: 'Edubba (dosł. „dom tabliczek”) w miastach Sumeru i Babilonii była najstarszą udokumentowaną instytucją szkoły i archiwum — kształciła pisarzy administracji, rachmistrzów i kopistów mitów.',
      paragraphs: [
        'Wykopaliska w Nippur, Ur i Mari dostarczyły tysięcy okrągłych tabliczek uczniowskich („bułeczek szkolnych”): na jednej stronie widnieje staranny rząd znaków wyciśnięty przez nauczyciela („ummia”), a na odwrocie lub poniżej — nieporadna kopia wykonywana przez ucznia, którą po ocenie moczono i ponownie rozgniatano.',
        'Nauka obejmowała nie tylko kilkaset znaków klinowych i dwujęzyczne słowniki sumeryjsko-akadyjskie, ale także tabliczki mnożenia, obliczanie objętości rowów melioracyjnych i zasady pomiaru gruntów.',
      ],
      scientificFacts: [
        'W domu pewnego mistrza w mieście Ur (XVIII w. p.n.e.) archeolodzy znaleźli ponad 1500 tabliczek szkolnych i literackich leżących wciąż w porządku edukacyjnym na podłodze.',
        'Jedno z zachowanych opowiadań szkolnych z Sumeru („Dni szkolne”) żartobliwie opisuje ucznia spóźnionego na lekcję i próbującego przekupić surowego nauczyciela zaproszeniem na kolację w domu ojca.',
        'Kobiety również bywały wykształconymi pisarkami (narzędzia i sygnatury w Mari czy w klasztorach w Sippar potwierdzają pisarki zwane munus.dub.sar).',
      ],
    },
    en: {
      dating: 'c. 3,200 – 500 BCE',
      discipline: 'Assyriology & History of Education',
      figureCaption: 'Mesopotamian edubba archive filled with practice clay lentils, reed styli, and ration ledgers.',
      lead: 'Sumer’s edubba (“tablet house”) stands as humanity’s earliest documented school and state archive, drilling scribes in accounting, canal geometry, lexical dictionaries, and epic literature.',
      paragraphs: [
        'Excavations at Nippur and Ur preserve thousands of bun-shaped school tablets: one side displays the teacher’s crisp model wedges while the other holds the student’s clumsy imitation before the damp clay was recycled.',
        'Curriculum progressed from simple stylus strokes to bilingual Sumerian-Akkadian word lists, multiplication tables, earthwork volume calculations, and classical hymns.',
      ],
      scientificFacts: [
        'A single 18th-century BCE scribe’s house in Ur preserved over 1,500 neatly ordered school and literary clay tablets.',
        'A surviving Sumerian essay (“Schooldays”) comically depicts a tardy student bribing his strict master with a home dinner.',
        'Archives from Sippar and Mari confirm trained female scribes (munus.dub.sar) serving palaces and temples.',
      ],
    },
    de: {
      dating: 'ca. 3.200 – 500 v. Chr.',
      discipline: 'Altorientalistik & Bildungsgeschichte',
      figureCaption: 'Mesopotamisches „Tafelhaus“ (Edubba) mit runden Übungstafeln und Schreibrohrgriffen.',
      lead: 'Das sumerische Edubba („Tafelhaus“) gilt als erste nachgewiesene Schule der Geschichte – es bildete Schreiber für Buchhaltung, Feldvermessung und Verwaltung aus.',
      paragraphs: [
        'Runde Schülertafeln aus Nippur und Ur zeigen noch die Meisterhand auf der Vorder- und die Übungskopie des Schülers auf der Rückseite.',
        'Der Lehrplan umfasste zweisprachige Wörterlisten, Einmaleins-Tabellen, Kanalvolumen-Rechnungen sowie literarische Hymnen.',
      ],
      scientificFacts: [
        'In einem einzigen Schulhaus in Ur aus dem 18. Jh. v. Chr. lagen über 1.500 geordnete Lehr- und Literaturtafeln.',
        'Sumerische Schultexte schildern humorvoll verspätete Schüler und strenge Aufseher.',
        'Aus Mari und Sippar sind auch ausgebildete weibliche Schreiberinnen belegt.',
      ],
    },
  },
  {
    entryId: 'building:ramparts',
    category: 'buildings',
    era: 2,
    art: 'building-ramparts',
    relatedIds: ['building:palisade', 'tech:masonry', 'unit:spearman', 'tribe:ferran'],
    pl: {
      dating: 'ok. 2 600 p.n.e. – 400 n.e.',
      discipline: 'Archeologia fortyfikacji i inżynierii wojskowej',
      figureCaption: 'Potężny mur kamienno-ziemny z wysuniętymi basztami flankującymi i blankami chroniącymi załogę.',
      lead: 'Przejście z ostrokołu na grube mury z kamienia łamanego, cegły suszonej lub konstrukcji drewniano-ziemnych chroniło miasto zarówno przed podpaleniem bram, jak i przed pierwszymi taranami.',
      paragraphs: [
        'Sama wysokość muru szybko przestała wystarczać: architekci epoki brązu i żelaza (od hetyckiej Hattusy i Myken po celtyckie oppida typu murus gallicus) wprowadzili wystające baszty umożliwiające ostrzał boczny napastników podchodzących pod lico muru.',
        'Kamienna podmurówka izolowała suszoną cegłę przed podmyciem i podkopem, a wypełnienie rdzenia muru ziemią i gruzem doskonale tłumiło wstrząsy uderzeń tarana.',
      ],
      scientificFacts: [
        'Mury mykeńskie z wielkich nieobrobionych głazów bez zaprawy sprawiały na późniejszych Grekach takie wrażenie, że przypisywali ich wzniesienie mitycznym Cyklopom („mury cyklopowe”).',
        'Celtycki murus gallicus wzmacniał kamienną elewację wewnętrzną kratownicą dębowych belek zbitych żelaznymi gwoździami — dzięki czemu był odporny zarówno na taran, jak i ogień.',
        'Najstarsze mury obronne Jerycha z kamienia sięgają już ok. 8000 r. p.n.e., lecz były wtedy zjawiskiem wyjątkowym.',
      ],
    },
    en: {
      dating: 'c. 2,600 BCE – 400 CE',
      discipline: 'Archaeology of Fortification & Military Engineering',
      figureCaption: 'Thick stone-and-earth curtain walls studded with projecting flanking towers and crenellated walkways.',
      lead: 'Replacing simple timber stockades with composite walls of stone, rammed earth, and mudbrick defended urban centers against fire arrows, mining, and early battering rams.',
      paragraphs: [
        'Height alone was not enough: engineers from Hittite Hattusa and Mycenae to Celtic oppida added projecting bastion towers so archers could enfilade sappers hugging the wall base.',
        'Rubble-filled cores absorbed battering impacts far better than thin stone screens, while stone plinths protected upper mudbrick from rain and undermining.',
      ],
      scientificFacts: [
        'Classical Greeks marveled so deeply at Bronze Age Mycenae’s boulder walls that they attributed them to giant Cyclopes.',
        'The Celtic murus gallicus interlocked oak crossbeams inside stone-faced rubble, resisting both fire and Roman battering rams.',
        'Early stone towers at Jericho remarkably predate the era by five millennia (~8000 BCE) before urban walls became widespread.',
      ],
    },
    de: {
      dating: 'ca. 2.600 v. Chr. – 400 n. Chr.',
      discipline: 'Festungsarchäologie',
      figureCaption: 'Starke Stein-Erde-Ringmauer mit flankierenden Wehrtürmen und Brustwehr.',
      lead: 'Massive Stein-, Lehmziegel- und Schalenmauern schützten frühe Städte wirksam vor Brandgeschossen, Untergrabung und Rammböcken.',
      paragraphs: [
        'Vorspringende Türme erlaubten Flankenbeschuss direkt entlang der Mauerflucht, während geschüttete Erdkerne Stöße elastisch abfingen.',
        'Vom hethitischen Hattusa über Mykene bis zum keltischen Murus Gallicus passte sich die Festungsbaukunst laufend neuen Belagerungswaffen an.',
      ],
      scientificFacts: [
        'Spätere Griechen hielten die riesigen Steinblöcke Mykenes für Werke mythischer Kyklopen.',
        'Der keltische Murus Gallicus verband eisenvernagelte Eichenbalken mit Steinverblendung gegen Feuer und Rammböcke.',
        'Steinfundamente schützten Lehmziegelaufbauten vor Grundwasser.',
      ],
    },
  },
  {
    entryId: 'building:aqueduct',
    category: 'buildings',
    era: 3,
    art: 'building-aqueduct',
    relatedIds: ['tech:architecture', 'tech:watermill', 'era:3', 'building:canal'],
    pl: {
      dating: 'ok. 700 p.n.e. – 450 n.e.',
      discipline: 'Inżynieria hydrauliczna świata klasycznego',
      figureCaption: 'Kamienna arkada akweduktu niosąca kryte koryto ze słodką wodą źródlaną ze stałym spadkiem grawitacyjnym.',
      lead: 'Akwedukt był triumfem czystej hydrologii grawitacyjnej: przez dziesiątki kilometrów tuneli, syfonów i łuków arkadowych utrzymywał spadek zaledwie kilku milimetrów na każdy metr trasy.',
      paragraphs: [
        'Wbrew powszechnemu widokowi rzymskich mostów arkadowych średnio 80–90% długości antycznych akweduktów biegło pod ziemią w wyłożonych wodoodpornym tynkiem (opus signinum) kanałach chroniących wodę przed słońcem, zanieczyszczeniami i wrogiem. Arkady stawiano głównie przy pokonywaniu dolin, aby nie stracić wysokości hydraulicznej.',
        'Stały dopływ czystej wody źródlanej zasilał setki publicznych fontann, łaźni, miejskich kanałów sanitarnych oraz zespołów kaskadowych młynów wodnych (jak słynny zespół z Barbegal w Galii), umożliwiając funkcjonowanie metropolii liczących setki tysięcy mieszkańców.',
      ],
      scientificFacts: [
        'Pierwsze wielkie dalekosiężne akwedukty na łukach wybudowali już Asyryjczycy — akwedukt króla Sennacheryba pod Jerwan (ok. 690 p.n.e.) niósł wodę do Niniwy przez kamienny most z pięciu łuków.',
        'Jedenaście akweduktów starożytnego Rzymu dostarczało ok. 1 miliarda litrów wody dziennie dla miliona mieszkańców miasta — wskaźnik przewyższający wiele współczesnych miast przed XIX wiekiem.',
        'Słynny Pont du Gard we Francji ma zaledwie ok. 2,5 cm spadku na każde 100 metrów długości kanału (nachylenie 0,025%).',
      ],
    },
    en: {
      dating: 'c. 700 BCE – 450 CE',
      discipline: 'Classical Hydraulic Engineering',
      figureCaption: 'Multi-tiered stone arcade carrying a covered fresh-water channel at an exact gravity gradient.',
      lead: 'Classical aqueducts mastered pure gravity hydraulics: guiding mountain spring water across tens of kilometers of tunnels, inverted siphons, and arcades along gradients measured in millimeters per meter.',
      paragraphs: [
        'Despite iconic stone bridges, 80–90% of most ancient aqueduct routes ran underground inside waterproof mortar-lined conduits to stay cool, clean, and secure; tall arcades were erected only across deep valleys to preserve elevation.',
        'Continuous pressurized flow fed neighborhood fountains, public baths, sewer flushing, and cascaded watermills—sustaining urban populations numbering in the hundreds of thousands.',
      ],
      scientificFacts: [
        'Assyrian king Sennacherib built one of history’s earliest stone bridge-aqueducts at Jerwan around 690 BCE to water Nineveh.',
        'Rome’s eleven aqueducts delivered roughly one billion liters of fresh water daily across a city of nearly one million inhabitants.',
        'The Pont du Gard’s channel descends at an astonishingly gentle slope of just 2.5 cm per 100 meters.',
      ],
    },
    de: {
      dating: 'ca. 700 v. Chr. – 450 n. Chr.',
      discipline: 'Antike Wasserbautechnik',
      figureCaption: 'Mehrstöckige Bogenbrücke einer antiken Fernwasserleitung.',
      lead: 'Antike Aquädukte transportierten klares Quellwasser über Dutzende Kilometer allein durch Schwerkraft mit präzise vermessenem Minimalgefälle.',
      paragraphs: [
        'Bis zu 90 % der Trassen verliefen geschützt unterirdisch; gewaltige Bogenbrücken überquerten nur tiefe Täler, um die Wasserhöhe zu halten.',
        'Ein stetiger Fluss speiste öffentliche Brunnen, Thermen, Kanäle und kaskadenförmige Mühlenanlagen für Großstädte mit hunderttausenden Einwohnern.',
      ],
      scientificFacts: [
        'Einen der frühesten steinernen Aquädukte errichtete bereits um 690 v. Chr. der assyrische König Sanherib bei Jerwan.',
        'Elf Aquädukte versorgten das antike Rom mit rund einer Milliarde Litern Frischwasser pro Tag.',
        'Das Gefälle am Pont du Gard beträgt lediglich etwa 2,5 cm pro 100 Meter.',
      ],
    },
  },
  {
    entryId: 'building:academy',
    category: 'buildings',
    era: 3,
    art: 'building-academy',
    relatedIds: ['tech:philosophy', 'tech:theatre', 'building:tablet_house', 'building:wonder_library'],
    pl: {
      dating: 'ok. 387 p.n.e. – 529 n.e.',
      discipline: 'Historia nauki i instytucji akademickich',
      figureCaption: 'Zaciszny gaj oliwny i perystyl szkoły filozoficznej ze zwojami geometrii, globusem nieba i miejscem dysput.',
      lead: 'Grecka Akademia (założona ok. 387 p.n.e. w świętym gaju pod Atenami przez Platona) zapoczątkowała model wspólnoty badawczej opartej na otwartym dialogu, matematyce i krytycznym sprawdzaniu hipotez.',
      paragraphs: [
        'W przeciwieństwie do zamkniętych szkół kapłańskich chroniących tajemną wiedzę, w Akademii Platona oraz w późniejszym Likejonie Arystotelesa prowadzono zespołowe badania porównawcze: katalogowano konstytucje 158 państw greckich, badano anatomię zwierząt, logikę formalną i geometrię brył.',
        'Słowo „akademia” przetrwało ponad dwa i pół tysiąca lat jako nazwa najwyższych instytucji naukowych właśnie dzięki tej ciągłości — działającej w Atenach niemal dziewięć stuleci aż do zamknięcia szkół pogańskich w 529 r. n.e.',
      ],
      scientificFacts: [
        'Arystotelesowskie Liceum (Likejon) prowadziło prawdopodobnie najstarsze systematyczne zbiory historii naturalnej oraz bibliotekę naukową z klasyfikacją tematyczną.',
        'Tradycja słynnego napisu nad bramą Akademii („Niech nie wchodzi tu nikt, kto nie zna geometrii”) podkreślała prymat ścisłego myślenia nad samą retoryką.',
        'Mimo że pierwotna Akademia powstała w publicznym gimnazjonie, szybko stała się wzorem dla królewskich instytucji badawczych, w tym słynnego Muzejonu w Aleksandrii.',
      ],
    },
    en: {
      dating: 'c. 387 BCE – 529 CE',
      discipline: 'History of Science & Higher Learning',
      figureCaption: 'Shaded philosophical peristyle and garden courtyard housing geometry models and scroll racks.',
      lead: 'Plato’s Academy (founded c. 387 BCE in an olive grove outside Athens) pioneered the enduring model of a scholarly research community devoted to mathematics, formal logic, and open critical debate.',
      paragraphs: [
        'Unlike closed priestly orders guarding esoteric lore, Plato’s Academy and Aristotle’s Lyceum organized collaborative empirical research—cataloging 158 Greek city constitutions, dissecting marine life, and systematizing geometry and logic.',
        'The Athenian schools operated in evolving forms for nearly nine centuries until 529 CE, bequeathing the very word “academy” to modern universities.',
      ],
      scientificFacts: [
        'Aristotle’s Lyceum compiled systematic biological collections and established one of the earliest subject-indexed research libraries.',
        'Tradition credited the Academy’s gate with the motto “Let no one ignorant of geometry enter,” linking philosophy to mathematical rigor.',
        'Athenian philosophical schools provided the direct blueprint for Alexandria’s state-funded Mouseion.',
      ],
    },
    de: {
      dating: 'ca. 387 v. Chr. – 529 n. Chr.',
      discipline: 'Wissenschafts- und Bildungsgeschichte',
      figureCaption: 'Säulenhof einer antiken Philosophenschule mit Schriftrollen und Himmelsglobus.',
      lead: 'Platons um 387 v. Chr. vor Athen gegründete Akademie begründete das Modell einer offenen Forschungsgemeinschaft für Mathematik, Logik und kritische Debatte.',
      paragraphs: [
        'Anders als geschlossene Priesterschulen organisierten Akademie und Aristoteles’ Lykeion arbeitsteilige Forschung – von 158 Staatsverfassungen bis zur systematischen Tierkunde.',
        'Über fast neun Jahrhunderte blieb Athen ein lebendiger Bezugspunkt, der unserem Wort „Akademie“ bis heute seinen Namen gab.',
      ],
      scientificFacts: [
        'Die athenische Tradition wirkte fast neun Jahrhunderte fort bis 529 n. Chr.',
        'Aristoteles’ Lykeion baute die erste nach Sachgebieten geordnete Forschungsbibliothek auf.',
        'Das Vorbild der Akademie prägte direkt das alexandrinische Museion.',
      ],
    },
  },
  {
    entryId: 'building:wonder_library',
    category: 'buildings',
    era: 3,
    art: 'building-wonder_library',
    relatedIds: ['tech:philosophy', 'building:academy', 'building:tablet_house', 'era:3'],
    pl: {
      dating: 'ok. 295 p.n.e. – III/IV w. n.e.',
      discipline: 'Historia starożytna i filologia hellenistyczna',
      figureCaption: 'Monumentalny Muzejon ze zwojami papirusowymi, salą tłumaczy i obserwatorium astronomów.',
      lead: 'Wielka Biblioteka w Aleksandrii (część królewskiego Muzejonu Ptolemeuszy) zgromadziła najambitniejszy projekt badawczy antyku — próbę skatalogowania, przekładu i krytycznej edycji całej dostępnej wiedzy piśmienniczej świata śródziemnomorskiego.',
      paragraphs: [
        'W jej murach Eratostenes obliczył obwód Ziemi z dokładnością kilku procent, Kallimach stworzył pierwszy w dziejach katalog biblioteczny z podziałem na autorów i gatunki (Pinakes), a uczeni opracowali krytyczne wydania Homera ze znakami korektorskimi.',
        'Współczesny konsensus historyków obala popularny mit o „jednym pożarze Juliusza Cezara, który cofnął ludzkość o tysiąc lat”. Zniszczenie zbiorów było procesem wielowiekowym: najpierw ogień w dokach w 48 r. p.n.e. spalił część magazynów, następnie instytucja ucierpiała podczas wojen domowych cesarza Aureliana (272 r. n.e.), cięć dotacji cesarskich oraz burzliwych przemian religijnych IV wieku — przy czym kluczowe dzieła naukowe były już wcześniej kopiowane w Pergamonie, Rzymie, Konstantynopolu i później w Bagdadzie.',
      ],
      scientificFacts: [
        'Bibliotekarze aleksandryjscy płacili kapitanom statków za pożyczenie oryginalnych zwojów na czas wykonania kopii na papirusie — oryginały zatrzymywano często w Bibliotece, odsyłając właścicielom czyste odpisy („księgi ze statków”).',
        'Realne szacunki historyków mówią o ok. 200–400 tysiącach zwojów papirusowych w szczytowym momencie; jeden zwój mieścił znacznie mniej tekstu niż współczesny kodeks książkowy.',
        'Zanikanie Biblioteki trwało ponad 400 lat na skutek wojen domowych, kryzysów finansowych Cesarstwa oraz starzenia się nietrwałego papirusu.',
      ],
    },
    en: {
      dating: 'c. 295 BCE – 3rd/4th century CE',
      discipline: 'Hellenistic History & Classical Philology',
      figureCaption: 'Colonnaded halls of the Mouseion housing papyrus scroll racks and scholars’ tables.',
      lead: 'As part of the Ptolemaic Mouseion, the Great Library of Alexandria united scholars across astronomy, geometry, medicine, and philology in an unprecedented effort to collect, translate, and catalog the known Mediterranean archive.',
      paragraphs: [
        'Inside its halls, Eratosthenes measured Earth’s circumference, Callimachus authored the pioneering multi-volume Pinakes catalog, and editors standardized Homeric texts.',
        'Modern historians reject the melodramatic myth of a single catastrophic blaze erasing millennia of science. The decline unfolded over four centuries through Julius Caesar’s 48 BCE dockside fire, devastation during Aurelian’s 272 CE civil wars, Imperial funding cuts, and decaying papyrus—while major treatises had already been copied across Pergamum, Rome, Constantinople, and later Baghdad.',
      ],
      scientificFacts: [
        'Port officials famously borrowed manuscripts from arriving ships to copy them—often shelving the originals in Alexandria and returning fresh copies.',
        'Realistic scholarly estimates place the holdings around 200,000–400,000 papyrus rolls (far shorter per unit than bound codex books).',
        'No single event destroyed the Library; centuries of civil war, budget cuts, and papyrus fragility eroded it gradually.',
      ],
    },
    de: {
      dating: 'ca. 295 v. Chr. – 3./4. Jh. n. Chr.',
      discipline: 'Hellenistische Wissenschaftsgeschichte',
      figureCaption: 'Säulenhallen des alexandrinischen Museions mit Papyrusregalen.',
      lead: 'Die Große Bibliothek von Alexandria bildete das größte staatlich finanzierte Forschungszentrum der Antike, in dem Gelehrte Texte sammelten, übersetzten und kritisch edierten.',
      paragraphs: [
        'Der aktuelle historische Konsens widerlegt den Mythos eines einzigen Weltuntergangsbrandes: Der Verlust zog sich über Jahrhunderte hin – von Hafenkämpfen unter Caesar (48 v. Chr.) über die Wirren unter Aurelian (272 n. Chr.) bis zu Mittelkürzungen und dem Verfall empfindlichen Papyrusmaterials.',
        'Zentrale Werke waren zudem längst in Pergamon, Rom, Konstantinopel und später Bagdad kopiert und weiterüberliefert worden.',
      ],
      scientificFacts: [
        'Ankommende Schiffe mussten mitgeführte Schriften zum Abschreiben abgeben – Originale blieben oft im Archiv.',
        'Realistische Schätzungen nennen 200.000 bis 400.000 Papyrusrollen zur Blütezeit.',
        'Hier berechnete Eratosthenes bereits um 240 v. Chr. den Erdumfang bemerkenswert genau.',
      ],
    },
  },
  {
    entryId: 'building:wonder_citadel',
    category: 'buildings',
    era: 3,
    art: 'building-wonder_citadel',
    relatedIds: ['tech:architecture', 'building:ramparts', 'unit:catapult', 'unit:legionary'],
    pl: {
      dating: 'ok. 450 p.n.e. – 200 n.e.',
      discipline: 'Architektura monumentalna hellenizmu',
      figureCaption: 'Potężna cytadela portowa z ciosanego marmuru, słoneczną latarnią lub posągiem strażniczym nad zatoką.',
      lead: 'Wielkie warowne akropole i porty epoki klasycznej i hellenistycznej (od ateńskiego Akropolu, przez twierdzę syrakuzańską Euryalos, po warowne mury i Kolos na Rodos) łączyły niezdobytą geometrię obronną z manifestacją potęgi technologicznej.',
      paragraphs: [
        'Najbardziej zaawansowanym przykładem inżynierii fortyfikacyjnej okazały się helleńskie twierdze projektowane pod ostrzał artylerii torsyjnej — jak Zamek Euryalos w Syrakuzach. Posiadały pięć potężnych wież dla ciężkich balist, podziemne galerie wypadowe oraz trzy równoległe fosy wykute w litej skale.',
        'Słynny Kolos z Rodos (wzniesiony z przetopionego brązu porzuconych maszyn oblężniczych Demetriusza Poliorketesa po nieudanym oblężeniu w 305/304 r. p.n.e.) nie stał okrakiem nad wejściem do portu — wbrew renesansowym rycinom stał najprawdopodobniej na masywnym marmurowym cokole na lądzie w pobliżu przystani.',
      ],
      scientificFacts: [
        'Sławne „oblężenie Rodos” z 305–304 p.n.e. z udziałem 40-metrowej machiny oblężniczej Helepolis pokazało wyższość głębokiej, elastycznej obrony warownego miasta nad pojedynczą superbronią.',
        'Współczesne analizy statyki konstrukcyjnej dowodzą, że posąg okrakiem nad kanałem portowym na Rodos zawaliłby się pod własnym ciężarem — i zablokowałby port po trzęsieniu ziemi w 226 p.n.e.',
        'W Syrakuzach w trakcie rzymskiego oblężenia (214–212 p.n.e.) Archimedes wsparł mury cytadeli bateriami zamaskowanych wyrzutni krótkiego i dalekiego zasięgu.',
      ],
    },
    en: {
      dating: 'c. 450 BCE – 200 CE',
      discipline: 'Hellenistic Fortification & Monumental Architecture',
      figureCaption: 'Harbor citadel built of dressed limestone rising behind deep bastions and artillery platforms.',
      lead: 'Classical and Hellenistic citadels—from Syracuse’s fortress of Euryalos to Rhodes’s fortified harbor—combined artillery-proof rock geometry with bold architectural statecraft.',
      paragraphs: [
        'Designed specifically to defeat torsion siege engines, Syracuse’s Euryalos fortress featured five artillery towers, underground counter-sortie galleries, and triple rock-cut ditches.',
        'Meanwhile, the bronze Colossus of Rhodes (cast from metal salvaged off Demetrius’s abandoned siege towers after 304 BCE) did not straddle the harbor mouth as Renaissance paintings imagined—modern engineering shows it stood on a solid coastal pedestal.',
      ],
      scientificFacts: [
        'During the 305–304 BCE siege of Rhodes, even the 40-meter iron-plated Helepolis siege tower failed against Rhodes’s layered defenses.',
        'Structural mechanics confirm a harbor-straddling Colossus could never have stood or collapsed without sealing the port entirely.',
        'During Rome’s 214–212 BCE siege of Syracuse, Archimedes integrated recessed wall slits and torsion batteries directly into the citadel fabric.',
      ],
    },
    de: {
      dating: 'ca. 450 v. Chr. – 200 n. Chr.',
      discipline: 'Hellenistische Festungsarchitektur',
      figureCaption: 'Küstenfestung aus behauenen Quadersteinen mit Geschützplattformen.',
      lead: 'Hellenistische Zitadellen wie Syrakus-Euryalos oder das befestigte Rhodos passten den Festungsbau gezielt an Geschütze, Miniergänge und Blockaden an.',
      paragraphs: [
        'Der berühmte Koloss von Rhodos – gegossen aus eingeschmolzenen Belagerungsmaschinen nach 304 v. Chr. – stand nach heutigem Konsens fest an Land auf einem Sockel und spreizte nicht die Hafeneinfahrt.',
        'Anlagen wie das syrakusanische Kastell Euryalos kombinierten unterirdische Ausfallgänge, Felsgräben und fünf Geschütztürme gegen moderne Katapulte.',
      ],
      scientificFacts: [
        'Selbst der 40 m hohe Belagerungsturm Helepolis scheiterte 304 v. Chr. an den gestaffelten Gräben von Rhodos.',
        'Die Festung Euryalos in Syrakus nutzte unterirdische Ausfalltunnel und fünf Geschütztürme.',
        'Ein überspannender Hafenkoloss wäre statisch unmöglich gewesen.',
      ],
    },
  },
  {
    entryId: 'building:wonder_forum',
    category: 'buildings',
    era: 3,
    art: 'building-wonder_forum',
    relatedIds: ['building:agora', 'tech:coinage', 'tech:architecture', 'era:3'],
    pl: {
      dating: 'ok. 600 p.n.e. – 400 n.e.',
      discipline: 'Urbanistyka rzymska i historia instytucji',
      figureCaption: 'Wielki wybrukowany plac otoczony bazylikami sądowymi, łukiem triumfalnym i świątyniami skarbu.',
      lead: 'Forum Rzymskie oraz fora cesarskie przekształciły plac targowy w monumentalne centrum imperium łączące sądy (bazyliki), skarbiec państwowy, archiwa prawne, mównice polityczne i giełdę handlową.',
      paragraphs: [
        'Zanim Forum stało się marmurową wizytówką cesarstwa, Etruskowie i wczesna Republika musieli osuszyć bagnistą dolinę między Palatynem a Kapitolem za pomocą potężnego kanału Cloaca Maxima już w VI wieku p.n.e. Wokół wybrukowanego placu stanęły następnie kolumnowe bazyliki — wielkie kryte hale sądowo-bankowe.',
        'To właśnie z rzymskich bazylik sądowych na Forach późniejsza architektura średniowieczna zapożyczyła plan trójnawowej hali z apsydą na końcu. Każdy obywatel mógł tu przeczytać spisy praw publicznych, wymienić kruszec u bankierów (argentarii) i wysłuchać mówców z mównicy Rostra.',
      ],
      scientificFacts: [
        'Pod powierzchnią Forum biegnie Cloaca Maxima — kanał burzowo-odwadniający z VI w. p.n.e., którego fragmenty działają po dziś dzień po ponad 2500 latach.',
        'Świątynia Saturna na Forum pełniła jednocześnie funkcję głównego skarbca państwowego Republiki Rzymskiej (aerarium), przechowując sztaby złota, srebra i archiwa podatkowe.',
        'Łacińska bazylika była pierwotnie świecką halą giełdową i sądową chroniącą kupców i sędziów przed rzymskim słońcem i ulewami.',
      ],
    },
    en: {
      dating: 'c. 600 BCE – 400 CE',
      discipline: 'Roman Urbanism & Institutional History',
      figureCaption: 'Paved imperial plaza framed by law basilicas, treasury temples, and triumphal arches.',
      lead: 'Evolving out of a drained marshland, the Roman Forum turned the public plaza into an imperial nerve center housing law basilicas, state treasuries, public speakers’ rostra, and banking exchanges.',
      paragraphs: [
        'Before marble temples rose, early engineers had to drain the swampy valley between the Palatine and Capitoline hills using the great Cloaca Maxima sewer in the 6th century BCE. Around the stone pavement grew roofed multi-aisle basilicas for trials and banking.',
        'Citizens inspected public laws posted in bronze, changed silver at money-changers’ booths, and debated civic policy before the Rostra.',
      ],
      scientificFacts: [
        'Built around 600 BCE to drain the Forum valley, stretches of Rome’s Cloaca Maxima still carry storm water after 2,500 years.',
        'The Forum’s Temple of Saturn doubled as the Roman Republic’s primary state treasury (aerarium).',
        'The Roman basilica began strictly as a secular law court and commercial exchange before becoming a Christian church plan.',
      ],
    },
    de: {
      dating: 'ca. 600 v. Chr. – 400 n. Chr.',
      discipline: 'Römischer Städtebau & Institutionengeschichte',
      figureCaption: 'Gepflasterter Prachtplatz mit Gerichtshallen (Basiliken), Triumphbogen und Schatztempel.',
      lead: 'Das Römische Forum verband Gerichtshallen (Basiliken), Staatskasse, Handelsbörse und politische Rednerbühne zu einem monumental inszenierten Reichszentrum.',
      paragraphs: [
        'Erst die Trockenlegung eines Sumpftals durch den Abwasserkanal Cloaca Maxima um 600 v. Chr. schuf das ebene Herz Roms.',
        'Dreischiffige Gerichtshallen (Basiliken) prägten zugleich die spätere abendländische Baugeschichte und boten Raum für Bankiers, Gesetzestafeln und Volkstribunale.',
      ],
      scientificFacts: [
        'Teile der rund 2.500 Jahre alten Cloaca Maxima funktionieren bis heute.',
        'Der Saturntempel auf dem Forum diente gleichzeitig als römische Staatskasse (Aerarium).',
        'Die Basilika war ursprünglich eine reine Markt- und Gerichtshalle.',
      ],
    },
  },
];
