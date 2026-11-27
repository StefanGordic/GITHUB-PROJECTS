//using BusinessLayer.Abstract;
//using Entities;
//using Microsoft.AspNetCore.Mvc;

//namespace Api.Controllers
//{
//    [ApiController]
//    [Route("api/[controller]")]
//    public class OmiljeniController : ControllerBase
//    {
//        private readonly OmiljeniService _service;

//        public OmiljeniController(OmiljeniService service)
//        {
//            _service = service;
//        }

//        [HttpPost("dodaj")]
//        public IActionResult Dodaj([FromBody] OmiljeniRequest request)
//        {
//            if (_service.Dodaj(request.IdKorisnika, request.IdRecepta))
//                return Ok("Recept dodat u omiljene.");

//            return BadRequest("Recept je već u omiljenima.");
//        }

//        [HttpPost("ukloni")]
//        public IActionResult Ukloni([FromBody] OmiljeniRequest request)
//        {
//            if (_service.Ukloni(request.IdKorisnika, request.IdRecepta))
//                return Ok("Recept uklonjen iz omiljenih.");

//            return NotFound("Recept nije bio u omiljenima.");
//        }

//        [HttpGet("jeOmiljen")]
//        public IActionResult JeOmiljen(int korisnikId, int receptId)
//        {
//            bool omiljen = _service.JeOmiljen(korisnikId, receptId);
//            return Ok(omiljen);
//        }

//        [HttpGet("lista")]
//        public IActionResult VratiSve(int korisnikId)
//        {
//            var lista = _service.VratiSveOmiljene(korisnikId);
//            return Ok(lista);
//        }
//    }

//    public class OmiljeniRequest
//    {
//        public int IdKorisnika { get; set; }
//        public int IdRecepta { get; set; }
//    }
//}