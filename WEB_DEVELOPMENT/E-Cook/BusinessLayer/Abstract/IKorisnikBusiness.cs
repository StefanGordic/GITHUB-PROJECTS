using Core.Interface;
using Core.Result;
using Entities;
using Entities.DTO;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BusinessLayer.Abstract
{
    public interface IKorisnikBusiness:IBusiness<Korisnik>
    {
            ResultWrapper Login(LoginDTO loginDTO);
            Korisnik GetByEmail(string email);
        
    }
}
