using Core.Interface;
using Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Entities.DTO;

namespace DataAccessLayer.IRepositories
{
    public interface IReceptRepository:IRepository<Recept>
    {
        Recept GetById(int id);
        int NumberOfByKorisnikId(int korisnikId);
        int AddAndGetId(Recept item);
        List<Recept> GetByIds(List<int> ids);
        List<ReceptWithRatingDto> GetAllWithAverageRating();
    }
}
