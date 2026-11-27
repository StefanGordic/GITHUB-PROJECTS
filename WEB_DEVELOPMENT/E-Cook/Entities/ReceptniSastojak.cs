using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Entities
{
    public class ReceptniSastojak
    {
        [Key]
        public int IdReceptnogSastojka { get; set; }
        [Required(ErrorMessage ="Id Recepta je obavezan")]
        public int IdRecepta { get; set; }
        [Required(ErrorMessage = "Id Sastojka je obavezan")]
        public int IdSastojka { get; set; }
        [Required(ErrorMessage = "Kolicina sastojaka je obavezna")]
        public string? Kolicina { get; set; }
        [Required(ErrorMessage ="Sastojak je obavezan")]
        public Sastojak? Sastojak { get; set; }
    }
}
