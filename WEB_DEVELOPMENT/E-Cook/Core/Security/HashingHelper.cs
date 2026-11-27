using System;
using System.Security.Cryptography;
using System.Text;

namespace Core.Security
{
    public class HashingHelper
    {
        // Ova metoda koristi SHA512 za generisanje heša lozinke
        public static string CreateHash(string password)
        {
            using (var sha512 = SHA512.Create()) // Kreiraj SHA512 instancu
            {
                // Računanje hash-a lozinke
                var hashBytes = sha512.ComputeHash(Encoding.UTF8.GetBytes(password));
                return Convert.ToBase64String(hashBytes); // Vraćanje hash-a kao Base64 string
            }
        }

        // Ova metoda proverava da li je dati password validan prema hešu
        public static bool VerifyHash(string checkingPassword, string hashedPassword)
        {
            // Kreiraj hash za checkingPassword i uporedi sa hashedPassword
            string hashOfInput = CreateHash(checkingPassword);  // Kreiraj hash za unos korisnika
            string hashOfInput2 = CreateHash(checkingPassword);  // Kreiraj hash za unos korisnika
            Console.WriteLine(checkingPassword);
            Console.WriteLine(hashedPassword);
            Console.WriteLine(hashOfInput);
            Console.WriteLine(hashOfInput2);
            return hashOfInput == hashedPassword;  // Uporedi sa spremljenim hash-om
        }
    }
}
