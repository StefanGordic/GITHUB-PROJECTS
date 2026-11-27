using BusinessLayer.Abstract;
using Entities.DTO;
using Microsoft.AspNetCore.Mvc;
using Core.Result;
using Microsoft.AspNetCore.Authorization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using Core.Security;
using Entities;

namespace PresentationLayer.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IKorisnikBusiness _korisnikBusiness;
        private readonly IConfiguration _configuration;

        public AuthController(IKorisnikBusiness korisnikBusiness, IConfiguration configuration)
        {
            _korisnikBusiness = korisnikBusiness;
            _configuration = configuration;
        }

        [HttpPost("login")]
        public IActionResult Login([FromBody] LoginDTO loginDTO)
        {
            if (loginDTO == null || string.IsNullOrEmpty(loginDTO.Email) || string.IsNullOrEmpty(loginDTO.Password))
            {
                return BadRequest(new { message = "Email i lozinka su obavezni." });
            }

            var result = _korisnikBusiness.Login(loginDTO);

            if (!result.Success)
            {
                return Unauthorized(new { message = result.Message });
            }

            var user = _korisnikBusiness.GetByEmail(loginDTO.Email);
            if (user == null)
            {
                return Unauthorized(new { message = "Korisnik nije pronađen." });
            }

            var token = GenerateJwtToken(user.IdKorisnik, user.Email);

            return Ok(new
            {
                token,
                userId = user.IdKorisnik
            });
        }

        [HttpPost("register")]
        public IActionResult Register([FromBody] RegisterDTO registerDTO)
        {
            if (registerDTO == null || string.IsNullOrEmpty(registerDTO.Email) || string.IsNullOrEmpty(registerDTO.Password))
            {
                return BadRequest(new { message = "Email i lozinka su obavezni." });
            }

            var existingUser = _korisnikBusiness.GetByEmail(registerDTO.Email);
            if (existingUser != null)
            {
                return BadRequest(new { message = "Korisnik već postoji." });
            }

            string hashedPassword = HashingHelper.CreateHash(registerDTO.Password);

            var korisnik = new Korisnik
            {
                Ime = registerDTO.Ime,
                Prezime = registerDTO.Prezime,
                Titula = registerDTO.Titula,
                Email = registerDTO.Email,
                Lozinka = hashedPassword,
                Username = registerDTO.KorisnickoIme
            };

            var result = _korisnikBusiness.Add(korisnik);
            if (!result.Success)
            {
                return BadRequest(new { message = result.Message });
            }

            var token = GenerateJwtToken(korisnik.IdKorisnik, korisnik.Email);

            return Ok(new
            {
                token,
                userId = korisnik.IdKorisnik
            });
        }

        private string GenerateJwtToken(int userId, string email)
        {
            if (string.IsNullOrEmpty(email))
            {
                throw new ArgumentNullException(nameof(email), "Email ne sme biti null ili prazan.");
            }

            var keyString = _configuration["JwtSettings:Key"];
            var issuer = _configuration["JwtSettings:Issuer"];
            var audience = _configuration["JwtSettings:Audience"];
            var expiryString = _configuration["JwtSettings:ExpiryMinutes"];

            if (string.IsNullOrEmpty(keyString) || string.IsNullOrEmpty(issuer) || string.IsNullOrEmpty(audience) || string.IsNullOrEmpty(expiryString))
            {
                throw new Exception("JWT konfiguracija nije kompletna u appsettings.json.");
            }

            if (!int.TryParse(expiryString, out int expiryMinutes))
            {
                expiryMinutes = 60; 
            }

            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, userId.ToString()),
                new Claim(JwtRegisteredClaimNames.Email, email),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(keyString));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: audience,
                claims: claims,
                expires: DateTime.Now.AddMinutes(expiryMinutes),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
