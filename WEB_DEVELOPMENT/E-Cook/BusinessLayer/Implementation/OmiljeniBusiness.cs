using BusinessLayer.Abstract;
using Core.Result;
using DataAccessLayer.IRepositories;
using Entities;
using Entities.DTO;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;

namespace BusinessLayer.Implementation
{
    public class OmiljeniBusiness : IOmiljeniBusiness
    {
        private readonly IOmiljeniRepository omiljeniRepository;
        private readonly IReceptRepository receptRepository;
        private readonly IOcenaRepository ocenaRepository;

        public OmiljeniBusiness(
            IOmiljeniRepository omiljeniRepository,
            IReceptRepository receptRepository,
            IOcenaRepository ocenaRepository)
        {
            this.omiljeniRepository = omiljeniRepository;
            this.receptRepository = receptRepository;
            this.ocenaRepository = ocenaRepository;
        }

        public ResultWrapper Add(Omiljeni item)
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
            if (omiljeniRepository.DaLiPostoji(item))
                return new ResultWrapper { Success = false, Message = "Recept je već u omiljenima." };

            bool dodato = omiljeniRepository.Add(new Omiljeni
            {
                IdKorisnika = item.IdKorisnika,
                IdRecepta = item.IdRecepta
            });

            return dodato
                ? new ResultWrapper { Success = true, Message = "Uspešno dodat u omiljene." }
                : new ResultWrapper { Success = false, Message = "Greška pri dodavanju." };
        }

        public ResultWrapper Delete(Omiljeni item)
        {
            bool obrisano = omiljeniRepository.Delete(item);

            return obrisano
                ? new ResultWrapper { Success = true, Message = "Uspešno uklonjeno iz omiljenih." }
                : new ResultWrapper { Success = false, Message = "Greška pri uklanjanju." };
        }

        public List<ReceptWithRatingDto> GetByKorisnikId(int idKorisnika)
        {
            var omiljeni = omiljeniRepository.VratiPoKorisniku(idKorisnika);
            var sviRecepti = receptRepository.GetAll();

            var result = omiljeni.Select(om =>
            {
                var recept = sviRecepti.FirstOrDefault(r => r.IdRecepta == om.IdRecepta);
                if (recept == null) return null;

                double prosecnaOcena = 0;

                return new ReceptWithRatingDto
                {
                    IdRecepta = recept.IdRecepta,
                    Naziv = recept.Naziv,
                    KratakOpis = recept.Opis?.Length > 100 ? recept.Opis.Substring(0, 100) + "..." : recept.Opis,
                    Vreme = recept.Vreme,
                    Kategorija = recept.Kategorija,
                    SlikaRecepta = recept.SlikaRecepta,
                    ProsecnaOcena = prosecnaOcena
                };

            }).Where(x => x != null).ToList();

            return result;
        }
        public bool DaLiJeOmiljen(Omiljeni item)
        {
            return omiljeniRepository.DaLiPostoji(item);
        }

        public ResultWrapper Update(Omiljeni item)
        {
            return omiljeniRepository.Update(item) == true ?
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

        public List<Omiljeni> GetAll()
        {
            return omiljeniRepository.GetAll();
        }

        public Omiljeni GetById(int id)
        {
            var x = omiljeniRepository.GetAll().Find(item => item.IdOmiljenog == id);
            if (x == null) return new Omiljeni();
            return x;
        }
    }
}
