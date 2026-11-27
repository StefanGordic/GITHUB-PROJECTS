using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Entities
{
    public class Korisnik
    {
        [Key]
        public int IdKorisnik {  get; set; }
        [Required(ErrorMessage = "Username je obavezan.")]
        [StringLength(50, ErrorMessage = "Prezime ne sme biti duže od 50 karaktera.")]
        public string? Username { get; set; }
        [Required(ErrorMessage = "Ime je obavezno.")]
        [StringLength(50, ErrorMessage = "Prezime ne sme biti duže od 50 karaktera.")]
        public string? Ime { get; set; }
        [Required(ErrorMessage = "Prezime je obavezno.")]
        [StringLength(50, ErrorMessage = "Prezime ne sme biti duže od 50 karaktera.")]
        public string? Prezime { get; set; }
        [Required(ErrorMessage = "Email je obavezan.")]
        [EmailAddress(ErrorMessage = "Email adresa nije validna.")]
        public string? Email { get; set; }
        [Required(ErrorMessage = "Titula korisnika je obavezna.")]
        public string? Titula {  get; set; }
        [Required(ErrorMessage = "Lozinka je obavezna.")]
        [MinLength(6, ErrorMessage = "Lozinka mora imati najmanje 6 karaktera.")]
        public string? Lozinka { get; set; }
        [Required(ErrorMessage ="Slika je obavezna")]
        public string? Slika { get; set; }
    }
}
