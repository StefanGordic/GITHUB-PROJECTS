using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using BusinessLayer.Abstract;
using Entities.DTO;
using DataAccessLayer.IRepositories;
using Entities;
using System.Linq;

namespace PresentationLayer.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class OceneController : ControllerBase
    {
        private readonly IOcenaRepository _ocenaRepository;
        private readonly IReceptRepository _receptRepository;

        public OceneController(IOcenaRepository oceneRepository, IReceptRepository receptRepository)
        {
            _ocenaRepository = oceneRepository;
            _receptRepository = receptRepository;
        }

        [HttpPost]
        public IActionResult AddOcena([FromBody] OcenaDto ocenaDto)
        {
            var isAuth = User.Identity.IsAuthenticated;
            var claims = User.Claims.Select(c => new { c.Type, c.Value }).ToList();

            Console.WriteLine("Is Authenticated: " + isAuth);
            Console.WriteLine("Claims:");
            foreach (var claim in claims)
            {
                Console.WriteLine($"{claim.Type} = {claim.Value}");
            }

            var userIdClaim = User.Claims.FirstOrDefault(c =>
                c.Type == "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier");
            if (userIdClaim == null)
                return Unauthorized(new { message = "Korisnički ID nije pronađen u tokenu." });

            if (!int.TryParse(userIdClaim.Value, out int userId))
                return Unauthorized(new { message = "Nevalidan korisnički ID u tokenu." });

            if (ocenaDto.BrojZvezdica < 1 || ocenaDto.BrojZvezdica > 5)
                return BadRequest(new { message = "Broj zvezdica mora biti između 1 i 5." });

            var recept = _receptRepository.GetById(ocenaDto.IdRecepta);
            if (recept == null)
                return BadRequest(new { message = "Recept sa datim ID-em ne postoji." });

            var existing = _ocenaRepository.GetByUserAndRecept(userId, ocenaDto.IdRecepta);

            bool success;
            if (existing != null)
            {
                existing.BrojZvezdica = ocenaDto.BrojZvezdica;
                success = _ocenaRepository.Update(existing);
            }
            else
            {
                success = _ocenaRepository.Add(new Ocena
                {
                    IdKorisnika = userId,
                    IdRecepta = ocenaDto.IdRecepta,
                    BrojZvezdica = ocenaDto.BrojZvezdica
                });
            }

            if (!success)
                return StatusCode(500, new { message = "Došlo je do greške pri čuvanju ocene." });

            return Ok(new { message = "Ocena sačuvana!" });
        }

        [HttpGet("user")]
        public IActionResult GetOcenjeniRecepti()
        {
            var userIdClaim = User.Claims.FirstOrDefault(c =>
                c.Type == "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier");

            if (userIdClaim == null || !int.TryParse(userIdClaim.Value, out int userId))
                return Unauthorized(new { message = "Korisnički ID nije pronađen u tokenu." });

            var ocenjeni = _ocenaRepository.GetByUser(userId);

            var receptIds = ocenjeni.Select(o => o.IdRecepta).Distinct().ToList();
            var recepti = _receptRepository.GetByIds(receptIds);

            var rezultat = ocenjeni
                .Join(recepti,
                      ocena => ocena.IdRecepta,
                      recept => recept.IdRecepta,
                      (ocena, recept) => new
                      {
                          id = recept.IdRecepta,
                          naziv = recept.Naziv,
                          kratakOpis = recept.KratakOpis,
                          vremePripreme = recept.Vreme,
                          kategorija = recept.Kategorija,
                          slika = recept.SlikaRecepta,
                          ocena = ocena.BrojZvezdica
                      })
                .ToList();

            return Ok(rezultat);
        }

        [HttpGet]
        public IActionResult GetAll()
        {
            var recepti = _receptRepository.GetAllWithAverageRating();
            return Ok(recepti);
        }

    }
}
