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
    public class OcenaRepository : IOcenaRepository
    {
        public bool Add(Ocena item)
        {
            using var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString);
            sqlConnection.Open();

            using var sqlCommand = sqlConnection.CreateCommand();
            sqlCommand.CommandText = @"INSERT INTO OCENE (idKorisnika, idRecepta, broj_zvezdica) 
                                       VALUES (@idKorisnika, @idRecepta, @brojZvezdica)";
            sqlCommand.Parameters.AddWithValue("@idKorisnika", item.IdKorisnika);
            sqlCommand.Parameters.AddWithValue("@idRecepta", item.IdRecepta);
            sqlCommand.Parameters.AddWithValue("@brojZvezdica", item.BrojZvezdica);

            int res = sqlCommand.ExecuteNonQuery();
            return res > 0;
        }

        public bool Delete(Ocena item)
        {
            using var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString);
            sqlConnection.Open();

            using var sqlCommand = sqlConnection.CreateCommand();
            sqlCommand.CommandText = "DELETE FROM OCENE WHERE idOcene = @id";
            sqlCommand.Parameters.AddWithValue("@id", item.IdOcene);

            int res = sqlCommand.ExecuteNonQuery();
            return res > 0;
        }

        public List<Ocena> GetAll()
        {
            var list = new List<Ocena>();

            using var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString);
            sqlConnection.Open();

            using var sqlCommand = sqlConnection.CreateCommand();
            sqlCommand.CommandText = "SELECT idOcene, idKorisnika, idRecepta, broj_zvezdica FROM OCENE";

            using var reader = sqlCommand.ExecuteReader();
            while (reader.Read())
            {
                var ocena = new Ocena
                {
                    IdOcene = reader.GetInt32(0),
                    IdKorisnika = reader.GetInt32(1),
                    IdRecepta = reader.GetInt32(2),
                    BrojZvezdica = reader.GetInt32(3)
                };
                list.Add(ocena);
            }

            return list;
        }

        public int NumberOfByKorisnikId(int korisnikId)
        {
            using var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString);
            sqlConnection.Open();

            using var sqlCommand = sqlConnection.CreateCommand();
            sqlCommand.CommandText = "SELECT COUNT(*) FROM OCENE WHERE idKorisnika = @idKorisnika";
            sqlCommand.Parameters.AddWithValue("@idKorisnika", korisnikId);

            return (int)sqlCommand.ExecuteScalar();
        }

        public int NumberOfByReceptId(int receptId)
        {
            using var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString);
            sqlConnection.Open();

            using var sqlCommand = sqlConnection.CreateCommand();
            sqlCommand.CommandText = "SELECT COUNT(*) FROM OCENE WHERE idRecepta = @idRecepta";
            sqlCommand.Parameters.AddWithValue("@idRecepta", receptId);

            return (int)sqlCommand.ExecuteScalar();
        }

        public bool Update(Ocena item)
        {
            using var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString);
            sqlConnection.Open();

            using var sqlCommand = sqlConnection.CreateCommand();
            sqlCommand.CommandText = @"UPDATE OCENE 
                                       SET broj_zvezdica = @brojZvezdica, idRecepta = @idRecepta, idKorisnika = @idKorisnika 
                                       WHERE idOcene = @id";
            sqlCommand.Parameters.AddWithValue("@brojZvezdica", item.BrojZvezdica);
            sqlCommand.Parameters.AddWithValue("@idRecepta", item.IdRecepta);
            sqlCommand.Parameters.AddWithValue("@idKorisnika", item.IdKorisnika);
            sqlCommand.Parameters.AddWithValue("@id", item.IdOcene);

            int res = sqlCommand.ExecuteNonQuery();
            return res > 0;
        }

        public Ocena GetByUserAndRecept(int korisnikId, int receptId)
        {
            using var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString);
            sqlConnection.Open();

            using var sqlCommand = sqlConnection.CreateCommand();
            sqlCommand.CommandText = @"SELECT idOcene, idKorisnika, idRecepta, broj_zvezdica 
                                       FROM OCENE 
                                       WHERE idKorisnika = @idKorisnika AND idRecepta = @idRecepta";
            sqlCommand.Parameters.AddWithValue("@idKorisnika", korisnikId);
            sqlCommand.Parameters.AddWithValue("@idRecepta", receptId);

            using var reader = sqlCommand.ExecuteReader();
            if (reader.Read())
            {
                return new Ocena
                {
                    IdOcene = reader.GetInt32(0),
                    IdKorisnika = reader.GetInt32(1),
                    IdRecepta = reader.GetInt32(2),
                    BrojZvezdica = reader.GetInt32(3)
                };
            }

            return null;
        }

        public List<Ocena> GetByUser(int korisnikId)
        {
            var list = new List<Ocena>();

            using var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString);
            sqlConnection.Open();

            using var sqlCommand = sqlConnection.CreateCommand();
            sqlCommand.CommandText = "SELECT idOcene, idKorisnika, idRecepta, broj_zvezdica FROM OCENE WHERE idKorisnika = @idKorisnika";
            sqlCommand.Parameters.AddWithValue("@idKorisnika", korisnikId);

            using var reader = sqlCommand.ExecuteReader();
            while (reader.Read())
            {
                list.Add(new Ocena
                {
                    IdOcene = reader.GetInt32(0),
                    IdKorisnika = reader.GetInt32(1),
                    IdRecepta = reader.GetInt32(2),
                    BrojZvezdica = reader.GetInt32(3)
                });
            }

            return list;
        }

        public List<Ocena> GetByReceptId(int receptId)
        {
            var lista = new List<Ocena>();
            using var conn = new SqlConnection(ConnectionBase.ConnectionString);
            string query = "SELECT IdOcene, IdKorisnika, IdRecepta, broj_zvezdica FROM OCENE WHERE IdRecepta = @receptId";
            using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("@receptId", receptId);
            conn.Open();
            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                lista.Add(new Ocena
                {
                    IdOcene = reader.GetInt32(0),
                    IdKorisnika = reader.GetInt32(1),
                    IdRecepta = reader.GetInt32(2),
                    BrojZvezdica = reader.GetInt32(3)
                });
            }
            return lista;
        }
    }
}
