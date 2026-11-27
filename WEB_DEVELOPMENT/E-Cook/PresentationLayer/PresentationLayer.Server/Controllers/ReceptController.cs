using BusinessLayer.Abstract;
using Entities;
using Microsoft.AspNetCore.Mvc;
using System;
using Microsoft.AspNetCore.Authorization;
using Entities.DTO;
using System.Linq;

namespace PresentationLayer.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ReceptController : ControllerBase
    {
        private readonly IReceptBusiness _receptBusiness;

        public ReceptController(IReceptBusiness receptBusiness)
        {
            _receptBusiness = receptBusiness;
        }

        [HttpGet]
        public IActionResult GetAll()
        {
            try
            {
                var recepti = _receptBusiness.GetAll();
                return Ok(recepti);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Greska na serveru", error = ex.Message });
            }
        }

        [HttpGet("{id}")]
        public IActionResult GetById(int id)
        {
            try
            {
                var recept = _receptBusiness.GetById(id);
                if (recept == null || recept.IdRecepta == 0)
                {
                    return NotFound(new { message = "Recept nije pronadjen" });
                }
                return Ok(recept);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Greska na serveru", error = ex.Message });
            }
        }

        [HttpGet("recept/slug/{slug}")]
        public IActionResult GetBySlug(string slug)
        {
            var recept = _receptBusiness.GetAll()
                           .FirstOrDefault(r =>
                               r.Naziv.ToLower()
                               .Replace(" ", "-")
                               .Replace("č", "c")
                               .Replace("ć", "c")
                               .Replace("š", "s")
                               .Replace("ž", "z")
                               .Replace("đ", "dj")
                               == slug.ToLower());

            if (recept == null)
                return NotFound(new { message = "Recept nije pronadjen" });

            return Ok(_receptBusiness.GetByIdDetails(recept.IdRecepta));
        }

        [HttpPost]
        public IActionResult Add([FromBody] ReceptCreateDto noviReceptDto)
        {
            try
            {
                var recept = new Recept
                {
                    Naziv = noviReceptDto.Naziv,
                    KratakOpis = noviReceptDto.KratakOpis,
                    Opis = noviReceptDto.Opis,
                    Vreme = noviReceptDto.Vreme,
                    Kategorija = noviReceptDto.Kategorija,
                    SlikaRecepta = string.IsNullOrEmpty(noviReceptDto.SlikaRecepta)
                    ? "https://thecrites.com/sites/all/modules/cookbook/theme/images/default-recipe-big.png"
                    : noviReceptDto.SlikaRecepta,
                    Autor = noviReceptDto.Autor,
                    ProsecnaOcena = 0.0m
                };

                recept.Sastojci = noviReceptDto.Sastojci.Select(s => new ReceptniSastojak
                {
                    Sastojak = new Sastojak { Naziv = s.Naziv },
                    Kolicina = s.Kolicina
                }).ToList();

                var result = _receptBusiness.AddReceptSaSastojcima(recept);

                if (result.Success)
                    return Ok(new { message = result.Message });
                else
                    return BadRequest(new { message = result.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Greska na serveru", error = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public IActionResult Update(int id, [FromBody] Recept receptZaIzmenu)
        {
            try
            {
                if (id != receptZaIzmenu.IdRecepta)
                    return BadRequest(new { message = "ID u URL i objektu se ne poklapaju" });

                var result = _receptBusiness.Update(receptZaIzmenu);
                if (result.Success)
                    return Ok(new { message = result.Message });
                else
                    return BadRequest(new { message = result.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Greska na serveru", error = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public IActionResult Delete(int id)
        {
            try
            {
                var recept = _receptBusiness.GetById(id);
                if (recept == null || recept.IdRecepta == 0)
                {
                    return NotFound(new { message = "Recept nije pronadjen" });
                }

                var result = _receptBusiness.Delete(recept);
                if (result.Success)
                    return Ok(new { message = result.Message });
                else
                    return BadRequest(new { message = result.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Greska na serveru", error = ex.Message });
            }
        }

        [HttpGet("by-author/{authorId}")]
        public IActionResult GetByAuthor(int authorId)
        {
            try
            {
                var recepti = _receptBusiness.GetAll()
                    .Where(r => r.Autor == authorId)
                    .ToList();

                return Ok(recepti);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Greska na serveru", error = ex.Message });
            }
        }

    }
}
