// See https://aka.ms/new-console-template for more information
using DataAccessLayer.IRepositories;
using DataAccessLayer.Repositories;

Console.WriteLine("Hello, World!");

IKorisnikRepository korisnikRepository = new KorisnikRepository();

foreach(var item in korisnikRepository.GetAll())
{
    Console.WriteLine(item.Ime);
}