using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Entities.DTO
{
    public class RegisterDTO
    {
        public string? Ime { get; set; }
        public string? Prezime { get; set; }
        public string? Titula { get; set; }
        public string? Email { get; set; }
        public string? Password { get; set; }
        public string? KorisnickoIme { get; set; } 
    }
}
