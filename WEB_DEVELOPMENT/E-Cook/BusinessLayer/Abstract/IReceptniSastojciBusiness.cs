using Core.Interface;
using Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BusinessLayer.Abstract
{
    public interface IReceptniSastojciBusiness : IBusiness<ReceptniSastojak>
    {
        List<ReceptniSastojak> GetByReceptId(int idRecepta);
    }
}
