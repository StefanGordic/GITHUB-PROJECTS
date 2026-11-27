using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Entities
{
    public class Omiljeni
    {
        [Key]
        public int IdOmiljenog { get; set; }
        [Required(ErrorMessage = "Id Korisnika je obavezan")]
        public int IdKorisnika { get; set; }
        [Required(ErrorMessage = "Id Recepta je obavezan")]
        public int IdRecepta { get; set; }
        [Required(ErrorMessage ="Korisnik je obavezan")]
        public Korisnik? Korisnik { get; set; }
        [Required(ErrorMessage = "Recept je obavezan")]
        public Recept? Recept { get; set; }
    }
}