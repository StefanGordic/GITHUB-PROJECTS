using DataAccessLayer.Constant;
using DataAccessLayer.IRepositories;
using Entities;
using System;
using System.Collections.Generic;
using System.Data.SqlClient;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DataAccessLayer.Repositories
{
    public class ReceptniSastojciRepository : IReceptniSastojciRepository
    {
        private readonly string _connectionString;

        public ReceptniSastojciRepository()
        {
            _connectionString = ConnectionBase.ConnectionString;
        }

        public bool Add(ReceptniSastojak item)
        {
            using (SqlConnection conn = new SqlConnection(_connectionString))
            {
                string query = @"INSERT INTO Receptni_Sastojci (idRecepta, idSastojka, kolicina) 
                                 VALUES (@idRecepta, @idSastojka, @kolicina)";
                SqlCommand cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("@idRecepta", item.IdRecepta);
                cmd.Parameters.AddWithValue("@idSastojka", item.IdSastojka);
                cmd.Parameters.AddWithValue("@kolicina", item.Kolicina ?? (object)DBNull.Value);

                conn.Open();
                return cmd.ExecuteNonQuery() > 0;
            }
        }

        public bool Delete(ReceptniSastojak item)
        {
            using (SqlConnection conn = new SqlConnection(_connectionString))
            {
                string query = "DELETE FROM Receptni_Sastojci WHERE idReceptnogSastojka=@id";
                SqlCommand cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("@id", item.IdReceptnogSastojka);

                conn.Open();
                return cmd.ExecuteNonQuery() > 0;
            }
        }

        public List<ReceptniSastojak> GetAll()
        {
            List<ReceptniSastojak> list = new List<ReceptniSastojak>();

            using (SqlConnection conn = new SqlConnection(_connectionString))
            {
                string query = "SELECT * FROM Receptni_Sastojci";
                SqlCommand cmd = new SqlCommand(query, conn);
                conn.Open();

                SqlDataReader reader = cmd.ExecuteReader();
                while (reader.Read())
                {
                    list.Add(new ReceptniSastojak
                    {
                        IdReceptnogSastojka = Convert.ToInt32(reader["idReceptnogSastojka"]),
                        IdRecepta = Convert.ToInt32(reader["idRecepta"]),
                        IdSastojka = Convert.ToInt32(reader["idSastojka"]),
                        Kolicina = reader["kolicina"].ToString()
                    });
                }
            }
            return list;
        }

        public bool Update(ReceptniSastojak item)
        {
            using (SqlConnection conn = new SqlConnection(_connectionString))
            {
                string query = @"UPDATE Receptni_Sastojci 
                                 SET idRecepta=@idRecepta, idSastojka=@idSastojka, kolicina=@kolicina
                                 WHERE idReceptnogSastojka=@id";
                SqlCommand cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("@idRecepta", item.IdRecepta);
                cmd.Parameters.AddWithValue("@idSastojka", item.IdSastojka);
                cmd.Parameters.AddWithValue("@kolicina", item.Kolicina ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("@id", item.IdReceptnogSastojka);

                conn.Open();
                return cmd.ExecuteNonQuery() > 0;
            }
        }

        public int NumberOfBySastojakId(int idSastojka)
        {
            using (SqlConnection conn = new SqlConnection(_connectionString))
            {
                string query = "SELECT COUNT(*) FROM Receptni_Sastojci WHERE idSastojka=@id";
                SqlCommand cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("@id", idSastojka);
                conn.Open();
                return (int)cmd.ExecuteScalar();
            }
        }

        public int NumberOfByReceptId(int idRecepta)
        {
            using (SqlConnection conn = new SqlConnection(_connectionString))
            {
                string query = "SELECT COUNT(*) FROM Receptni_Sastojci WHERE idRecepta=@id";
                SqlCommand cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("@id", idRecepta);
                conn.Open();
                return (int)cmd.ExecuteScalar();
            }
        }

        public List<ReceptniSastojak> GetByReceptId(int idRecepta)
        {
            List<ReceptniSastojak> list = new List<ReceptniSastojak>();

            using (SqlConnection conn = new SqlConnection(_connectionString))
            {
                string query = "SELECT * FROM Receptni_Sastojci WHERE idRecepta=@id";
                SqlCommand cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("@id", idRecepta);

                conn.Open();
                SqlDataReader reader = cmd.ExecuteReader();
                while (reader.Read())
                {
                    list.Add(new ReceptniSastojak
                    {
                        IdReceptnogSastojka = Convert.ToInt32(reader["idReceptnogSastojka"]),
                        IdRecepta = Convert.ToInt32(reader["idRecepta"]),
                        IdSastojka = Convert.ToInt32(reader["idSastojka"]),
                        Kolicina = reader["kolicina"].ToString()
                    });
                }
            }
            return list;
        }
    }
}
