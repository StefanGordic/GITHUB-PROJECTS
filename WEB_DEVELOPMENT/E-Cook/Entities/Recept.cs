using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Entities
{
    public class Recept
    {
        [Key]
        public int IdRecepta { get; set; }

        [Required(ErrorMessage ="Naziv je obavezan za recept")]
        [StringLength(50, ErrorMessage = "Naziv ne sme biti duže od 50 karaktera.")]
        public string? Naziv { get; set; }

        [Required(ErrorMessage = "Kratak opis je obavezan za recept")]
        [StringLength(255, ErrorMessage = "Kratak opis ne sme biti duži od 255 karaktera.")]
        public string? KratakOpis { get; set; }
        [Required(ErrorMessage = "Opis je obavezan za recept")]
        public string? Opis { get; set; }
        [Required(ErrorMessage ="Vreme je obvezno u receptu")]
        public int Vreme { get; set; }

        [Required(ErrorMessage = "Kategorija je obvezna za recept")]
        public string? Kategorija { get; set; }
        [Required(ErrorMessage ="Proseca ocena je obavezna")]
        public decimal? ProsecnaOcena { get; set; }
        [Required(ErrorMessage ="Autor je obavezan")]
        [Column("autor")]
        public int Autor { get; set; }
        [Column("slikarecepta")]
        public string? SlikaRecepta { get; set; }
        [Required(ErrorMessage ="Sastojci su obavezni za recept")]
        public List<ReceptniSastojak> Sastojci { get; set; } = new List<ReceptniSastojak>();
    }
}
