using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Entities
{
    public class Sastojak
    {
        [Key]
        public int IdSastojka { get; set; }
        [Required(ErrorMessage ="Naziv sastojka je obavezan")]
        [StringLength(255, ErrorMessage = "Naziv ne sme biti duzi od 255 karaktera")]
        public string? Naziv { get; set; }   
    }
}
