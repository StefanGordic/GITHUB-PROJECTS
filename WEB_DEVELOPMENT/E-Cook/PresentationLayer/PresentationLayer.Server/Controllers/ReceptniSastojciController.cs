using BusinessLayer.Abstract;
using Entities;
using Microsoft.AspNetCore.Mvc;

namespace Api.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ReceptniSastojciController : ControllerBase
    {
        private readonly IReceptniSastojciBusiness receptniSastojciBusiness;

        public ReceptniSastojciController(IReceptniSastojciBusiness receptniSastojciBusiness)
        {
            this.receptniSastojciBusiness = receptniSastojciBusiness;
        }

        [HttpGet]
        public IActionResult GetAll()
        {
            var list = receptniSastojciBusiness.GetAll();
            return Ok(list);
        }

        [HttpGet("{id}")]
        public IActionResult GetById(int id)
        {
            var item = receptniSastojciBusiness.GetById(id);
            if (item == null || item.IdReceptnogSastojka == 0)
                return NotFound();

            return Ok(item);
        }

        [HttpGet("recept/{idRecepta}")]
        public IActionResult GetByReceptId(int idRecepta)
        {
            var list = receptniSastojciBusiness.GetByReceptId(idRecepta);
            return Ok(list);
        }

        [HttpPost]
        public IActionResult Add([FromBody] ReceptniSastojak item)
        {
            var result = receptniSastojciBusiness.Add(item);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpPut]
        public IActionResult Update([FromBody] ReceptniSastojak item)
        {
            var result = receptniSastojciBusiness.Update(item);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpDelete("{id}")]
        public IActionResult Delete(int id)
        {
            var item = receptniSastojciBusiness.GetById(id);
            if (item == null || item.IdReceptnogSastojka == 0)
                return NotFound();

            var result = receptniSastojciBusiness.Delete(item);
            return result.Success ? Ok(result) : BadRequest(result);
        }
    }
}
