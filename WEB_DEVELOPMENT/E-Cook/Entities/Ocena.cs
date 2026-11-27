using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Entities
{
    public class Ocena
    {
        [Key]
        public int IdOcene { get; set; }
        [Required(ErrorMessage = "Broj zvezdica je obavezan")]
        public int BrojZvezdica { get; set; }
        [Required(ErrorMessage = "Id recepta za ocenjivanje je obavezan")]
        public int IdRecepta { get; set; }
        [Required(ErrorMessage = "Id korisnik je obavezanza ocenivanje")]
        public int IdKorisnika { get; set; }
    }
}
