import type { ArtId } from './art';

import type { Language } from './types';

export interface TutorialStep {
  title: string;
  body: string;
  tip: string;
  art: ArtId;
}

export const TUTORIAL: Record<Language, TutorialStep[]> = {
  pl: [
    {
      title: 'Cel: przetrwać sto tur',
      body: 'Poprowadź jedno plemię z paleolitu do antyku. Każda tura to kolejne stulecia. Rozwijaj osady, odkrywaj technologie, zdobywaj wpływy i utrzymaj lud przy życiu.',
      tip: 'Po turze 100 wynik decyduje o Koronie Dziedzictwa. Możesz też wygrać przez Cuda, Złoty Wiek lub podbój.',
      art: 'era-3',
    },
    {
      title: 'Jednostka robi tylko to, co jej każesz',
      body: 'Kliknij własną jednostkę (lub PPM), potem wybierz „Ruch” i wskaż cel na mapie. Możesz zaplanować dłuższy marsz — ponumerowane pola pokazują kolejne tury podróży, a flaga oznacza cel.',
      tip: 'Przy zbieraczach użyj „Zbieraj”. Na trasie liczba to prawdziwa długość podróży, nie numer kalendarza.',
      art: 'unit-forager',
    },
    {
      title: 'Ikony plonów na heksach',
      body: 'Liść to żywność, młotek produkcja, gwiazda wiedza, a moneta bogactwo. Złota obwódka oznacza pole uprawiane przez twoją osadę. Najedź kursorem na wszystko, aby poznać szczegóły.',
      tip: 'Klawisz Y pokazuje lub ukrywa ikony plonów. Heksy przy rzece dają dodatkową żywność.',
      art: 'tile-wheat',
    },
    {
      title: 'Organiczny rozwój i technologia',
      body: 'W paleolicie prowadzisz jeden wędrowny obóz. Po awansie ery możesz mieć więcej osad, ale limit populacji nadal rośnie z epokami. Drzewko technologii zawsze płynie w poziomie — późniejsze badania wymagają wcześniejszych.',
      tip: 'Eureka obniża koszt powiązanej technologii. Aby wejść w nową epokę, odkryj katalizator i jeszcze jedną technologię bieżącej epoki.',
      art: 'tech-grain',
    },
    {
      title: 'Osady, produkcja i armia',
      body: 'W centrum osady wybierz budynek lub jednostkę i poczekaj na pasek produkcji. Kupuj złotem, gdy czas nagli. Wojownicy zdobywają doświadczenie, a mury miasta mogą ostrzeliwać wrogów.',
      tip: 'Złoto przyspiesza zwykłe projekty, ale nie buduje Cudów. Zbieraj plony i łącz osady szlakami.',
      art: 'building-academy',
    },
    {
      title: 'Pauza, zapis i powrót',
      body: 'Gra autozapisuje się po każdej turze. W menu pauzy możesz zapisać kronikę do własnego slotu, wczytać ją lub wrócić do menu głównego. Na komputerze: Space, Tab, Y, T, Esc. Na telefonie: dotknij, aby wybrać lub wydać rozkaz.',
      tip: 'Możesz wrócić do menu, nie tracąc postępu. Tablica Rekordów zapamięta najlepsze zakończone kampanie.',
      art: 'building-wonder_library',
    },
  ],
  de: [
    {
      title: 'Ziel: Hundert Runden überleben',
      body: 'Führe einen Stamm von der Altsteinzeit bis in die Antike. Jede Runde bringt neue Jahrhunderte. Baue Siedlungen aus, erforsche Technologien, sichere Einfluss und halte dein Volk am Leben.',
      tip: 'Nach Runde 100 entscheidet die Punktzahl über die Erbenkrone. Wunder, Goldenes Zeitalter oder Eroberung sind Alternativen.',
      art: 'era-3',
    },
    {
      title: 'Einheiten handeln nur auf Befehl',
      body: 'Wähle eine eigene Einheit (Rechtsklick geht auch), dann „Bewegen“ und ein Ziel. Auch lange Märsche sind planbar — nummerierte Felder zeigen die Reisetage und eine Flagge das Ziel.',
      tip: 'Sammler nutzen „Sammeln“ für Nahrung und Wissen. Die Zahl am Pfad ist die echte Reisedauer, keine Kalenderzahl.',
      art: 'unit-forager',
    },
    {
      title: 'Ertragssymbole auf den Feldern',
      body: 'Blatt ist Nahrung, Hammer Produktion, Stern Wissen und Münze Reichtum. Ein Goldrand markiert bewirtschaftete Felder. Fahre mit der Maus über alles, um Details und einen augenzwinkernden Kommentar zu lesen.',
      tip: 'Taste Y schaltet die Ertragssymbole um. Felder an Flüssen spenden zusätzliche Nahrung.',
      art: 'tile-wheat',
    },
    {
      title: 'Organisches Wachstum und Forschung',
      body: 'In der Altsteinzeit führst du ein mobiles Lager. Nach dem Epochenaufstieg dürfen mehr Siedlungen wachsen, doch das Bevölkerungslimit bleibt organisch. Der Technologiebaum wächst waagerecht: Spätere Ideen brauchen frühere Entdeckungen.',
      tip: 'Ein Heureka macht die passende Technologie günstiger. Für den Epochenaufstieg brauchst du den Katalysator und eine weitere Technologie deiner Epoche.',
      art: 'tech-grain',
    },
    {
      title: 'Siedlungen, Vorrat und Armee',
      body: 'Wähle im Stadtzentrum ein Gebäude oder eine Einheit und beobachte den Fortschrittsbalken. Mit Gold geht vieles schneller. Krieger sammeln Erfahrung, Mauern beschießen Feinde.',
      tip: 'Gold beschleunigt den Bau, baut aber keine Wunder. Verbinde Siedlungen mit Handelswegen und sammle Vorräte.',
      art: 'building-academy',
    },
    {
      title: 'Pause, Speichern und Zurückkehren',
      body: 'Das Spiel speichert nach jeder Runde automatisch. Im Pausemenü kannst du eine Chronik in einen Slot speichern, laden oder ins Hauptmenü zurückkehren. Am PC: Leertaste, Tab, Y, T, Esc. Am Telefon tippen.',
      tip: 'Du kannst jederzeit zurückkehren, ohne Fortschritt zu verlieren. Die Bestenliste merkt sich die besten abgeschlossenen Kampagnen.',
      art: 'building-wonder_library',
    },
  ],
  en: [
    {
      title: 'Goal: survive one hundred turns',
      body: 'Lead one tribe from the Paleolithic to the Classical Age. Every turn covers more centuries. Grow settlements, research technology, claim influence, and keep your people fed.',
      tip: 'After turn 100, the final score decides the Legacy Crown. You can also win through Wonders, a Golden Age, or conquest.',
      art: 'era-3',
    },
    {
      title: 'Units only act when ordered',
      body: 'Select your unit (right-click also works), choose “Move”, then pick a destination. Long marches can be planned — numbered hexes show journey turns, with a flag at the destination.',
      tip: 'Foragers can use “Forage” for food and lore. Numbers on the route show real travel turns, never calendar dates.',
      art: 'unit-forager',
    },
    {
      title: 'Yields live on the hexes',
      body: 'Leaf is food, hammer production, star lore, and coin wealth. A gold glow marks a worked tile. Hover over anything for details and a slightly ridiculous chronicle note.',
      tip: 'Press Y to toggle the yield icons. River tiles provide extra food.',
      art: 'tile-wheat',
    },
    {
      title: 'Organic growth and research',
      body: 'The Paleolithic gives you one mobile camp. Advancing eras raises settlement and population caps, but never all at once. The technology tree flows horizontally: later ideas require earlier discoveries.',
      tip: 'A Eureka discounts the related technology. To advance an era, discover its catalyst plus one more technology from that era.',
      art: 'tech-grain',
    },
    {
      title: 'Settlements, projects and armies',
      body: 'Pick a building or unit in a city center and watch its production bar. Gold can rush ordinary projects; warriors earn experience, and walls can volley at enemies.',
      tip: 'Gold speeds up normal projects but never Wonders. Link settlements with trade routes and keep the granaries full.',
      art: 'building-academy',
    },
    {
      title: 'Pause, save, resume',
      body: 'The game autosaves every turn. In the pause menu you can save a manual chronicle slot, load it, or return to the title screen. PC: Space, Tab, Y, T, Esc. Phone: tap to select or order.',
      tip: 'Returning to the menu costs no progress. The high-score table remembers your best completed campaigns.',
      art: 'building-wonder_library',
    },
  ],
};
