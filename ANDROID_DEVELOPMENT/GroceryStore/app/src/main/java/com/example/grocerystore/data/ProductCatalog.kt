package com.example.grocerystore.data

import com.example.grocerystore.data.model.Category
import com.example.grocerystore.data.model.MeasureUnit
import com.example.grocerystore.data.model.Product

/**
 * Lokalni katalog proizvoda (demo podaci).
 *
 * Slike su sa Wikimedia Commons (slobodna licenca). Koristi se standardna sirina
 * sličice od 500px jer Wikimedia ograničava generisanje nestandardnih veličina.
 */
object ProductCatalog {

    private fun wikimedia(path: String): String =
        "https://upload.wikimedia.org/wikipedia/commons/thumb/$path/500px-${path.substringAfterLast('/')}"

    val products: List<Product> = listOf(
        // ---------------- VOĆE ----------------
        Product(
            id = 1,
            name = "Jabuka",
            category = Category.FRUIT,
            shortDescription = "Sočna crvena jabuka, slatko-kiselog ukusa.",
            description = "Crvene jabuke iz voćnjaka u Arilju, ubrane u punoj zrelosti. " +
                "Hrskave su i sočne, sa prijatnim slatko-kiselim ukusom. Odlične su kao užina, " +
                "za pite, kolače i sveže ceđene sokove. Bogate su vlaknima i vitaminom C.",
            price = 129.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("1/15/Red_Apple.jpg"),
            origin = "Arilje, Srbija",
            emoji = "🍎",
        ),
        Product(
            id = 2,
            name = "Banana",
            category = Category.FRUIT,
            shortDescription = "Zrele banane, idealne za doručak i smutije.",
            description = "Banane iz Ekvadora, pažljivo dozrele do savršene žute boje. " +
                "Prirodan izvor energije i kalijuma – idealne posle treninga, uz ovsene " +
                "pahuljice ili u smutiju. Čuvati na sobnoj temperaturi.",
            price = 189.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("8/8a/Banana-Single.jpg"),
            origin = "Ekvador",
            emoji = "🍌",
        ),
        Product(
            id = 3,
            name = "Pomorandža",
            category = Category.FRUIT,
            shortDescription = "Slatka pomorandža puna vitamina C.",
            description = "Sočne pomorandže sa grčkih plantaža, tanke kore i slatkog ukusa. " +
                "Savršene za sveže ceđeni sok ili kao osvežavajuća užina. Jedna pomorandža " +
                "pokriva gotovo celu dnevnu potrebu za vitaminom C.",
            price = 169.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("e/e3/Oranges_-_whole-halved-segment.jpg"),
            origin = "Grčka",
            emoji = "🍊",
        ),
        Product(
            id = 4,
            name = "Jagoda",
            category = Category.FRUIT,
            shortDescription = "Domaće jagode, pakovanje 500 g.",
            description = "Mirisne domaće jagode iz okoline Šapca, brane ručno svakog jutra. " +
                "Slatke i aromatične, odlične same, uz šlag, u kolačima ili džemu. " +
                "Pakovanje sadrži 500 g. Preporučuje se potrošiti u roku od 2–3 dana.",
            price = 349.0,
            unit = MeasureUnit.PACK,
            imageUrl = wikimedia("2/29/PerfectStrawberry.jpg"),
            origin = "Šabac, Srbija",
            emoji = "🍓",
        ),
        Product(
            id = 5,
            name = "Grožđe",
            category = Category.FRUIT,
            shortDescription = "Belo stono grožđe bez koštica.",
            description = "Hrskavo belo stono grožđe iz vršačkih vinograda. Bobice su krupne, " +
                "slatke i bez koštica, pa su idealne za decu, voćne salate i sirne plate.",
            price = 299.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("b/bb/Table_grapes_on_white.jpg"),
            origin = "Vršac, Srbija",
            emoji = "🍇",
        ),
        Product(
            id = 6,
            name = "Limun",
            category = Category.FRUIT,
            shortDescription = "Aromatičan limun za limunadu i jela.",
            description = "Španski limun tanke kore i bogat sokom. Neizostavan za limunadu, " +
                "čaj, dresinge, ribu i kolače. Kora se može rendati jer plodovi nisu " +
                "tretirani voskom.",
            price = 239.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("2/25/Lemon-edit1.jpg"),
            origin = "Španija",
            emoji = "🍋",
        ),
        Product(
            id = 7,
            name = "Kruška",
            category = Category.FRUIT,
            shortDescription = "Medena kruška, mekana i sočna.",
            description = "Kruške sa Fruške gore, mekanog i sočnog mesa i medenog ukusa. " +
                "Odlične uz sir, u zimnici ili pečene sa cimetom. Bogate su vlaknima i " +
                "prirodnim šećerima.",
            price = 179.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("c/cf/Pears.jpg"),
            origin = "Fruška gora, Srbija",
            emoji = "🍐",
        ),
        Product(
            id = 8,
            name = "Lubenica",
            category = Category.FRUIT,
            shortDescription = "Slatka i osvežavajuća letnja lubenica.",
            description = "Lubenice iz Bačke Palanke, crvenog i slatkog mesa. Sadrže preko 90% " +
                "vode pa su savršeno osveženje za tople dane. Cena je po kilogramu; " +
                "prosečna lubenica teži 6–8 kg.",
            price = 59.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("a/ae/Watermelon_cross_BNC.jpg"),
            origin = "Bačka Palanka, Srbija",
            emoji = "🍉",
        ),
        Product(
            id = 9,
            name = "Borovnica",
            category = Category.FRUIT,
            shortDescription = "Kultivisana borovnica, pakovanje 125 g.",
            description = "Krupne kultivisane borovnice sa plantaža oko Ivanjice. Prepune " +
                "antioksidanasa, odlične uz jogurt, musli, palačinke i kolače. " +
                "Pakovanje sadrži 125 g.",
            price = 299.0,
            unit = MeasureUnit.PACK,
            imageUrl = wikimedia("1/17/Vaccinium_corymbosum%2801%29.jpg"),
            origin = "Ivanjica, Srbija",
            emoji = "🫐",
        ),
        Product(
            id = 10,
            name = "Ananas",
            category = Category.FRUIT,
            shortDescription = "Zreo ananas, cena po komadu.",
            description = "Slatki ananas iz Kostarike, ubran zreo i dopremljen avionom. " +
                "Odličan za voćne salate, kolače, roštilj ili kao osvežavajući desert. " +
                "Zreo ananas ima zlatnu koru i prijatan miris pri dnu ploda.",
            price = 349.0,
            unit = MeasureUnit.PIECE,
            imageUrl = wikimedia("c/cb/Pineapple_and_cross_section.jpg"),
            origin = "Kostarika",
            emoji = "🍍",
        ),
        Product(
            id = 11,
            name = "Kivi",
            category = Category.FRUIT,
            shortDescription = "Kivi bogat vitaminom C, osvežavajuće kiselkast.",
            description = "Italijanski kivi zelenog mesa i osvežavajuće kiselkastog ukusa. " +
                "Sadrži više vitamina C od pomorandže. Jedite ga kašičicom ili dodajte u " +
                "voćne salate i smutije.",
            price = 279.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("d/d3/Kiwi_aka.jpg"),
            origin = "Italija",
            emoji = "🥝",
        ),
        Product(
            id = 12,
            name = "Trešnja",
            category = Category.FRUIT,
            shortDescription = "Krupne tamnocrvene trešnje, sezonsko voće.",
            description = "Krupne i hrskave trešnje sorte Stela iz okoline Topole. Tamnocrvene, " +
                "slatke i sočne – pravi ukus leta. Odlične za jelo iz ruke, kolače i kompote.",
            price = 399.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("b/bb/Cherry_Stella444.jpg"),
            origin = "Topola, Srbija",
            emoji = "🍒",
        ),

        // ---------------- POVRĆE ----------------
        Product(
            id = 13,
            name = "Paradajz",
            category = Category.VEGETABLE,
            shortDescription = "Domaći paradajz, mesnat i aromatičan.",
            description = "Paradajz iz futoških plastenika, mesnat i pun ukusa. Idealan za " +
                "šopsku salatu, sosove, ajvar i sendviče. Čuvajte ga na sobnoj temperaturi " +
                "da bi zadržao punu aromu.",
            price = 199.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("8/88/Bright_red_tomato_and_cross_section02.jpg"),
            origin = "Futog, Srbija",
            emoji = "🍅",
        ),
        Product(
            id = 14,
            name = "Krastavac",
            category = Category.VEGETABLE,
            shortDescription = "Hrskav krastavac za salate.",
            description = "Sveži krastavci sa juga Srbije, tanke kore i hrskavog mesa. " +
                "Neizostavni u letnjim salatama, tzatzikiju i sendvičima. Nisko kalorični i " +
                "osvežavajući.",
            price = 149.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("9/96/ARS_cucumber.jpg"),
            origin = "Leskovac, Srbija",
            emoji = "🥒",
        ),
        Product(
            id = 15,
            name = "Šargarepa",
            category = Category.VEGETABLE,
            shortDescription = "Slatka mlada šargarepa sa perjem.",
            description = "Mlada šargarepa iz Begeča, slatka i hrskava. Odlična sirova kao " +
                "užina, rendana u salatama, u supama i čorbama. Bogat izvor beta-karotena " +
                "koji je dobar za vid i kožu.",
            price = 89.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("a/a2/Vegetable-Carrot-Bundle-wStalks.jpg"),
            origin = "Begeč, Srbija",
            emoji = "🥕",
        ),
        Product(
            id = 16,
            name = "Krompir",
            category = Category.VEGETABLE,
            shortDescription = "Planinski krompir za kuvanje i pečenje.",
            description = "Planinski krompir sa Dragačeva, uzgajan na nadmorskoj visini od " +
                "preko 800 m. Brašnjav i ukusan – savršen za pire, pečenje i pomfrit. " +
                "Čuvati na tamnom i hladnom mestu.",
            price = 79.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("a/ab/Patates.jpg"),
            origin = "Guča, Srbija",
            emoji = "🥔",
        ),
        Product(
            id = 17,
            name = "Brokoli",
            category = Category.VEGETABLE,
            shortDescription = "Svež brokoli, cena po glavici.",
            description = "Zelen i čvrst brokoli, bogat vitaminima K i C. Najbolji je kratko " +
                "kuvan na pari kako bi zadržao boju i hranljive materije. Odličan uz piletinu, " +
                "testenine i u kremastim supama. Cena je po glavici (oko 400 g).",
            price = 189.0,
            unit = MeasureUnit.PIECE,
            imageUrl = wikimedia("0/03/Broccoli_and_cross_section_edit.jpg"),
            origin = "Vojvodina, Srbija",
            emoji = "🥦",
        ),
        Product(
            id = 18,
            name = "Paprika",
            category = Category.VEGETABLE,
            shortDescription = "Šarena paprika – crvena, žuta i zelena.",
            description = "Mešavina crvene, žute i zelene babure sa leskovačkih njiva. " +
                "Mesnate i slatke, savršene za punjene paprike, salate, roštilj i ajvar. " +
                "Crvena paprika ima čak tri puta više vitamina C od pomorandže.",
            price = 249.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("8/85/Green-Yellow-Red-Pepper-2009.jpg"),
            origin = "Leskovac, Srbija",
            emoji = "🫑",
        ),
        Product(
            id = 19,
            name = "Crni luk",
            category = Category.VEGETABLE,
            shortDescription = "Domaći crni luk, osnova svakog jela.",
            description = "Domaći crni luk, ljut i aromatičan – osnova gotovo svakog jela. " +
                "Odličan za gulaše, sosove, salate i roštilj. Dugo traje ako se čuva na " +
                "suvom i prozračnom mestu.",
            price = 69.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("a/a2/Mixed_onions.jpg"),
            origin = "Vranje, Srbija",
            emoji = "🧅",
        ),
        Product(
            id = 20,
            name = "Spanać",
            category = Category.VEGETABLE,
            shortDescription = "Mladi spanać, cena po vezi.",
            description = "Mladi listovi spanaća, nežni i bogati gvožđem i folnom kiselinom. " +
                "Koristite ih sveže u salatama i smutijima ili kratko proprženo uz beli luk. " +
                "Jedna veza je oko 300 g.",
            price = 129.0,
            unit = MeasureUnit.BUNCH,
            imageUrl = wikimedia("f/fe/Spinach_leaves.jpg"),
            origin = "Novi Sad, Srbija",
            emoji = "🥬",
        ),
        Product(
            id = 21,
            name = "Tikvica",
            category = Category.VEGETABLE,
            shortDescription = "Mlade tikvice za roštilj i musaku.",
            description = "Mlade tikvice tanke kore i nežnog mesa. Savršene za roštilj, " +
                "pohovanje, musaku i čorbe. Nisko kalorične i lako svarljive.",
            price = 159.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("1/11/Courgette.jpg"),
            origin = "Smederevo, Srbija",
            emoji = "🥒",
        ),
        Product(
            id = 22,
            name = "Beli luk",
            category = Category.VEGETABLE,
            shortDescription = "Domaći beli luk jakog mirisa.",
            description = "Domaći beli luk krupnih čenova i jake arome. Prirodni antibiotik " +
                "i nezamenljiv začin za meso, sosove, tzatziki i bruskete. Čuvati na suvom " +
                "mestu, van frižidera.",
            price = 599.0,
            unit = MeasureUnit.KG,
            imageUrl = wikimedia("2/22/Garlic.jpg"),
            origin = "Kovin, Srbija",
            emoji = "🧄",
        ),
    )

    fun findById(id: Int): Product? = products.firstOrNull { it.id == id }
}
