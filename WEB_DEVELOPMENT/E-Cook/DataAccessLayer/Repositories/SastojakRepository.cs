using DataAccessLayer.Constant;
using DataAccessLayer.IRepositories;
using Entities;
using System;
using System.Collections.Generic;
using System.Data.SqlClient;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Core.Interface;

namespace DataAccessLayer.Repositories
{
    public class SastojakRepository : ISastojakRepository
    {
        private readonly string _connectionString;

        public SastojakRepository()
        {
            _connectionString = ConnectionBase.ConnectionString;
        }

        private string GetStringSafe(SqlDataReader reader, int index)
        {
            return reader.IsDBNull(index) ? null : reader.GetString(index);
        }

        public List<Sastojak> GetAll()
        {
            var lista = new List<Sastojak>();

            using (var conn = new SqlConnection(_connectionString))
            using (var cmd = new SqlCommand("SELECT idSastojka, naziv FROM Sastojci", conn))
            {
                conn.Open();
                using (var reader = cmd.ExecuteReader())
                {
                    while (reader.Read())
                    {
                        lista.Add(new Sastojak
                        {
                            IdSastojka = reader.GetInt32(0),
                            Naziv = GetStringSafe(reader, 1)
                        });
                    }
                }
            }
            return lista;
        }

        public bool Add(Sastojak item)
        {
            using (var conn = new SqlConnection(_connectionString))
            using (var cmd = new SqlCommand("INSERT INTO Sastojci (naziv) VALUES (@Naziv)", conn))
            {
                cmd.Parameters.AddWithValue("@Naziv", item.Naziv);

                conn.Open();
                return cmd.ExecuteNonQuery() > 0;
            }
        }

        public bool Update(Sastojak item)
        {
            using (var conn = new SqlConnection(_connectionString))
            using (var cmd = new SqlCommand("UPDATE Sastojci SET naziv=@Naziv WHERE idSastojka=@Id", conn))
            {
                cmd.Parameters.AddWithValue("@Naziv", item.Naziv);
                cmd.Parameters.AddWithValue("@Id", item.IdSastojka);

                conn.Open();
                return cmd.ExecuteNonQuery() > 0;
            }
        }

        public bool Delete(Sastojak item)
        {
            using (var conn = new SqlConnection(_connectionString))
            using (var cmd = new SqlCommand("DELETE FROM Sastojci WHERE idSastojka=@Id", conn))
            {
                cmd.Parameters.AddWithValue("@Id", item.IdSastojka);

                conn.Open();
                return cmd.ExecuteNonQuery() > 0;
            }
        }

        public Sastojak GetByName(string naziv)
        {
            Sastojak sastojak = null;

            using (var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString))
            {
                sqlConnection.Open();

                using (var sqlCommand = sqlConnection.CreateCommand())
                {
                    sqlCommand.CommandText = "SELECT * FROM Sastojci WHERE naziv = @naziv";
                    sqlCommand.Parameters.AddWithValue("@naziv", naziv);

                    using (var reader = sqlCommand.ExecuteReader())
                    {
                        if (reader.Read())
                        {
                            sastojak = new Sastojak
                            {
                                IdSastojka = reader.GetInt32(0),
                                Naziv = GetStringSafe(reader, 1),
                            };
                        }
                    }
                }
            }

            return sastojak;
        }

        public Sastojak GetById(int id)
        {
            Sastojak sastojak = null;

            using (var conn = new SqlConnection(_connectionString))
            using (var cmd = new SqlCommand("SELECT idSastojka, naziv FROM Sastojci WHERE idSastojka=@Id", conn))
            {
                cmd.Parameters.AddWithValue("@Id", id);
                conn.Open();

                using (var reader = cmd.ExecuteReader())
                {
                    if (reader.Read())
                    {
                        sastojak = new Sastojak
                        {
                            IdSastojka = reader.GetInt32(0),
                            Naziv = GetStringSafe(reader, 1)
                        };
                    }
                }
            }

            return sastojak;
        }

    }
}

