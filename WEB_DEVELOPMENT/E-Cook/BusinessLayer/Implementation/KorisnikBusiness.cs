using BusinessLayer.Abstract;
using Core.Result;
using Core.Security;
using DataAccessLayer.IRepositories;
using Entities;
using Entities.DTO;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.ComponentModel.DataAnnotations;

namespace BusinessLayer.Implementation
{
    public class KorisnikBusiness : IKorisnikBusiness
    {
        private readonly IKorisnikRepository korisnikRepository;
        private readonly IOcenaRepository ocenaRepository;
        private readonly IReceptRepository receptRepository;

        public KorisnikBusiness(IKorisnikRepository korisnikRepository, IOcenaRepository ocenaRepository, IReceptRepository receptRepository)
        {
            this.korisnikRepository = korisnikRepository;
            this.ocenaRepository = ocenaRepository;
            this.receptRepository = receptRepository;
        }
        public ResultWrapper Add(Korisnik item)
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

            item.Lozinka = HashingHelper.CreateHash(item.Lozinka);

            if (korisnikRepository.Add(item) == true)
            {
                return new ResultWrapper
                {
                    Message = "Uspesno dodat",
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
        public Korisnik GetByEmail(string email)
        {
            return korisnikRepository.GetKorisnikByEmail(email);
        }
        public ResultWrapper Delete(Korisnik item)
        {
            if (ocenaRepository.NumberOfByKorisnikId(item.IdKorisnik) > 0)
            {
                return new ResultWrapper
                {
                    Message = "Korisnicki nalog je povezan sa tabelom Ocene",
                    Success = false
                };
            }
            else if (receptRepository.NumberOfByKorisnikId(item.IdKorisnik) > 0)
            {
                return new ResultWrapper
                {
                    Message = "Korisnicki nalog je povezan sa tabelom Recepti",
                    Success = false
                };
            }
            else
            {
                if (korisnikRepository.Delete(item) == true)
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
        }

        public List<Korisnik> GetAll()
        {
            return korisnikRepository.GetAll();
        }

        public Korisnik GetById(int id)
        {
            var x = korisnikRepository.GetAll().Find(item => item.IdKorisnik == id);
            if (x == null) return new Korisnik();
            return x;
        }

        public ResultWrapper Login(LoginDTO loginDTO)
        {
            // Prvo proveri da li korisnik postoji sa datim email-om
            Korisnik korisnik = korisnikRepository.GetKorisnikByEmail(loginDTO.Email);
            Console.WriteLine(korisnik);
            if (korisnik == null)
            {
                return new ResultWrapper
                {
                    Success = false,
                    Message = "Incorrect email or password"
                };
            }

            // Proveri da li je lozinka tačno unesena (pomoću hashiranja lozinke)
            if (HashingHelper.VerifyHash(loginDTO.Password, korisnik.Lozinka))
            {
                return new ResultWrapper
                {
                    Success = true,
                    Message = "Login successful"
                };
            }
            else
            {
                return new ResultWrapper
                {
                    Success = false,
                    Message = "Pogresna lozinka"
                };
            }
        }



        public ResultWrapper Update(Korisnik item)
        {
            return korisnikRepository.Update(item) == true ?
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
