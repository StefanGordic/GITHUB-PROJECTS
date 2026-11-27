using Core.Interface;
using Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DataAccessLayer.IRepositories
{
    public interface ISastojakRepository:IRepository<Sastojak>
    {
        Sastojak GetByName(string naziv);
        Sastojak GetById(int id);
    }
}
