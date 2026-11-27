using BusinessLayer.Abstract;
using Microsoft.AspNetCore.Mvc;

namespace PresentationLayer.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class KorisnikController : ControllerBase
    {
        private readonly IKorisnikBusiness _korisnikBusiness;

        public KorisnikController(IKorisnikBusiness korisnikBusiness)
        {
            _korisnikBusiness = korisnikBusiness;
        }

        [HttpGet("{id}")]
        public IActionResult GetById(int id)
        {
            try
            {
                var korisnik = _korisnikBusiness.GetById(id);
                if (korisnik == null || korisnik.IdKorisnik == 0)
                {
                    return NotFound(new { message = "Korisnik nije pronadjen" });
                }

                return Ok(korisnik);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Greska na serveru", error = ex.Message });
            }
        }
    }
}
