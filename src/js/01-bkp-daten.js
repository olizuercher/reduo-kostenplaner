/* ---------- BKP-Gliederung (Kurzbezeichnungen) ---------- */
const BKP = {
 "0":"Grundstück","1":"Vorbereitungsarbeiten","2":"Gebäude","3":"Betriebseinrichtungen","4":"Umgebung","5":"Baunebenkosten","9":"Ausstattung",
 "10":"Bestandesaufnahmen, Baugrunduntersuchungen","11":"Räumungen, Terrainvorbereitungen","12":"Sicherungen, Provisorien","13":"Gemeinsame Baustelleneinrichtung","15":"Anpassungen an Erschliessungsleitungen","17":"Spezielle Fundationen",
 "20":"Baugrube","21":"Rohbau 1","22":"Rohbau 2","23":"Elektroanlagen","24":"Heizung, Lüftung, Klima","25":"Sanitäranlagen","26":"Transportanlagen","27":"Ausbau 1","28":"Ausbau 2","29":"Honorare",
 "41":"Roh- und Ausbauarbeiten Umgebung","42":"Gartenanlagen","44":"Installationen Umgebung","46":"Kleinere Trassenbauten",
 "51":"Bewilligungen, Gebühren","52":"Muster, Modelle, Vervielfältigungen","53":"Versicherungen","55":"Bauherrenleistungen","56":"Übrige Baunebenkosten","58":"Rückstellungen, Reserven",
 "90":"Möbel","92":"Textilien","93":"Geräte, Apparate",
 "101":"Bestandesaufnahmen","112":"Abbrüche","113":"Demontagen","114":"Rodungen","121":"Sicherung vorhandener Anlagen","122":"Provisorien","131":"Baustelleneinrichtung","135":"Provisorische Installationen","151":"Anpassung Kanalisation","152":"Anpassung Werkleitungen",
 "201":"Baugrubenaushub","211":"Baumeisterarbeiten","212":"Montagebau in Beton","213":"Montagebau in Stahl","214":"Holzbauarbeiten","216":"Natur- und Kunststeinarbeiten",
 "221":"Fenster, Aussentüren, Tore","222":"Spenglerarbeiten","224":"Bedachungsarbeiten","225":"Spezielle Dichtungen und Dämmungen","226":"Fassadenputze","227":"Äussere Oberflächenbehandlungen","228":"Äussere Abschlüsse, Sonnenschutz",
 "230":"Elektroanlagen","231":"Apparate Starkstrom","232":"Starkstrominstallationen","233":"Leuchten und Lampen","236":"Schwachstrominstallationen","238":"Bauprovisorien Elektro",
 "240":"HLK-Anlagen","242":"Wärmeerzeugung","243":"Wärmeverteilung","244":"Lüftungsanlagen","245":"Klimaanlagen",
 "250":"Sanitäranlagen","251":"Allgemeine Sanitärapparate","253":"Sanitäre Ver- und Entsorgungsapparate","254":"Sanitärleitungen","258":"Kücheneinrichtungen",
 "261":"Aufzüge",
 "271":"Gipserarbeiten","272":"Metallbauarbeiten","273":"Schreinerarbeiten","275":"Schliessanlagen","277":"Elementwände",
 "281":"Bodenbeläge","282":"Wandbeläge, Wandbekleidungen","283":"Deckenbekleidungen","285":"Innere Oberflächenbehandlungen","286":"Bauaustrocknung","287":"Baureinigung",
 "291":"Architekt / Bauleitung","292":"Bauingenieur","293":"Elektroingenieur","294":"HLK-Ingenieur","295":"Sanitäringenieur","296":"Spezialisten",
 "411":"Baumeisterarbeiten Umgebung","421":"Gärtnerarbeiten","463":"Belagsarbeiten",
 "511":"Bewilligungen, Baugespann","512":"Anschlussgebühren","524":"Vervielfältigungen, Plankopien","531":"Bauzeitversicherungen","561":"Bewachung, Baureklame","568":"Baureklame",
 "583":"Reserve für Unvorhergesehenes","901":"Möbel"
};
/* Vollständige Gliederung BKP 1 und 2 (Vorbereitungsarbeiten, Gebäude) */
Object.assign(BKP,{
 "10":"Bestandesaufnahmen, Baugrunduntersuchungen","100":"Übergangsposition","101":"Bestandesaufnahmen","102":"Baugrunduntersuchungen","103":"Grundwassererhebungen",
 "11":"Räumungen, Terrainvorbereitungen","111":"Rodungen","112":"Abbrüche","113":"Demontagen","114":"Erdbewegungen","115":"Bohr- und Schneidarbeiten",
 "12":"Sicherungen, Provisorien","121":"Sicherung vorhandener Anlagen","122":"Provisorien","123":"Unterfangungen","124":"Instandsetzungsarbeiten",
 "13":"Gemeinsame Baustelleneinrichtung","131":"Abschrankungen","132":"Zufahrten, Plätze","133":"Büro Bauleitung","134":"Unterkünfte, Verpflegungseinrichtungen","135":"Provisorische Installationen","136":"Kosten für Energie, Wasser und dgl.","137":"Provisorische Abschlüsse und Abdeckungen","138":"Bauabfälle Sortierung",
 "14":"Anpassungen an bestehende Bauten","141":"Terraingestaltung, Rohbau 1","142":"Rohbau 2","143":"Elektroanlagen","144":"Heizungs-, Lüftungs-, Klima- und Kälteanlagen","145":"Sanitäranlagen","146":"Transportanlagen","147":"Ausbau 1","148":"Ausbau 2",
 "15":"Anpassungen an bestehende Erschliessungsleitungen","151":"Erdarbeiten","152":"Kanalisationsleitungen","153":"Elektroleitungen","154":"Heizungs-, Lüftungs-, Klima-, Kälteleitungen","155":"Sanitärleitungen","156":"Nebenarbeiten",
 "16":"Anpassungen an bestehende Verkehrsanlagen","161":"Strassen","162":"Bahn","163":"Schiff",
 "17":"Spezielle Fundationen, Baugrubensicherung, Grundwasserabdichtung","171":"Pfähle","172":"Baugrubenabschlüsse","173":"Aussteifungen","174":"Anker","175":"Grundwasserabdichtungen","176":"Wasserhaltung","177":"Baugrundverbesserungen","178":"Nebenarbeiten",
 "19":"Honorare","190":"Übergangsposition","191":"Architekt","192":"Bauingenieur","193":"Elektroingenieur","194":"HLK-Ingenieur","195":"Sanitäringenieur","196":"Spezialisten",
 "20":"Baugrube","201":"Baugrubenaushub",
 "21":"Rohbau 1","211":"Baumeisterarbeiten","211.1":"Gerüste","212":"Montagebau in Beton und vorfabriziertem Mauerwerk","213":"Montagebau in Stahl","214":"Montagebau in Holz","215":"Montagebau als Leichtkonstruktionen","216":"Natur- und Kunststeinarbeiten","217":"Schutzraumabschlüsse",
 "22":"Rohbau 2","221":"Fenster, Aussentüren, Tore","222":"Spenglerarbeiten","223":"Blitzschutz","224":"Bedachungsarbeiten","225":"Spezielle Dichtungen und Dämmungen","226":"Fassadenputze","227":"Äussere Oberflächenbehandlungen","228":"Äussere Abschlüsse, Sonnenschutz",
 "23":"Elektroanlagen","231":"Apparate Starkstrom","232":"Starkstrominstallationen","233":"Leuchten und Lampen","234":"Energieverbraucher","235":"Apparate Schwachstrom","236":"Schwachstrominstallationen","237":"Gebäudeautomation","238":"Bauprovisorien",
 "24":"Heizungs-, Lüftungs-, Klimaanlagen","241":"Zulieferung Energieträger, Lagerung","242":"Wärmeerzeugung","243":"Wärmeverteilung","244":"Lüftungsanlagen","245":"Klimaanlagen","246":"Kälteanlagen","247":"Spezialanlagen","248":"Dämmungen HLK-Installationen",
 "25":"Sanitäranlagen","251":"Allgemeine Sanitärapparate","252":"Spezielle Sanitärapparate","253":"Sanitäre Ver- und Entsorgungsapparate","254":"Sanitärleitungen","255":"Dämmungen Sanitärinstallationen","256":"Sanitärinstallationselemente","257":"Elektro- und Pneumatiktafeln","258":"Kücheneinrichtungen",
 "26":"Transportanlagen","261":"Aufzüge","262":"Fahrtreppen, Fahrsteige","263":"Fassadenreinigungsanlagen","264":"Sonstige Förderanlagen","265":"Hebeeinrichtungen","266":"Parkieranlagen",
 "27":"Ausbau 1","271":"Gipserarbeiten","272":"Metallbauarbeiten","273":"Schreinerarbeiten","274":"Spezialverglasungen (innen)","275":"Schliessanlagen","276":"Innere Abschlüsse","277":"Elementwände",
 "28":"Ausbau 2","281":"Bodenbeläge","281.0":"Unterlagsböden","281.1":"Fugenlose Bodenbeläge","281.2":"Bodenbeläge in Kunststoffen, Textilien","281.4":"Bodenbeläge in Naturstein","281.5":"Bodenbeläge in Kunststein","281.6":"Bodenbeläge Plattenarbeiten","281.7":"Bodenbeläge in Holz","281.8":"Doppelböden",
 "282":"Wandbeläge, Wandbekleidungen","282.0":"Fugenlose Wandbeläge","282.1":"Tapezierarbeiten","282.2":"Wandverkleidungen in Naturstein","282.3":"Wandverkleidungen in Kunststein","282.4":"Wandbeläge Plattenarbeiten","282.5":"Wandverkleidung in Holz und Holzwerkstoffen","282.6":"Wandverkleidung in Kunststoffen, Textilien",
 "283":"Deckenbekleidungen","283.1":"Deckenverkleidungen in Metall","283.2":"Deckenverkleidungen in Gips","283.3":"Deckenverkleidungen in Mineralfasern","283.4":"Deckenverkleidungen in Holz und Holzwerkstoffen","283.5":"Deckenverkleidungen in Kunststoffen, Textilien","283.6":"Deckenverkleidungen Metall, Paneele, Lamellen","283.7":"Deckenverkleidungen Metall, Raster",
 "284":"Hafnerarbeiten","285":"Innere Oberflächenbehandlungen","286":"Bauaustrocknung","287":"Baureinigung","288":"Gärtnerarbeiten (Gebäude)",
 "29":"Honorare","291":"Architekt","292":"Bauingenieur","293":"Elektroingenieur","294":"HLK-Ingenieur","295":"Sanitäringenieur","296":"Spezialisten","296.0":"Geometer","296.2":"Innenarchitekt","296.3":"Bauphysiker","296.4":"Akustiker","296.5":"Landschaftsarchitekt","298":"Gebäudeautomationsingenieur",
 "4":"Umgebung",
 "40":"Terraingestaltung","401":"Erdbewegungen",
 "41":"Roh- und Ausbauarbeiten (Umgebung)","411":"Baumeisterarbeiten (Umgebung)",
 "42":"Gartenanlagen","421":"Gärtnerarbeiten","422":"Einfriedungen","423":"Ausstattungen, Geräte",
 "44":"Installationen (Umgebung)","443":"Elektroanlagen (Umgebung)","445":"Sanitäranlagen (Umgebung)",
 "45":"Erschliessung durch Leitungen (innerhalb Grundstück)","451":"Erdarbeiten","452":"Kanalisationsleitungen","453":"Elektroleitungen","455":"Sanitärleitungen",
 "46":"Kleinere Trassenbauten (Wege, Plätze, Parkplätze)",
 "49":"Honorare (Umgebung)","491":"Architekt","492":"Bauingenieur","496":"Landschaftsarchitekt, Spezialisten",
 "58":"Rückstellungen, Reserven","583":"Reserven für Unvorhergesehenes"
});
const bkpKey=c=>c.replace('.',':');
const BKP_CODES=Object.keys(BKP).filter(c=>c.length>=2&&(c[0]==='1'||c[0]==='2'||c[0]==='4'||c==='58'||c==='583')).sort((a,b)=>bkpKey(a).localeCompare(bkpKey(b)));

