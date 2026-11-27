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
    public class OcenaBusiness : IOcenaBusiness
    {
        private readonly IOcenaRepository ocenaRepository;

        public OcenaBusiness(IOcenaRepository ocenaRepository)
        {
            this.ocenaRepository = ocenaRepository;
        }
        public ResultWrapper Add(Ocena item)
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

            if (ocenaRepository.Add(item) == true)
            {
                return new ResultWrapper
                {
                    Message = "Uspenso dodat",
                    Success = true
                };
            }
            else
            {
                return new ResultWrapper
                {
                    Message = "Greska",
                    Success = false
                };
            }
        }

        public ResultWrapper Delete(Ocena item)
        {
            if (ocenaRepository.Delete(item) == true)
            {
                return new ResultWrapper
                {
                    Message = "Uspesno obrisan nalog",
                    Success = true
                };
            }
            else
            {
                return new ResultWrapper
                {
                    Message = "Greska",
                    Success = false
                };
            }
        }

        public List<Ocena> GetAll()
        {
            return ocenaRepository.GetAll();
        }

        public Ocena GetById(int id)
        {
            var x = ocenaRepository.GetAll().Find(item => item.IdOcene == id);
            if (x == null) return new Ocena();
            return x;
        }

        public ResultWrapper Update(Ocena item)
        {
            return ocenaRepository.Update(item) == true ?
                new ResultWrapper
                {
                    Message = "Uspeh",
                    Success = true
                } : new ResultWrapper
                {
                    Message = "Greska",
                    Success = false
                };
        }
    }
}
