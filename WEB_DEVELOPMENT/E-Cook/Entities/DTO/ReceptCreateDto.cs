using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

public class ReceptCreateDto
{
    public string Naziv { get; set; }
    public string KratakOpis { get; set; }
    public string Opis { get; set; }
    public int Vreme { get; set; }
    public string Kategorija { get; set; }
    public string? SlikaRecepta { get; set; }
    public int Autor { get; set; }
    public List<SastojakDto> Sastojci { get; set; }
}

public class SastojakDto
{
    public string Naziv { get; set; }
    public string Kolicina { get; set; }
}