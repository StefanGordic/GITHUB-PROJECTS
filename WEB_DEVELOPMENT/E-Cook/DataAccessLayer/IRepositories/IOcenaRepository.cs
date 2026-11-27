using Core.Interface;
using Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DataAccessLayer.IRepositories
{
    public interface IOcenaRepository:IRepository<Ocena>
    {
        int NumberOfByKorisnikId(int korisnikId);
        int NumberOfByReceptId(int receptId);
        Ocena GetByUserAndRecept(int korisnikId, int receptId);
        List<Ocena> GetByUser(int korisnikId);
        List<Ocena> GetByReceptId(int receptId);
    }
}
