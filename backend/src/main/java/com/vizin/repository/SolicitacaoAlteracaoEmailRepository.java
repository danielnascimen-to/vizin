package com.vizin.repository;

import com.vizin.model.SolicitacaoAlteracaoEmail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SolicitacaoAlteracaoEmailRepository extends JpaRepository<SolicitacaoAlteracaoEmail, Long> {

    boolean existsByUsuarioIdAndStatus(Long usuarioId, String status);

    boolean existsByNovoEmailIgnoreCaseAndStatus(String novoEmail, String status);

    Optional<SolicitacaoAlteracaoEmail> findFirstByUsuarioIdAndStatusOrderByCriadoEmDesc(Long usuarioId, String status);

    List<SolicitacaoAlteracaoEmail> findByUsuarioIdOrderByCriadoEmDescIdDesc(Long usuarioId);

    @Query("""
            SELECT s FROM SolicitacaoAlteracaoEmail s
            WHERE (:status IS NULL OR s.status = :status)
              AND (
                :busca IS NULL
                OR LOWER(s.usuarioNomeSnapshot) LIKE LOWER(CONCAT('%', :busca, '%'))
                OR LOWER(s.emailAtual) LIKE LOWER(CONCAT('%', :busca, '%'))
                OR LOWER(s.novoEmail) LIKE LOWER(CONCAT('%', :busca, '%'))
                OR LOWER(COALESCE(s.motivo, '')) LIKE LOWER(CONCAT('%', :busca, '%'))
              )
            ORDER BY s.criadoEm DESC, s.id DESC
            """)
    List<SolicitacaoAlteracaoEmail> listarParaAdmin(
            @Param("status") String status,
            @Param("busca") String busca
    );
}
