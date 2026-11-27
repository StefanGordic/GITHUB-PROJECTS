INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '300g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pita sa pečurkama' AND s.naziv = 'Lisnato testo';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '400g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pita sa pečurkama' AND s.naziv = 'Pečurke';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '200g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pita sa pečurkama' AND s.naziv = 'Sir';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 srednji'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pita sa pečurkama' AND s.naziv = 'Crni luk';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '3 kašike'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pita sa pečurkama' AND s.naziv = 'Ulje';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pita sa pečurkama' AND s.naziv = 'So';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pita sa pečurkama' AND s.naziv = 'Biber';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '200g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Čokoladna torta' AND s.naziv = 'Brašno';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '150g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Čokoladna torta' AND s.naziv = 'Šećer';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '50g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Čokoladna torta' AND s.naziv = 'Kakao u prahu';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '3 kom'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Čokoladna torta' AND s.naziv = 'Jaja';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '200ml'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Čokoladna torta' AND s.naziv = 'Mleko';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '100ml'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Čokoladna torta' AND s.naziv = 'Ulje';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 kesica'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Čokoladna torta' AND s.naziv = 'Prašak za pecivo';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '200g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Čokoladna torta' AND s.naziv = 'Tamna čokolada';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '200ml'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Čokoladna torta' AND s.naziv = 'Šlag';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '250g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pasta Carbonara' AND s.naziv = 'Špagete';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '150g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pasta Carbonara' AND s.naziv = 'Panceta';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '3 kom'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pasta Carbonara' AND s.naziv = 'Jaja';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '50g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pasta Carbonara' AND s.naziv = 'Parmezan';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 čena'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pasta Carbonara' AND s.naziv = 'Beli luk';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pasta Carbonara' AND s.naziv = 'So';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pasta Carbonara' AND s.naziv = 'Biber';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '500g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Gulaš' AND s.naziv = 'Junetina';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 srednja'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Gulaš' AND s.naziv = 'Crni luk';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 velika'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Gulaš' AND s.naziv = 'Crvena paprika';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '200ml'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Gulaš' AND s.naziv = 'Paradajz sos';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '3 čena'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Gulaš' AND s.naziv = 'Beli luk';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Gulaš' AND s.naziv = 'So';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Gulaš' AND s.naziv = 'Biber';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '4 kašike'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Gulaš' AND s.naziv = 'Ulje';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '4 kom'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Grilovani losos' AND s.naziv = 'Fileti lososa';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 kom'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Grilovani losos' AND s.naziv = 'Limun';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '3 kašike'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Grilovani losos' AND s.naziv = 'Maslinovo ulje';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Grilovani losos' AND s.naziv = 'So';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Grilovani losos' AND s.naziv = 'Biber';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 čena'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Grilovani losos' AND s.naziv = 'Beli luk';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '250g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Lazanje Bolonjeze' AND s.naziv = 'Lazanje ploče';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '400g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Lazanje Bolonjeze' AND s.naziv = 'Mleveno meso';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '300ml'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Lazanje Bolonjeze' AND s.naziv = 'Paradajz sos';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '300ml'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Lazanje Bolonjeze' AND s.naziv = 'Bešamel sos';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '100g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Lazanje Bolonjeze' AND s.naziv = 'Parmezan';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 srednji'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Lazanje Bolonjeze' AND s.naziv = 'Crni luk';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 čena'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Lazanje Bolonjeze' AND s.naziv = 'Beli luk';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Lazanje Bolonjeze' AND s.naziv = 'So';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Lazanje Bolonjeze' AND s.naziv = 'Biber';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '3 kašike'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Lazanje Bolonjeze' AND s.naziv = 'Ulje';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '400g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Štrudla sa makom' AND s.naziv = 'Brašno';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '200ml'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Štrudla sa makom' AND s.naziv = 'Mleko';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '20g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Štrudla sa makom' AND s.naziv = 'Kvasac';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '150g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Štrudla sa makom' AND s.naziv = 'Šećer';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '250g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Štrudla sa makom' AND s.naziv = 'Mak';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '100g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Štrudla sa makom' AND s.naziv = 'Maslac';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 kom'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Štrudla sa makom' AND s.naziv = 'Jaja';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'prstohvat'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Štrudla sa makom' AND s.naziv = 'So';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '150g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Salata sa kinoom' AND s.naziv = 'Kinoa';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 kom'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Salata sa kinoom' AND s.naziv = 'Paradajz';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '100g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Salata sa kinoom' AND s.naziv = 'Feta sir';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 kašike'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Salata sa kinoom' AND s.naziv = 'Maslinovo ulje';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 kašika'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Salata sa kinoom' AND s.naziv = 'Limunov sok';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Salata sa kinoom' AND s.naziv = 'So';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Salata sa kinoom' AND s.naziv = 'Biber';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '200g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Tiramisu' AND s.naziv = 'Piškote';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '250g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Tiramisu' AND s.naziv = 'Mascarpone sir';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '200ml'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Tiramisu' AND s.naziv = 'Kafa';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '100g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Tiramisu' AND s.naziv = 'Šećer';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'za posipanje'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Tiramisu' AND s.naziv = 'Kakao u prahu';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '3 kom'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Tiramisu' AND s.naziv = 'Jaja';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '500g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pileći curry' AND s.naziv = 'Pileći file';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '400ml'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pileći curry' AND s.naziv = 'Kokosovo mleko';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 srednji'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pileći curry' AND s.naziv = 'Crni luk';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '3 čena'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pileći curry' AND s.naziv = 'Beli luk';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 kašike'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pileći curry' AND s.naziv = 'Curry prah';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '3 kašike'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pileći curry' AND s.naziv = 'Ulje';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pileći curry' AND s.naziv = 'So';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Pileći curry' AND s.naziv = 'Biber';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '100g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Voćna salata' AND s.naziv = 'Jagode';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 kom'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Voćna salata' AND s.naziv = 'Kivi';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 kom'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Voćna salata' AND s.naziv = 'Narandža';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 kom'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Voćna salata' AND s.naziv = 'Banana';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 kašika'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Voćna salata' AND s.naziv = 'Med';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 kašika'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Voćna salata' AND s.naziv = 'Limunov sok';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 kom'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Fit povrćna supa' AND s.naziv = 'Šargarepa';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 stap'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Fit povrćna supa' AND s.naziv = 'Celer';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 kom'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Fit povrćna supa' AND s.naziv = 'Tikvica';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 srednji'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Fit povrćna supa' AND s.naziv = 'Crni luk';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 čena'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Fit povrćna supa' AND s.naziv = 'Beli luk';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 kašike'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Fit povrćna supa' AND s.naziv = 'Maslinovo ulje';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Fit povrćna supa' AND s.naziv = 'So';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Fit povrćna supa' AND s.naziv = 'Biber';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '400g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Domaći humus' AND s.naziv = 'Slanutak';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '3 kašike'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Domaći humus' AND s.naziv = 'Tahini pasta';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 kašike'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Domaći humus' AND s.naziv = 'Limunov sok';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '2 čena'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Domaći humus' AND s.naziv = 'Beli luk';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '3 kašike'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Domaći humus' AND s.naziv = 'Maslinovo ulje';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po ukusu'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Domaći humus' AND s.naziv = 'So';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, 'po potrebi'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Domaći humus' AND s.naziv = 'Voda';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '100g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Berry smoothie bowl' AND s.naziv = 'Jagode';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '100g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Berry smoothie bowl' AND s.naziv = 'Borovnice';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '100g'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Berry smoothie bowl' AND s.naziv = 'Maline';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '150ml'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Berry smoothie bowl' AND s.naziv = 'Kokosovo mleko';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 kom'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Berry smoothie bowl' AND s.naziv = 'Banana';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 kašika'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Berry smoothie bowl' AND s.naziv = 'Med';

INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina)
SELECT r.idRecepta, s.idSastojka, '1 kašika'
FROM Recepti r, Sastojci s
WHERE r.naziv = 'Berry smoothie bowl' AND s.naziv = 'Chia semenke';