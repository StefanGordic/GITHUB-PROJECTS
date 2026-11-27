using DataAccessLayer.Constant;
using DataAccessLayer.IRepositories;
using Entities;
using System;
using System.Collections.Generic;
using System.Data.SqlClient;
using Entities.DTO;

namespace DataAccessLayer.Repositories
{
    public class ReceptRepository : IReceptRepository
    {
        private string GetStringSafe(SqlDataReader reader, int index)
        {
            return reader.IsDBNull(index) ? null : reader.GetString(index);
        }

        private decimal? GetDecimalSafe(SqlDataReader reader, int index)
        {
            return reader.IsDBNull(index) ? (decimal?)null : reader.GetDecimal(index);
        }

        public List<Recept> GetAll()
        {
            var list = new List<Recept>();

            using (var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString))
            {
                sqlConnection.Open();
                using (var sqlCommand = sqlConnection.CreateCommand())
                {
                    sqlCommand.CommandText = "SELECT * FROM Recepti";
                    using (var reader = sqlCommand.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            var recept = new Recept
                            {
                                IdRecepta = reader.GetInt32(0),
                                Naziv = GetStringSafe(reader, 1),
                                KratakOpis = GetStringSafe(reader, 2),
                                Opis = GetStringSafe(reader, 3),
                                Vreme = reader.GetInt32(4),
                                Kategorija = GetStringSafe(reader, 5),
                                ProsecnaOcena = GetDecimalSafe(reader, 6),
                                Autor = reader.GetInt32(7),
                                SlikaRecepta = GetStringSafe(reader, 8),
                            };
                            list.Add(recept);
                        }
                    }
                }
            }

