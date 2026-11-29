# Nikon Z 8 — Exploded View

Interaktivna 3D animacija koja skrolovanjem rastavlja fotoaparat **Nikon Z 8** na delove.
Na početku je kamera sklopljena, a kako skroluješ nadole, delovi se jedan po jedan odvajaju
i lebde u prostoru dok ne dođu do potpunog *exploded view* prikaza — kao na servisnim
crtežima, sa numerisanim oznakama i legendom delova.

> 🤖 **Napravljeno pomoću Claude AI-ja.** Ceo projekat — istraživanje kamere, 3D model,
> animacija i kod — napravio je [Claude](https://claude.ai) (Anthropic) kroz
> [Claude Code](https://claude.com/claude-code), na osnovu zahteva i povratnih informacija autora.

## Šta radi

- **Skrol vodi animaciju.** Sekcija je visoka 600vh, a scena je „zalepljena" za ekran;
  položaj skrola određuje koliko je kamera rastavljena (0–100%).
- **46 stvarnih delova.** Delovi i redosled rastavljanja prate pravu kameru: poklopac
  bajoneta, šrafovi i bajonet, podloške, prednje kućište sa gripom, gumene obloge,
  zaštitna zavesa senzora, senzor sa VR stabilizacijom, noseća ploča, matična ploča
  (EXPEED 7, ležišta kartica, priključci), RF štit, zadnji poklopac, nosač ekrana i ekran,
  gornji poklopac sa tražilom, EVF sklop, donji poklopac, baterija EN-EL15c, kartice i drugo.
- **Oznake kao na servisnom crtežu.** Na kraju animacije svaki deo dobija broj, a ispod
  modela je legenda; prelazak mišem preko stavke ističe deo.
- **Realističan prikaz.** Studijsko osvetljenje sa softboksovima, ambijentalna okluzija
  (GTAO), meke senke, zrnasta tekstura gume, proceduralna tekstura matične ploče,
  natpisi na dugmadima i očitavanje na gornjem LCD-u.

## Mere i izvori

Spoljašnje mere i raspored komandi očitani su sa zvaničnih Nikonovih crteža i fotografija,
a unutrašnji delovi sa fotografija stvarnog rastavljanja:

- [Z 8 Reference Guide — Camera Body](https://onlinemanual.nikonimglib.com/z8/en/camera_body_9.html) (pogled odozgo i otpozadi)
- [Nikon Z 8 — zvanična stranica proizvoda](https://imaging.nikon.com/imaging/lineup/mirrorless/z_8/)
- [Kolari Vision — Nikon Z8 teardown](https://kolarivision.com/nikon-z8-teardown/)
- [Kolari Vision — Nikon Z9 teardown](https://kolarivision.com/nikon-z9-disassembly-and-teardown/)

Model je napravljen kodom iz osnovnih oblika, pa nije kopija originala do milimetra:
spoljašnjost prati zvanične crteže, a oblici unutrašnjih delova su procenjeni sa fotografija.

## Tehnologije

- [Next.js](https://nextjs.org) (App Router, statički izvoz)
- [Tailwind CSS](https://tailwindcss.com) v4
- [three.js](https://threejs.org) — 3D scena, materijali i post-procesiranje
- TypeScript

Nema spoljnih 3D fajlova ni slika: ceo model, teksture i natpisi generišu se u kodu.

## Optimizacija

- Scena se iscrtava **samo dok se skrol menja** — u mirovanju nema nijednog frejma.
- Kretanje je ublaženo i vezano za stvarno proteklo vreme, pa ne zavisi od brzine ekrana.
- **Prilagođavanje kvaliteta:** ako su frejmovi uporno spori, prvo se smanjuje rezolucija,
  a zatim se isključuje ambijentalna okluzija.
- Sitne komponente na matičnoj ploči (oko 600) crtaju se jednim `InstancedMesh`-om,
  a svi natpisi na dugmadima dele jednu teksturu.
- Na uskim ekranima (telefonima) oznake i legenda se ne prikazuju.
- Poštuje se podešavanje `prefers-reduced-motion`.

## Pokretanje

Potreban je Node.js 18.18 ili noviji.

```bash
npm install
npm run dev
```

Zatim otvori `http://localhost:3000` i skroluj.

### Build

```bash
npm run build
```

Statički sajt se pravi u folderu `out/` i može se postaviti na bilo koji statički hosting.
Stranica se ne otvara direktno kao fajl (`file://`) jer koristi apsolutne putanje do skripti.

## Struktura

```
app/
  layout.tsx            osnovni HTML, font i metapodaci
  page.tsx              strana sa animacijom
  globals.css           Tailwind tema, oznake delova i legenda
components/
  ExplodedCamera.tsx    sticky sekcija, povezivanje skrola i natpisi preko scene
lib/z8/
  camera.ts             proceduralni 3D model: geometrija, materijali, teksture i delovi
  viewer.ts             renderer, svetlo, kadriranje, animacija i oznake delova
```

### Kako se dodaje ili menja deo

Svaki deo se pravi pozivom `part(...)` u [`lib/z8/camera.ts`](lib/z8/camera.ts):

```ts
const add = part(
  "battery",            // id
  [-5.2, -1.75, 3.3],   // položaj u sklopljenoj kameri (cm)
  [0, -6.3, 5],         // pomeraj u exploded prikazu (cm)
  0.2,                  // kašnjenje: kada u toku skrola deo kreće (0–0.5)
  "Baterija EN-EL15c",  // naziv u legendi (bez njega deo nema oznaku)
  [0, 0, 0.1],          // opciona rotacija na kraju (radijani)
);
add(mesh(geometrija, M.battery), x, y, z);
```

Kadar se sam prilagođava tako da svi delovi stanu na ekran, pa posle izmene pomeraja
nije potrebno ručno podešavati kameru.

## Napomena

Ovo je nezvaničan, edukativni projekat i nije povezan sa kompanijom Nikon.
„Nikon", „Z 8", „NIKKOR" i „EXPEED" su zaštitni znaci kompanije Nikon Corporation.

---

Napravljeno pomoću **Claude AI-ja** · [Anthropic](https://www.anthropic.com)
