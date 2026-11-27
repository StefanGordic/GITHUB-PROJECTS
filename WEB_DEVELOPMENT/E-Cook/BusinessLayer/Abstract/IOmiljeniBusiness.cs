using Core.Interface;
using Core.Result;
using Entities;
using Entities.DTO;
using System.Collections.Generic;

namespace BusinessLayer.Abstract
{
    public interface IOmiljeniBusiness:IBusiness<Omiljeni>
    {
        
        List<ReceptWithRatingDto> GetByKorisnikId(int idKorisnika);
        bool DaLiJeOmiljen(Omiljeni item);
    }
}
