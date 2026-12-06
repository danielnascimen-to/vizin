package com.vizin.repository;

import com.vizin.model.SolicitacaoMaster;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SolicitacaoMasterRepository extends JpaRepository<SolicitacaoMaster, Long> {

    boolean existsByTipoAcaoAndAlvoIdAndStatus(String tipoAcao, Long alvoId, String status);

    @Query("""
            SELECT s FROM SolicitacaoMaster s
            WHERE (:status IS NULL OR s.status = :status)
              AND (:tipoAcao IS NULL OR s.tipoAcao = :tipoAcao)
              AND (:solicitanteId IS NULL OR s.solicitanteUsuarioId = :solicitanteId)
              AND (
                :busca IS NULL
                OR LOWER(s.alvoResumo) LIKE LOWER(CONCAT('%', :busca, '%'))
                OR LOWER(s.solicitanteNome) LIKE LOWER(CONCAT('%', :busca, '%'))
                OR LOWER(COALESCE(s.motivo, '')) LIKE LOWER(CONCAT('%', :busca, '%'))
              )
            ORDER BY s.criadoEm DESC, s.id DESC
            """)
    List<SolicitacaoMaster> listarFiltrado(
            @Param("status") String status,
            @Param("tipoAcao") String tipoAcao,
            @Param("solicitanteId") Long solicitanteId,
            @Param("busca") String busca
    );
}
