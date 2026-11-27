INSERT INTO [dbo].[KORISNICI] (ime, prezime, titula, email, password)
VALUES 
('Marko', 'Petrović', 'Chef', 'marko.p@gmail.com', 'password123'),
('Jovana', 'Jovanović', 'Sous Chef', 'jovana.j@gmail.com', 'securepass456'),
('Ivan', 'Ivanović', 'Pastry Chef', 'ivan.i@gmail.com', 'sweetcakes789'),
('Ana', 'Nikolić', 'Head Chef', 'ana.nikolic@gmail.com', 'topchef2023'),
('Miloš', 'Milić', 'Line Cook', 'milos.milic@gmail.com', 'kitchenPro!42');

CREATE TABLE [dbo].[KORISNICI] (
    [id]       INT           IDENTITY (1, 1) NOT NULL,
    [ime]      VARCHAR (100) NOT NULL,
    [prezime]  VARCHAR (100) NOT NULL,
    [titula]   VARCHAR (50)  NOT NULL,
    [email]    VARCHAR (255) NOT NULL,
    [password] VARCHAR (255) NOT NULL,
    PRIMARY KEY CLUSTERED ([id] ASC),
    UNIQUE NONCLUSTERED ([email] ASC)
);
CREATE TABLE [dbo].[NAMIRNICE] (
    [id]    INT           IDENTITY (1, 1) NOT NULL,
    [naziv] VARCHAR (255) NOT NULL,
    [opis]  VARCHAR (MAX) NULL,
    PRIMARY KEY CLUSTERED ([id] ASC)
);
CREATE TABLE [dbo].[RECEPTI] (
    [id]             INT            IDENTITY (1, 1) NOT NULL,
    [naziv]          VARCHAR (255)  NOT NULL,
    [opis]           VARCHAR (MAX)  NOT NULL,
    [prosecna_ocena] DECIMAL (3, 2) NOT NULL,
    [idKorisnik]     INT            NOT NULL,
    PRIMARY KEY CLUSTERED ([id] ASC),
    FOREIGN KEY ([idKorisnik]) REFERENCES [dbo].[KORISNICI] ([id])
);
CREATE TABLE [dbo].[NAMIRNICE_U_RECEPTU] (
    [id_namirnice_u_receptu] INT             IDENTITY (1, 1) NOT NULL,
    [merna_jedinica]         VARCHAR (50)    NOT NULL,
    [kolicina]               DECIMAL (10, 2) NOT NULL,
    [idRecept]               INT             NOT NULL,
    [idNamirnica]            INT             NOT NULL,
    PRIMARY KEY CLUSTERED ([id_namirnice_u_receptu] ASC),
    FOREIGN KEY ([idRecept]) REFERENCES [dbo].[RECEPTI] ([id]),
    FOREIGN KEY ([idNamirnica]) REFERENCES [dbo].[NAMIRNICE] ([id])
);
CREATE TABLE [dbo].[OCENE] (
    [idOcene]       INT           IDENTITY (1, 1) NOT NULL,
    [broj_zvezdica] INT           NOT NULL,
    [komentar]      VARCHAR (MAX) NULL,
    [idRecept]      INT           NOT NULL,
    [idKorisnik]      INT           NOT NULL,
    PRIMARY KEY CLUSTERED ([idOcene] ASC),
    FOREIGN KEY ([idRecept]) REFERENCES [dbo].[RECEPTI] ([id]),
    FOREIGN KEY ([idKorisnik]) REFERENCES [dbo].[KORISNICI] ([id])
);




INSERT INTO [dbo].[KORISNICI] (ime, prezime, titula, email, password)
VALUES 
('Marko', 'Petrović', 'Chef', 'marko.p@gmail.com', 'password123'),
('Jovana', 'Jovanović', 'Sous Chef', 'jovana.j@gmail.com', 'securepass456'),
('Ivan', 'Ivanović', 'Pastry Chef', 'ivan.i@gmail.com', 'sweetcakes789'),
('Ana', 'Nikolić', 'Head Chef', 'ana.nikolic@gmail.com', 'topchef2023'),
('Miloš', 'Milić', 'Line Cook', 'milos.milic@gmail.com', 'kitchenPro!42');