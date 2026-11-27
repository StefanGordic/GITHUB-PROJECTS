using BusinessLayer.Abstract;
using Core.Result;
using DataAccessLayer.IRepositories;
using Entities;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace BusinessLayer.Implementation
{
    public class SastojakBusiness : ISastojakBusiness
    {
        private readonly ISastojakRepository sastojakRepository;
        private readonly IReceptniSastojciRepository receptniSastojciRepository;

        public SastojakBusiness(
            ISastojakRepository sastojakRepository,
            IReceptniSastojciRepository receptniSastojciRepository)
        {
            this.sastojakRepository = sastojakRepository;
            this.receptniSastojciRepository = receptniSastojciRepository;
        }

        public ResultWrapper Add(Sastojak item)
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

            if (sastojakRepository.Add(item))
            {
                return new ResultWrapper
                {
                    Message = "Uspešno dodat sastojak",
                    Success = true
                };
            }

            return new ResultWrapper
            {
                Message = "Greška pri dodavanju sastojka",
                Success = false
            };
        }

        public ResultWrapper Delete(Sastojak item)
        {
            if (receptniSastojciRepository.NumberOfBySastojakId(item.IdSastojka) > 0)
            {
                return new ResultWrapper
                {
                    Message = "Sastojak je povezan sa receptima i ne može biti obrisan",
                    Success = false
                };
            }

            if (sastojakRepository.Delete(item))
            {
                return new ResultWrapper
                {
                    Message = "Uspešno obrisan sastojak",
                    Success = true
                };
            }

            return new ResultWrapper
            {
                Message = "Greška pri brisanju sastojka",
                Success = false
            };
        }

        public List<Sastojak> GetAll()
        {
            return sastojakRepository.GetAll();
        }

        public Sastojak GetById(int id)
        {
            var sastojak = sastojakRepository.GetAll().Find(x => x.IdSastojka == id);
            return sastojak ?? new Sastojak();
        }

        public ResultWrapper Update(Sastojak item)
        {
            return sastojakRepository.Update(item)
                ? new ResultWrapper { Message = "Uspešno ažuriran sastojak", Success = true }
                : new ResultWrapper { Message = "Greška pri ažuriranju", Success = false };
        }
    }
}
