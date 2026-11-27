using DataAccessLayer.Constant;
using DataAccessLayer.IRepositories;
using Entities;
using System;
using System.Collections.Generic;
using System.Data.SqlClient;

namespace DataAccessLayer.Repositories
{
    public class KorisnikRepository : IKorisnikRepository
    {
        private string GetStringSafe(SqlDataReader reader, int index)
        {
            return reader.IsDBNull(index) ? null : reader.GetString(index);
        }

        public bool Add(Korisnik item)
        {
            using (SqlConnection sqlConnection = new SqlConnection())
            {
                sqlConnection.ConnectionString = ConnectionBase.ConnectionString;
                sqlConnection.Open();

                SqlCommand sqlCommand = sqlConnection.CreateCommand();
                sqlCommand.CommandText = "INSERT INTO Korisnici (username, ime, prezime, email, titula, lozinka, slika) values(@username,@ime,@prezime,@email,@titula,@lozinka,@slika)";
                sqlCommand.Parameters.AddWithValue("@username", item.Username);
                sqlCommand.Parameters.AddWithValue("@ime", item.Ime);
                sqlCommand.Parameters.AddWithValue("@prezime", item.Prezime);
                sqlCommand.Parameters.AddWithValue("@email", item.Email);
                sqlCommand.Parameters.AddWithValue("@titula", item.Titula);
                sqlCommand.Parameters.AddWithValue("@lozinka", item.Lozinka);
                sqlCommand.Parameters.AddWithValue("@slika", item.Slika);

                int res = sqlCommand.ExecuteNonQuery();

                return res > 0;
            }
        }

        public bool Delete(Korisnik item)
        {
            using (SqlConnection sqlConnection = new SqlConnection())
            {
                sqlConnection.ConnectionString = ConnectionBase.ConnectionString;
                sqlConnection.Open();
                SqlCommand sqlCommand = sqlConnection.CreateCommand();
                sqlCommand.CommandText = "DELETE FROM KORISNICI WHERE id=@id";
                sqlCommand.Parameters.AddWithValue("@id", item.IdKorisnik);
                int res = sqlCommand.ExecuteNonQuery();
                return res > 0;
            }
        }

        public List<Korisnik> GetAll()
        {
            List<Korisnik> list = new List<Korisnik>();

            using (SqlConnection sqlConnection = new SqlConnection())
            {
                sqlConnection.ConnectionString = ConnectionBase.ConnectionString;
                sqlConnection.Open();

                SqlCommand sqlCommand = sqlConnection.CreateCommand();
                sqlCommand.CommandText = "SELECT * FROM KORISNICI";

                SqlDataReader sqlDataReader = sqlCommand.ExecuteReader();

                while (sqlDataReader.Read())
                {
                    Korisnik korisnik = new Korisnik();
                    korisnik.IdKorisnik = sqlDataReader.GetInt32(0);
                    korisnik.Username = GetStringSafe(sqlDataReader, 1);
                    korisnik.Ime = GetStringSafe(sqlDataReader, 2);
                    korisnik.Prezime = GetStringSafe(sqlDataReader, 3);
                    korisnik.Email = GetStringSafe(sqlDataReader, 4);
                    korisnik.Titula = GetStringSafe(sqlDataReader, 5);
                    korisnik.Lozinka = GetStringSafe(sqlDataReader, 6);
                    korisnik.Slika = GetStringSafe(sqlDataReader, 7);

                    list.Add(korisnik);
                }
            }
            return list;
        }

        public Korisnik GetKorisnikByEmail(string email)
        {
            Korisnik korisnik = null;

            using (SqlConnection sqlConnection = new SqlConnection())
            {
                sqlConnection.ConnectionString = ConnectionBase.ConnectionString;
                sqlConnection.Open();

                SqlCommand sqlCommand = sqlConnection.CreateCommand();
                sqlCommand.CommandText = "SELECT * FROM KORISNICI WHERE Email = @Email";
                sqlCommand.Parameters.AddWithValue("@Email", email);
                SqlDataReader sqlDataReader = sqlCommand.ExecuteReader();

                if (sqlDataReader.Read())
                {
                    korisnik = new Korisnik();
                    korisnik.IdKorisnik = sqlDataReader.GetInt32(0);
                    korisnik.Username = GetStringSafe(sqlDataReader, 1);
                    korisnik.Ime = GetStringSafe(sqlDataReader, 2);
                    korisnik.Prezime = GetStringSafe(sqlDataReader, 3);
                    korisnik.Email = GetStringSafe(sqlDataReader, 4);
                    korisnik.Titula = GetStringSafe(sqlDataReader, 5);
                    korisnik.Lozinka = GetStringSafe(sqlDataReader, 6);
                    korisnik.Slika = GetStringSafe(sqlDataReader, 7);
                }
            }
            return korisnik;
        }

        public bool Update(Korisnik item)
        {
            using (SqlConnection sqlConnection = new SqlConnection())
            {
                sqlConnection.ConnectionString = ConnectionBase.ConnectionString;
                sqlConnection.Open();

                SqlCommand sqlCommand = sqlConnection.CreateCommand();
                sqlCommand.CommandText = "Update  KORISNICI set username=@username,ime=@ime,prezime=@prezime,email=@email,titula=@titula,lozinka=@lozinka, slika=@slika WHERE id=@id";
                sqlCommand.Parameters.AddWithValue("@id", item.IdKorisnik);
                sqlCommand.Parameters.AddWithValue("@username", item.Username);
                sqlCommand.Parameters.AddWithValue("@ime", item.Ime);
                sqlCommand.Parameters.AddWithValue("@prezime", item.Prezime);
                sqlCommand.Parameters.AddWithValue("@email", item.Email);
                sqlCommand.Parameters.AddWithValue("@titula", item.Titula);
                sqlCommand.Parameters.AddWithValue("@lozinka", item.Lozinka);
                sqlCommand.Parameters.AddWithValue("@slika", item.Slika);
                int res = sqlCommand.ExecuteNonQuery();

                return res > 0;
            }
        }

        public Korisnik GetById(int id)
        {
            Korisnik korisnik = null;

            using (SqlConnection sqlConnection = new SqlConnection())
            {
                sqlConnection.ConnectionString = ConnectionBase.ConnectionString;
                sqlConnection.Open();

                SqlCommand sqlCommand = sqlConnection.CreateCommand();
                sqlCommand.CommandText = "SELECT * FROM KORISNICI WHERE id = @id";
                sqlCommand.Parameters.AddWithValue("@id", id);

                using (SqlDataReader reader = sqlCommand.ExecuteReader())
                {
                    if (reader.Read())
                    {
                        korisnik = new Korisnik();
                        korisnik.IdKorisnik = reader.GetInt32(0);
                        korisnik.Username = GetStringSafe(reader, 1);
                        korisnik.Ime = GetStringSafe(reader, 2);
                        korisnik.Prezime = GetStringSafe(reader, 3);
                        korisnik.Email = GetStringSafe(reader, 4);
                        korisnik.Titula = GetStringSafe(reader, 5);
                        korisnik.Lozinka = GetStringSafe(reader, 6);
                        korisnik.Slika = GetStringSafe(reader, 7);
                    }
                }
            }

            return korisnik;
        }

    }
}
