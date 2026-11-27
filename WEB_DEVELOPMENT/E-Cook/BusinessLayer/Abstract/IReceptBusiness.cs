using Core.Interface;
using Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Core.Result;

namespace BusinessLayer.Abstract
{
    public interface IReceptBusiness : IBusiness<Recept>
    {
        ResultWrapper AddReceptSaSastojcima(Recept recept);
        ReceptDetailsDto GetByIdDetails(int id);
    }
}
