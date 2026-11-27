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
    public class ReceptBusiness : IReceptBusiness
    {
        private readonly IReceptRepository receptRepository;
        private readonly IReceptniSastojciRepository receptniSastojciRepository;
        private readonly ISastojakRepository sastojakRepository;
        private readonly IKorisnikRepository korisnikRepository;  

        public ReceptBusiness(
            IReceptRepository receptRepository,
            IReceptniSastojciRepository receptniSastojciRepository,
            ISastojakRepository sastojakRepository,
            IKorisnikRepository korisnikRepository)
        {
            this.receptRepository = receptRepository;
            this.receptniSastojciRepository = receptniSastojciRepository;
            this.sastojakRepository = sastojakRepository;
            this.korisnikRepository = korisnikRepository;
        }

        public ResultWrapper Add(Recept item)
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

            if (receptRepository.Add(item))
            {
                return new ResultWrapper
                {
                    Message = "Uspešno dodat",
                    Success = true
                };
            }
            else
            {
                return new ResultWrapper
                {
                    Message = "Greška pri dodavanju",
                    Success = false
                };
            }
        }

        public ResultWrapper Delete(Recept item)
        {
            try
            {
                var brojSastojaka = receptniSastojciRepository.NumberOfByReceptId(item.IdRecepta);
                if (brojSastojaka > 0)
                {
                    var sviSastojci = receptniSastojciRepository.GetByReceptId(item.IdRecepta);
                    foreach (var rs in sviSastojci)
                    {
                        receptniSastojciRepository.Delete(rs);
                    }
                }

                bool obrisano = receptRepository.Delete(item);

                if (obrisano)
                {
                    var nepovezaniSastojci = sastojakRepository.GetAll()
                        .Where(s => receptniSastojciRepository.NumberOfBySastojakId(s.IdSastojka) == 0)
                        .ToList();

                    foreach (var s in nepovezaniSastojci)
                    {
                        sastojakRepository.Delete(s);
                    }

                    return new ResultWrapper
                    {
                        Message = "Uspešno obrisan recept i povezani sastojci",
                        Success = true
                    };
                }
                else
                {
                    return new ResultWrapper
                    {
                        Message = "Greška pri brisanju recepta",
                        Success = false
                    };
                }
            }
            catch (Exception ex)
            {
                return new ResultWrapper
                {
                    Message = "Greška na serveru: " + ex.Message,
                    Success = false
                };
            }
        }

        public List<Recept> GetAll()
        {
            return receptRepository.GetAll();
        }

        public Recept GetById(int id)
        {
            var recept = receptRepository.GetAll().Find(item => item.IdRecepta == id);
            return recept ?? new Recept();
        }

        public ResultWrapper Update(Recept item)
        {
            return receptRepository.Update(item)
                ? new ResultWrapper { Message = "Uspešno ažurirano", Success = true }
                : new ResultWrapper { Message = "Greška pri ažuriranju", Success = false };
        }

        public ResultWrapper AddReceptSaSastojcima(Recept recept)
        {
            try
            {
                int noviReceptId = receptRepository.AddAndGetId(recept);
                if (noviReceptId == 0)
                    return new ResultWrapper { Success = false, Message = "Greška pri dodavanju recepta" };

                foreach (var rs in recept.Sastojci)
                {
                    var postojeciSastojak = sastojakRepository.GetByName(rs.Sastojak.Naziv);
                    if (postojeciSastojak == null)
                    {
                        bool sastojakAdded = sastojakRepository.Add(rs.Sastojak);
                        if (!sastojakAdded)
                            return new ResultWrapper { Success = false, Message = $"Greška pri dodavanju sastojka {rs.Sastojak.Naziv}" };

                        postojeciSastojak = sastojakRepository.GetByName(rs.Sastojak.Naziv);
                    }

                    var receptniSastojak = new ReceptniSastojak
                    {
                        IdRecepta = noviReceptId,
                        IdSastojka = postojeciSastojak.IdSastojka,
                        Kolicina = rs.Kolicina
                    };

                    bool rsAdded = receptniSastojciRepository.Add(receptniSastojak);
                    if (!rsAdded)
                        return new ResultWrapper { Success = false, Message = $"Greška pri dodavanju receptnog sastojka za {rs.Sastojak.Naziv}" };
                }

                return new ResultWrapper { Success = true, Message = "Recept i sastojci uspešno dodati" };
            }
            catch (Exception ex)
            {
                return new ResultWrapper { Success = false, Message = "Greška na serveru: " + ex.Message };
            }
        }

        public ReceptDetailsDto GetByIdDetails(int id)
        {
            var recept = receptRepository.GetById(id);
            if (recept == null || recept.IdRecepta == 0)
                return null;

            var autor = korisnikRepository.GetById(recept.Autor); 

            var receptniSastojci = receptniSastojciRepository.GetByReceptId(recept.IdRecepta);

            foreach (var rs in receptniSastojci)
            {
                if (rs.Sastojak == null && rs.IdSastojka != 0)
                {
                    rs.Sastojak = sastojakRepository.GetById(rs.IdSastojka);
                }
            }

            var sastojciDto = receptniSastojci.Select(rs => new SastojakDto
            {
                Naziv = rs.Sastojak?.Naziv ?? "Nepoznat sastojak",
                Kolicina = rs.Kolicina
            }).ToList();

            return new ReceptDetailsDto
            {
                Id = recept.IdRecepta,
                Naziv = recept.Naziv,
                Opis = recept.Opis,
                Vreme = recept.Vreme,
                Kategorija = recept.Kategorija,
                SlikaRecepta = recept.SlikaRecepta,
                Autor = autor != null ? new AutorDto
                {
                    Id = autor.IdKorisnik,
                    Ime = autor.Ime,
                    Prezime = autor.Prezime
                } : null,
                Sastojci = sastojciDto
            };
        }


    }
}
