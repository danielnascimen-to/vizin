package com.vizin.repository;

import com.vizin.model.Avaliacao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AvaliacaoRepository extends JpaRepository<Avaliacao, Long> {

    List<Avaliacao> findByTipoAlvoAndAlvoIdOrderByAtualizadoEmDescIdDesc(String tipoAlvo, Long alvoId);

    Optional<Avaliacao> findByTipoAlvoAndAlvoIdAndUsuarioId(String tipoAlvo, Long alvoId, Long usuarioId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM Avaliacao a WHERE a.tipoAlvo = :tipoAlvo AND a.alvoId = :alvoId")
    int deleteByTipoAlvoAndAlvoId(@Param("tipoAlvo") String tipoAlvo, @Param("alvoId") Long alvoId);

    @Query("""
            SELECT a.alvoId, AVG(a.nota), COUNT(a.id)
            FROM Avaliacao a
            WHERE a.tipoAlvo = :tipoAlvo
              AND (:alvoIdsEmpty = true OR a.alvoId IN :alvoIds)
            GROUP BY a.alvoId
            """)
    List<Object[]> calcularResumos(
            @Param("tipoAlvo") String tipoAlvo,
            @Param("alvoIdsEmpty") boolean alvoIdsEmpty,
            @Param("alvoIds") List<Long> alvoIds
    );
}
