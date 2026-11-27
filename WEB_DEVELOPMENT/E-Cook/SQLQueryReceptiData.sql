INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Pita sa pečurkama',
    'Ukusna pita od lisnatog testa sa pečurkama i sirom.',
    'Prvo zagrejte tiganj i propržite sitno iseckani crni luk dok ne postane staklast. Dodajte iseckane pečurke i pržite ih dok ne puste svu tečnost i lepo zarumene. Začinite solju, biberom i po želji dodajte malo belog luka. U posebnoj posudi umutite jaja i izrendan sir, pa sve to pomešajte sa pečurkama. Razvucite lisnato testo u pleh i nanesite fil preko testa. Preklopite ivice i premažite gornju površinu jajetom za lepu boju. Pecite u prethodno zagrejanoj rerni na 180°C oko 30-40 minuta, dok pita ne dobije zlatno-smeđu boju. Izvadite iz rerne i ostavite da se malo ohladi pre serviranja. Poslužite uz svežu salatu ili jogurt. Pita je najbolja dok je još topla.',
    45,
    'predjelo',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://recepti.zena.blic.rs/resources/images/02/02f838984bfa7e26567a1e06dd2728b5/resize/2941_1486842829_670x0.jpg'
);

INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Čokoladna torta',
    'Bogata i sočna čokoladna torta za sladokusce.',
    'Umutite jaja sa šećerom dok smesa ne postane svetla i penasta. Dodajte otopljenu tamnu čokoladu i maslac, pa lagano izmešajte. U drugoj posudi pomešajte brašno, kakao i prašak za pecivo. Polako umešajte suve sastojke u tečne, pazeći da ne ostanu grudvice. Smesu sipajte u podmazan kalup za pečenje. Pecite u rerni zagrejanoj na 180°C oko 30-35 minuta. Za fil, umutite slatku pavlaku i dodajte čokoladni krem ili mascarpone. Kada se biskvit ohladi, premažite ga filom i ukrasite po želji. Ostavite tortu u frižideru nekoliko sati pre serviranja. Poslužite je uz šolju kafe ili čaja. Ova torta je bogata i kremasta, idealna za sve ljubitelje čokolade.',
    60,
    'desert',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://slatkoiukusno.rs/wp-content/uploads/2023/09/cokoladna-torta.jpg'
);

INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Pasta Carbonara',
    'Klasična italijanska pasta sa jajima i pancetom.',
    'Skuvajte špagete u posoljenoj vodi prema uputstvu sa pakovanja. Dok se testenina kuva, na tiganju propržite sitno iseckanu pancetu dok ne postane hrskava. U posebnoj činiji umutite jaja sa rendanim parmezanom i sveže mlevenim biberom. Kada su špageti skuvani, ocedite ih, ali sačuvajte malo vode od kuvanja. Vruće špagete brzo pomešajte sa pancetom i jajnom smesom. Dodajte po potrebi malo vode od kuvanja da sos postane kremast. Jelo servirajte odmah, posuto dodatnim parmezanom. Carbonara se ne kuva ponovo da jaja ne bi postala kajgana. Ovo jelo je brzo i ukusno, idealno za brzi ručak ili večeru. Možete dodati i malo belog luka po želji.',
    25,
    'glavno jelo',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://leitesculinaria.com/wp-content/uploads/2024/04/spaghetti-carbonara-1200.jpg'
);

INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Gulaš',
    'Tradicionalni gulaš sa junetinom i povrćem.',
    'Sitno naseckajte luk i propržite ga u velikom loncu sa malo ulja dok ne postane zlatno smeđ. Dodajte isečenu junetinu i pržite je dok ne dobije boju sa svih strana. Dodajte papriku u prahu, so, biber i druge začine po ukusu. Nalijte vodu ili bujon da prekrije meso i pustite da krčka na tihoj vatri oko dva sata. Povremeno promešajte i po potrebi dodajte tečnost. Pred kraj kuvanja dodajte iseckano povrće kao što su šargarepa i celer. Gulaš treba da bude gust i bogat. Poslužite ga sa testeninom, hlebom ili knedlama. Ovo jelo je bolje ako odstoji preko noći jer se ukusi sjedinjuju. Gulaš je odličan izbor za hladne dane.',
    90,
    'glavno jelo',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://n1info.rs/media/images/1695381770-shutterstock_1639286077.width-1200.jpg'
);

INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Grilovani losos',
    'Zdravo jelo od lososa sa limunom i začinskim biljem.',
    'Pre nego što počnete, zagrejte roštilj ili tiganj na srednje jakoj temperaturi. Filete lososa posolite i pobiberite sa obe strane. Premažite ih maslinovim uljem i pospite malo limunovog soka. Stavite filete na roštilj i pecite 4-5 minuta sa svake strane, dok riba ne postane zlatno-smeđa i lako se odvaja viljuškom. Pazite da ne prepečete da losos ne bi bio suv. Začinite svežim začinskim biljem kao što je peršun ili kopar. Poslužite losos sa limunovim kriškama i prilogom po želji, kao što su pečeno povrće ili salata. Ovo jelo je lako i brzo za pripremu, a izuzetno zdravo. Grilovani losos je odličan izbor za laganu i hranljivu večeru. Uživajte u bogatom ukusu i mekoj teksturi.',
    30,
    'glavno jelo',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://www.mojrecept.rs/sites/default/files/srh_recipes/93c04a92071a83f64f8a08f01c6282c2.png'
);

INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Lazanje Bolonjeze',
    'Klasične lazanje sa mesnim sosom i bešamelom.',
    'Prvo pripremite mesni sos: na ulju propržite luk i beli luk, zatim dodajte mleveno meso i pržite dok ne porumeni. Dodajte paradajz sos, so, biber i začine, pa kuvajte na tihoj vatri oko 40 minuta. Pripremite bešamel sos tako što ćete na maslacu propržiti brašno, pa postepeno dodavati mleko i mešati dok se zgusne. U posudu za pečenje ređajte redove lazanja, zatim mesnog sosa, bešamela i rendanog sira. Ponavljajte slojeve dok ne potrošite sastojke, završavajući bešamelom i sirom na vrhu. Pecite u rerni zagrejanoj na 180°C oko 45 minuta, dok gornji sloj ne porumeni. Ostavite lazanje da se malo prohlade pre sečenja. Poslužite ih sa svežom zelenom salatom. Ovo jelo je bogato i zasitno, idealno za porodične ručkove. Svaki sloj pruža savršen balans ukusa i tekstura.',
    80,
    'glavno jelo',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://recepti-api.index.hr/img/preview/large/recipe/44f1fd57-2620-4de8-b8e9-c4421dc94e71/shutterstock_739787011.jpg'
);

INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Štrudla sa makom',
    'Sočna štrudla sa filom od maka i slatkog testa.',
    'Pripremite tanko testo koje ćete razvući na čistoj površini. U međuvremenu, pripremite fil od maka tako što ćete samleti mak i pomešati ga sa šećerom i mlekom. Ravnomerno rasporedite fil po testu, pazeći da ne preterate sa količinom. Pažljivo urolajte testo sa filom i prebacite u podmazan pleh. Premažite štrudlu razmućenim jajetom za lepu boju. Pecite u rerni zagrejanoj na 180°C oko 40 minuta, dok ne dobije zlatno-smeđu koricu. Nakon pečenja, možete posuti šećer u prahu za dodatnu slatkoću. Štrudla je omiljena poslastica koja se savršeno slaže sa mlekom ili kafom. Ostavite je da se malo ohladi pre sečenja. Uživajte u bogatim ukusima i sočnosti maka.',
    70,
    'desert',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://www.didykitchen.com/wp-content/uploads/2018/08/studla-sa-makom-velika-1150x599.jpg'
);

INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Salata sa kinoom',
    'Osvežavajuća salata sa kinoom, povrćem i feta sirom.',
    'Skuvajte kinou prema uputstvu na pakovanju i ostavite da se ohladi. U velikoj činiji pomešajte iseckani paradajz, krastavac, crveni luk i feta sir. Dodajte ohlađenu kinou i lagano promešajte. Začinite salatu maslinovim uljem, limunovim sokom, solju i biberom po ukusu. Po želji dodajte sveže začinsko bilje kao što su peršun ili nana. Ostavite salatu u frižideru da se ukusi prožmu oko 30 minuta pre serviranja. Salata je osvežavajuća i lagana, idealna za tople dane. Može se poslužiti kao glavno jelo ili prilog. Prijatno je i hranljivo jelo bogato proteinima. Uživajte u svežini i bogatstvu ukusa.',
    20,
    'predjelo',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://www.biospajz.rs/uploads/recipes/images/hrskava-tajlandska-salata-od-kinoe-66cf390f32a34.webp'
);

INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Tiramisu',
    'Kremasti italijanski desert sa kafom i mascarpone sirom.',
    'Pripremite jaku kafu i ostavite je da se ohladi. Umutite žumanca sa šećerom dok smesa ne postane svetla i penasta. Dodajte mascarpone sir i pažljivo sjedinite smesu. Umutite belanca u čvrst šam i lagano ih umešajte u krem. Umočite piškote u ohlađenu kafu i ređajte ih u slojeve u posudu. Preko piškota nanesite deo kreme, pa ponovite slojeve dok ne potrošite sve sastojke. Završite slojem kreme i pospite kakao prahom. Ostavite tiramisu u frižideru najmanje 4 sata, najbolje preko noći. Poslužite rashlađeno, kao savršen desert. Ovo je kremasta i bogata poslastica koja osvaja svojim ukusom.',
    40,
    'desert',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://firstnews.ge/media/k2/items/cache/98c4833fa7f4a71e3f0797bc4264ac16_XL.jpg'
);

INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Pileći curry',
    'Aromatično jelo sa pilećim mesom i kokosovim mlekom.',
    'U tiganju zagrejte ulje i propržite sitno iseckani luk dok ne omekša. Dodajte beli luk i đumbir, pa kratko propržite da zamirišu. Ubacite komade pilećeg mesa i pržite dok ne porumene. Dodajte začine kao što su curry prah, kurkuma i garam masala, pa sve dobro promešajte. Sipajte kokosovo mleko i pustite da jelo krčka na tihoj vatri oko 30 minuta, dok pileće meso ne omekša. Dodajte so i biber po ukusu, a po želji i sveže začinsko bilje. Poslužite sa kuvanim basmati pirinčem ili naan hlebom. Ovo jelo je aromatično, bogato i kremasto. Prijatno!',
    50,
    'glavno jelo',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://image.dnevnik.hr/media/images/920x695/Jan2025/63002304-pileci-curry.jpg'
);

INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Voćna salata',
    'Osvežavajuća salata od sezonskog voća.',
    'Operite i iseckajte sezonsko voće na jednake komade. Koristite mešavinu poput jagoda, banana, kivija, ananasa i borovnica. U velikoj činiji lagano pomešajte sve sastojke. Za osvežavajući preliv, pomešajte malo limunovog soka sa medom. Prelijte voće prelivom i lagano promešajte. Ostavite u frižideru oko 15 minuta pre serviranja da se ukusi prožmu. Poslužite sa jogurtom ili šlagom po želji. Ovo je lagan, zdrav i osvežavajući desert za tople dane. Idealno je kao brz i hranljiv međuobrok.',
    15,
    'desert',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://piovariations.cdn.podravka.net/d7e33b6a-6407-11eb-bbe8-0242ac120061/v/f2b1f6a6-64bc-11eb-b6c2-0242ac130010/1024x768-f2b21802-64bc-11eb-a115-0242ac130010.webp'
);

INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Fit povrćna supa',
    'Lagani povrtni čorba sa svežim povrćem.',
    'Na malo maslinovog ulja propržite sitno iseckani crni luk i šargarepu dok ne omekšaju. Dodajte iseckani celer i tikvicu, pa kratko propržite. Nalijte povrtnu ili pileću supu i pustite da provri. Smanjite temperaturu i kuvajte dok povrće ne postane mekano, oko 20 minuta. Posolite i pobiberite po ukusu. Po želji, supu možete blendirati da bude kremasta ili ostaviti sa komadima povrća. Poslužite sa svežim peršunom ili drugim začinskim biljem. Ovo jelo je hranljivo i niskokalorično, idealno za lagani obrok.',
    30,
    'predjelo',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836'
);

INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Domaći humus',
    'Kremasti humus od leblebija sa tahini pastom.',
    'U blender stavite kuvani leblebije, tahini pastu, maslinovo ulje, limunov sok i beli luk. Blendajte dok ne dobijete glatku kremastu smesu. Po potrebi dodajte malo vode ili ulja da se humus razredi. Začinite solju i biberom po ukusu. Poslužite humus sa maslinovim uljem i paprikom u prahu preko. Ovaj namaz je odličan kao predjelo ili užina uz sveže povrće ili hleb. Bogat je proteinima i zdravim mastima. Pravi se brzo i lako.',
    20,
    'predjelo',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://cdn.apartmenttherapy.info/image/upload/f_jpg,q_auto:eco,c_fill,g_auto,w_1500,ar_1:1/k%2FPhoto%2FRecipes%2F2024-08-hummus%2Fhummus-165'
);

INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta)
VALUES (
    'Berry smoothie bowl',
    'Osvežavajuća smoothie činija sa bobičastim voćem.',
    'U blender stavite smrznuto bobičasto voće, bananu i jogurt ili biljno mleko. Blendajte dok ne dobijete gustu smesu. Sipajte u činiju i ukrasite voćem, semenkama i orašastim plodovima. Dodajte malo meda ili javorovog sirupa za dodatnu slatkoću. Ova poslastica je hranljiva i puna antioksidanata. Idealna je za doručak ili lagani obrok. Osvežavajuća i brza za pripremu.',
    10,
    'desert',
    0,
    (SELECT id FROM Korisnici WHERE username = 'kepo123'),
    'https://www.aheadofthyme.com/wp-content/uploads/2016/04/berry-smoothie-bowl.jpg'
);