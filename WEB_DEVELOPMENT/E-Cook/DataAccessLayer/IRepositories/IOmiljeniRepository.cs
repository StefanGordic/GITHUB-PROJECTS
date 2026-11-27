using Core.Interface;
using Entities;
using System.Collections.Generic;

namespace DataAccessLayer.IRepositories
{
    public interface IOmiljeniRepository:IRepository<Omiljeni>
    {
        bool DaLiPostoji(Omiljeni item);
        List<Omiljeni> VratiPoKorisniku(int idKorisnika);
    }
}
