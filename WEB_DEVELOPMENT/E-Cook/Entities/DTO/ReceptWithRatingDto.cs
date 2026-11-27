using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Entities.DTO
{
	public class ReceptWithRatingDto
	{
		public int IdRecepta { get; set; }
		public string Naziv { get; set; }
		public string KratakOpis { get; set; }
		public int Vreme { get; set; }
		public string Kategorija { get; set; }
		public string SlikaRecepta { get; set; }
		public double ProsecnaOcena { get; set; }
	}
}