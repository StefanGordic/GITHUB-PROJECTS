using BusinessLayer.Abstract;
using Core.Result;
using DataAccessLayer.IRepositories;
using DataAccessLayer.Repositories;
using Entities;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BusinessLayer.Implementation
{
    public class ReceptniSastojciBusiness : IReceptniSastojciBusiness
    {
        private readonly IReceptniSastojciRepository repository;

        public ReceptniSastojciBusiness(IReceptniSastojciRepository repository)
        {
            this.repository = repository;
        }

        public ResultWrapper Add(ReceptniSastojak item)
        {
            var validationResults = new List<ValidationResult>();
            var validationContext = new ValidationContext(item, null, null);

            if (!Validator.TryValidateObject(item, validationContext, validationResults, true))
            {
                return new ResultWrapper
                {
                    Message = string.Join(", ", validationResults.Select(vr => vr.ErrorMessage)),
                    Success = false
                };
            }
            return repository.Add(item)
                ? new ResultWrapper { Success = true, Message = "Uspešno dodat receptni sastojak" }
                : new ResultWrapper { Success = false, Message = "Greška pri dodavanju" };
        }

        public ResultWrapper Delete(ReceptniSastojak item)
        {
            return repository.Delete(item)
                ? new ResultWrapper { Success = true, Message = "Uspešno obrisan receptni sastojak" }
                : new ResultWrapper { Success = false, Message = "Greška pri brisanju" };
        }

        public List<ReceptniSastojak> GetAll()
        {
            return repository.GetAll();
        }

        public ReceptniSastojak GetById(int id)
        {
            return repository.GetAll().Find(x => x.IdReceptnogSastojka == id) ?? new ReceptniSastojak();
        }

        public List<ReceptniSastojak> GetByReceptId(int idRecepta)
        {
            return repository.GetByReceptId(idRecepta);
        }

        public ResultWrapper Update(ReceptniSastojak item)
        {
            return repository.Update(item)
                ? new ResultWrapper { Success = true, Message = "Uspešno ažuriran receptni sastojak" }
                : new ResultWrapper { Success = false, Message = "Greška pri ažuriranju" };
        }
    }
}
