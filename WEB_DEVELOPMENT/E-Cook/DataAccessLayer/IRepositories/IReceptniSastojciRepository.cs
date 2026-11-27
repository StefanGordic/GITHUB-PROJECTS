using Core.Interface;
using Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DataAccessLayer.IRepositories
{
    public interface IReceptniSastojciRepository : IRepository<ReceptniSastojak>
    {
        int NumberOfBySastojakId(int idSastojka);
        int NumberOfByReceptId(int idRecepta);
        List<ReceptniSastojak> GetByReceptId(int idRecepta);
    }
}