            return list;
        }

        public Recept GetById(int id)
        {
            Recept recept = null;

            using (var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString))
            {
                sqlConnection.Open();
                using (var sqlCommand = sqlConnection.CreateCommand())
                {
                    sqlCommand.CommandText = "SELECT * FROM Recepti WHERE idRecepta = @id";
                    sqlCommand.Parameters.AddWithValue("@id", id);

                    using (var reader = sqlCommand.ExecuteReader())
                    {
                        if (reader.Read())
                        {
                            recept = new Recept
                            {
                                IdRecepta = reader.GetInt32(0),
                                Naziv = GetStringSafe(reader, 1),
                                KratakOpis = GetStringSafe(reader, 2),
                                Opis = GetStringSafe(reader, 3),
                                Vreme = reader.GetInt32(4),
                                Kategorija = GetStringSafe(reader, 5),
                                ProsecnaOcena = GetDecimalSafe(reader, 6),
                                Autor = reader.GetInt32(7),
                                SlikaRecepta = GetStringSafe(reader, 8),
                            };
                        }
                    }
                }
            }

            return recept;
        }

        public bool Add(Recept item)
        {
            using (var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString))
            {
                sqlConnection.Open();
                using (var sqlCommand = sqlConnection.CreateCommand())
                {
                    sqlCommand.CommandText = @"INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta) VALUES (@naziv, @kratakopis, @opis, @vreme, @kategorija, @prosecnaOcena, @autor, @slikarecepta)";
                    sqlCommand.Parameters.AddWithValue("@naziv", item.Naziv);
                    sqlCommand.Parameters.AddWithValue("@kratakopis", item.KratakOpis);
                    sqlCommand.Parameters.AddWithValue("@opis", item.Opis);
                    sqlCommand.Parameters.AddWithValue("@vreme", item.Vreme);
                    sqlCommand.Parameters.AddWithValue("@kategorija", item.Kategorija);
                    sqlCommand.Parameters.AddWithValue("@prosecnaOcena", (object)item.ProsecnaOcena ?? DBNull.Value);
                    sqlCommand.Parameters.AddWithValue("@autor", item.Autor);
                    sqlCommand.Parameters.AddWithValue("@slikarecepta", (object)item.SlikaRecepta ?? DBNull.Value);

                    int result = sqlCommand.ExecuteNonQuery();
                    return result > 0;
                }
            }
        }

        public bool Update(Recept item)
        {
            using (var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString))
            {
                sqlConnection.Open();
                using (var sqlCommand = sqlConnection.CreateCommand())
                {
                    sqlCommand.CommandText = @"UPDATE Recepti SET naziv = @naziv, kratakopis = @kratakopis, opis = @opis, vreme = @vreme, kategorija = @kategorija, prosecnaOcena = @prosecnaOcena, autor = @autor, slikarecepta = @slikarecepta WHERE idRecepta = @id";

                    sqlCommand.Parameters.AddWithValue("@naziv", item.Naziv);
                    sqlCommand.Parameters.AddWithValue("@kratakopis", item.KratakOpis);
                    sqlCommand.Parameters.AddWithValue("@opis", item.Opis);
                    sqlCommand.Parameters.AddWithValue("@vreme", item.Vreme);
                    sqlCommand.Parameters.AddWithValue("@kategorija", item.Kategorija);
                    sqlCommand.Parameters.AddWithValue("@prosecnaOcena", (object)item.ProsecnaOcena ?? DBNull.Value);
                    sqlCommand.Parameters.AddWithValue("@autor", item.Autor);
                    sqlCommand.Parameters.AddWithValue("@slikarecepta", (object)item.SlikaRecepta ?? DBNull.Value);
                    sqlCommand.Parameters.AddWithValue("@id", item.IdRecepta);

                    int result = sqlCommand.ExecuteNonQuery();
                    return result > 0;
                }
            }
        }

        public bool Delete(Recept item)
        {
            using (var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString))
            {
                sqlConnection.Open();
                using (var sqlCommand = sqlConnection.CreateCommand())
                {
                    sqlCommand.CommandText = "DELETE FROM Recepti WHERE idRecepta = @id";
                    sqlCommand.Parameters.AddWithValue("@id", item.IdRecepta);

                    int result = sqlCommand.ExecuteNonQuery();
                    return result > 0;
                }
            }
        }

        public int NumberOfByKorisnikId(int korisnikId)
        {
            using (var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString))
            {
                sqlConnection.Open();
                using (var sqlCommand = sqlConnection.CreateCommand())
                {
                    sqlCommand.CommandText = "SELECT COUNT(*) FROM Recepti WHERE autor = @korisnikId";
                    sqlCommand.Parameters.AddWithValue("@korisnikId", korisnikId);
                    return (int)sqlCommand.ExecuteScalar();
                }
            }
        }

        public int AddAndGetId(Recept item)
        {
            using (var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString))
            {
                sqlConnection.Open();
                using (var sqlCommand = sqlConnection.CreateCommand())
                {
                    sqlCommand.CommandText = @"INSERT INTO Recepti (naziv, kratakopis, opis, vreme, kategorija, prosecnaOcena, autor, slikarecepta) VALUES (@naziv, @kratakopis, @opis, @vreme, @kategorija, @prosecnaOcena, @autor, @slikarecepta); SELECT CAST(scope_identity() AS int);";

                    sqlCommand.Parameters.AddWithValue("@naziv", item.Naziv);
                    sqlCommand.Parameters.AddWithValue("@kratakopis", item.KratakOpis);
                    sqlCommand.Parameters.AddWithValue("@opis", item.Opis);
                    sqlCommand.Parameters.AddWithValue("@vreme", item.Vreme);
                    sqlCommand.Parameters.AddWithValue("@kategorija", item.Kategorija);
                    sqlCommand.Parameters.AddWithValue("@prosecnaOcena", (object)item.ProsecnaOcena ?? DBNull.Value);
                    sqlCommand.Parameters.AddWithValue("@autor", item.Autor);
                    sqlCommand.Parameters.AddWithValue("@slikarecepta", (object)item.SlikaRecepta ?? DBNull.Value);

                    var id = sqlCommand.ExecuteScalar();
                    return id != null ? (int)id : 0;
                }
            }
        }

        public List<Recept> GetByIds(List<int> ids)
        {
            var recepti = new List<Recept>();
            if (ids == null || ids.Count == 0)
                return recepti;

            using var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString);
            sqlConnection.Open();

            var parameters = string.Join(", ", ids.Select((id, index) => $"@id{index}"));

            using var sqlCommand = sqlConnection.CreateCommand();
            sqlCommand.CommandText = $"SELECT * FROM RECEPTI WHERE idRecepta IN ({parameters})";

            for (int i = 0; i < ids.Count; i++)
                sqlCommand.Parameters.AddWithValue($"@id{i}", ids[i]);

            using var reader = sqlCommand.ExecuteReader();
            while (reader.Read())
            {
                var recept = new Recept
                {
                    IdRecepta = reader.GetInt32(reader.GetOrdinal("idRecepta")),
                    Naziv = reader.GetString(reader.GetOrdinal("Naziv")),
                    KratakOpis = reader.GetString(reader.GetOrdinal("KratakOpis")),
                    Vreme = reader.GetInt32(reader.GetOrdinal("Vreme")),
                    Kategorija = reader.GetString(reader.GetOrdinal("Kategorija")),
                    SlikaRecepta = reader.GetString(reader.GetOrdinal("SlikaRecepta")),
                };
                recepti.Add(recept);
            }

            return recepti;
        }

        public List<ReceptWithRatingDto> GetAllWithAverageRating()
        {
            var list = new List<ReceptWithRatingDto>();

            using (var sqlConnection = new SqlConnection(ConnectionBase.ConnectionString))
            {
                sqlConnection.Open();
                using (var sqlCommand = sqlConnection.CreateCommand())
                {
                    sqlCommand.CommandText = @"
                SELECT 
                    r.idRecepta, r.naziv, r.kratakOpis, r.opis, r.vreme, r.kategorija, r.autor, r.slikaRecepta,
                    ISNULL(AVG(CAST(o.broj_zvezdica AS FLOAT)), 0) AS prosecnaOcena
                FROM Recepti r
                LEFT JOIN Ocene o ON o.idRecepta = r.idRecepta
                GROUP BY 
                    r.idRecepta, r.naziv, r.kratakOpis, r.opis, r.vreme, r.kategorija, r.autor, r.slikaRecepta
            ";

                    using (var reader = sqlCommand.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            var avgIndex = reader.GetOrdinal("prosecnaOcena");

                            var dto = new ReceptWithRatingDto
                            {
                                IdRecepta = reader.GetInt32(reader.GetOrdinal("idRecepta")),
                                Naziv = reader.GetString(reader.GetOrdinal("naziv")),
                                KratakOpis = reader.IsDBNull(reader.GetOrdinal("kratakOpis")) ? null : reader.GetString(reader.GetOrdinal("kratakOpis")),
                                Vreme = reader.GetInt32(reader.GetOrdinal("vreme")),
                                Kategorija = reader.IsDBNull(reader.GetOrdinal("kategorija")) ? null : reader.GetString(reader.GetOrdinal("kategorija")),
                                SlikaRecepta = reader.IsDBNull(reader.GetOrdinal("slikaRecepta")) ? null : reader.GetString(reader.GetOrdinal("slikaRecepta")),
                                ProsecnaOcena = reader.IsDBNull(avgIndex) ? 0 : Convert.ToDouble(reader[avgIndex])
                            };
                            list.Add(dto);
                        }

                    }
                }
            }

            return list;
        }

    }
}
