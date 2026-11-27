using BusinessLayer.Abstract;
using Entities;
using Microsoft.AspNetCore.Mvc;

namespace Api.Controllers
{
	[Route("api/[controller]")]
	[ApiController]
	public class SastojakController : ControllerBase
	{
		private readonly ISastojakBusiness sastojakBusiness;

		public SastojakController(ISastojakBusiness sastojakBusiness)
		{
			this.sastojakBusiness = sastojakBusiness;
		}

		[HttpGet]
		public IActionResult GetAll()
		{
			var list = sastojakBusiness.GetAll();
			return Ok(list);
		}

		[HttpGet("{id}")]
		public IActionResult GetById(int id)
		{
			var item = sastojakBusiness.GetById(id);
			if (item == null || item.IdSastojka == 0)
				return NotFound();

			return Ok(item);
		}

		[HttpPost]
		public IActionResult Add([FromBody] Sastojak newSastojak)
		{
			var result = sastojakBusiness.Add(newSastojak);
			return result.Success ? Ok(result) : BadRequest(result);
		}

		[HttpPut]
		public IActionResult Update([FromBody] Sastojak updated)
		{
			var result = sastojakBusiness.Update(updated);
			return result.Success ? Ok(result) : BadRequest(result);
		}

		[HttpDelete("{id}")]
		public IActionResult Delete(int id)
		{
			var item = sastojakBusiness.GetById(id);
			if (item == null || item.IdSastojka == 0)
				return NotFound();

			var result = sastojakBusiness.Delete(item);
			return result.Success ? Ok(result) : BadRequest(result);
		}
	}
}
