package com.vizin.repository;

import com.vizin.model.SolicitacaoExclusaoNegocio;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SolicitacaoExclusaoNegocioRepository extends JpaRepository<SolicitacaoExclusaoNegocio, Long> {

    boolean existsByEmpreendedorIdAndStatus(Long empreendedorId, String status);

    List<SolicitacaoExclusaoNegocio> findBySolicitanteUsuarioIdOrderByCriadoEmDescIdDesc(Long usuarioId);

    @Query("""
            SELECT s FROM SolicitacaoExclusaoNegocio s
            WHERE (:status IS NULL OR s.status = :status)
              AND (
                :busca IS NULL
                OR LOWER(s.nomeNegocioSnapshot) LIKE LOWER(CONCAT('%', :busca, '%'))
                OR LOWER(s.ramoAtuacaoSnapshot) LIKE LOWER(CONCAT('%', :busca, '%'))
                OR LOWER(s.solicitanteNome) LIKE LOWER(CONCAT('%', :busca, '%'))
                OR LOWER(s.motivo) LIKE LOWER(CONCAT('%', :busca, '%'))
              )
            ORDER BY s.criadoEm DESC, s.id DESC
            """)
    List<SolicitacaoExclusaoNegocio> listarParaAdmin(
            @Param("status") String status,
            @Param("busca") String busca
    );

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE SolicitacaoExclusaoNegocio s SET s.empreendedorId = NULL WHERE s.empreendedorId = :empreendedorId")
    int desvincularPorEmpreendedorId(@Param("empreendedorId") Long empreendedorId);
}
