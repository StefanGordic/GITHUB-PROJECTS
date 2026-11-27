using DataAccessLayer.Constant;
using DataAccessLayer.IRepositories;
using Entities;
using System;
using System.Collections.Generic;
using System.Data;
using System.Data.SqlClient;

namespace DataAccessLayer.Repositories
{
    public class OmiljeniRepository : IOmiljeniRepository
    {
        public bool Add(Omiljeni item)
        {
            using (var conn = new SqlConnection(ConnectionBase.ConnectionString))
            {
                conn.Open();
                string query = "INSERT INTO Omiljeni (idKorisnika, idRecepta) VALUES (@idKorisnika, @idRecepta)";
                using (var cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@idKorisnika", item.IdKorisnika);
                    cmd.Parameters.AddWithValue("@idRecepta", item.IdRecepta);
                    int affectedRows = cmd.ExecuteNonQuery();
                    return affectedRows > 0;
                }
            }
        }

        public bool DaLiPostoji(Omiljeni item)
        {
            using (var conn = new SqlConnection(ConnectionBase.ConnectionString))
            {
                string query = "SELECT COUNT(*) FROM Omiljeni WHERE idKorisnika = @idKorisnika AND idRecepta = @idRecepta";
                using (var cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@idKorisnika", item.IdKorisnika);
                    cmd.Parameters.AddWithValue("@idRecepta", item.IdRecepta);
                    conn.Open();
                    int count = (int)cmd.ExecuteScalar();
                    return count > 0;
                }
            }
        }

        public bool Delete(Omiljeni item)
        {
            using (var conn = new SqlConnection(ConnectionBase.ConnectionString))
            {
                conn.Open();
                string query = "DELETE FROM Omiljeni WHERE idKorisnika = @idKorisnika AND idRecepta = @idRecepta";
                using (var cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@idKorisnika", item.IdKorisnika);
                    cmd.Parameters.AddWithValue("@idRecepta", item.IdRecepta);
                    int affectedRows = cmd.ExecuteNonQuery();
                    return affectedRows > 0;
                }
            }
        }

        public List<Omiljeni> GetAll()
        {
            var list = new List<Omiljeni>();

            using var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString);
            sqlConnection.Open();

            using var sqlCommand = sqlConnection.CreateCommand();
            sqlCommand.CommandText = "SELECT idOmiljenog, idKorisnika, idRecepta FROM Omiljeni";

            using var reader = sqlCommand.ExecuteReader();
            while (reader.Read())
            {
                var omiljeni = new Omiljeni
                {
                    IdOmiljenog = reader.GetInt32(0),
                    IdKorisnika = reader.GetInt32(1),
                    IdRecepta = reader.GetInt32(2)
                };
                list.Add(omiljeni);
            }

            return list;
        }


        public bool Update(Omiljeni item)
        {
            using var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString);
            sqlConnection.Open();

            using var sqlCommand = sqlConnection.CreateCommand();
            sqlCommand.CommandText = @"UPDATE Omiljeni 
                                       SET idRecepta = @idRecepta, idKorisnika = @idKorisnika 
                                       WHERE idOmoljenog = @id";
            sqlCommand.Parameters.AddWithValue("@idRecepta", item.IdRecepta);
            sqlCommand.Parameters.AddWithValue("@idKorisnika", item.IdKorisnika);
            sqlCommand.Parameters.AddWithValue("@id", item.IdOmiljenog);

            int res = sqlCommand.ExecuteNonQuery();
            return res > 0;
        }

        public List<Omiljeni> VratiPoKorisniku(int idKorisnika)
        {
            var lista = new List<Omiljeni>();
            using (var conn = new SqlConnection(ConnectionBase.ConnectionString))
            {
                string query = "SELECT idOmiljenog, idKorisnika, idRecepta FROM Omiljeni WHERE idKorisnika = @idKorisnika";
                using (var cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@idKorisnika", idKorisnika);
                    conn.Open();
                    using (var reader = cmd.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            lista.Add(new Omiljeni
                            {
                                IdOmiljenog = reader.GetInt32(0),
                                IdKorisnika = reader.GetInt32(1),
                                IdRecepta = reader.GetInt32(2)
                            });
                        }
                    }
                }
            }
            return lista;
        }
    }
}
