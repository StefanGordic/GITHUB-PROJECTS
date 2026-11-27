using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

public class ReceptDetailsDto
{
    public int Id { get; set; }
    public string Naziv { get; set; }
    public string Opis { get; set; }
    public int Vreme { get; set; }
    public string Kategorija { get; set; }
    public string SlikaRecepta { get; set; }
    public AutorDto Autor { get; set; }
    public List<SastojakDto> Sastojci { get; set; }
}

public class AutorDto
{
    public int Id { get; set; }
    public string Ime { get; set; }
    public string Prezime { get; set; }
}
