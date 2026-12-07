package com.vizin.repository;

import com.vizin.model.SolicitacaoExclusaoAvaliacao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface SolicitacaoExclusaoAvaliacaoRepository extends JpaRepository<SolicitacaoExclusaoAvaliacao, Long> {

    boolean existsByAvaliacaoIdAndStatus(Long avaliacaoId, String status);

    List<SolicitacaoExclusaoAvaliacao> findByAvaliacaoIdInAndStatus(Collection<Long> avaliacaoIds, String status);

    @Query("""
            SELECT s FROM SolicitacaoExclusaoAvaliacao s
            WHERE (:status IS NULL OR s.status = :status)
              AND (
                :busca IS NULL
                OR LOWER(s.alvoTituloSnapshot) LIKE LOWER(CONCAT('%', :busca, '%'))
                OR LOWER(s.avaliacaoAutorSnapshot) LIKE LOWER(CONCAT('%', :busca, '%'))
                OR LOWER(s.avaliacaoComentarioSnapshot) LIKE LOWER(CONCAT('%', :busca, '%'))
                OR LOWER(s.solicitanteNome) LIKE LOWER(CONCAT('%', :busca, '%'))
                OR LOWER(s.motivo) LIKE LOWER(CONCAT('%', :busca, '%'))
              )
            ORDER BY s.criadoEm DESC, s.id DESC
            """)
    List<SolicitacaoExclusaoAvaliacao> listarParaAdmin(@Param("status") String status, @Param("busca") String busca);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE SolicitacaoExclusaoAvaliacao s SET s.avaliacaoId = NULL WHERE s.avaliacaoId = :avaliacaoId")
    int desvincularPorAvaliacaoId(@Param("avaliacaoId") Long avaliacaoId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE SolicitacaoExclusaoAvaliacao s SET s.avaliacaoId = NULL WHERE s.tipoAlvo = :tipoAlvo AND s.alvoId = :alvoId")
    int desvincularPorAlvo(@Param("tipoAlvo") String tipoAlvo, @Param("alvoId") Long alvoId);
}
