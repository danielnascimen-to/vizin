package com.vizin.repository;

import com.vizin.enums.StatusModeracao;
import com.vizin.model.Servico;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Optional;

public interface ServicoRepository extends JpaRepository<Servico, Long> {

    @Query(
            value = """
                    SELECT s FROM Servico s
                    JOIN FETCH s.empreendedor e
                    WHERE e.status = :statusAprovado
                      AND (:categoria IS NULL OR LOWER(s.categoria) LIKE LOWER(CONCAT('%', :categoria, '%')))
                      AND (:empreendedorId IS NULL OR e.id = :empreendedorId)
                      AND (:empreendedorIdsEmpty = true OR e.id IN :empreendedorIds)
                      AND (:busca IS NULL
                           OR LOWER(s.titulo) LIKE LOWER(CONCAT('%', :busca, '%'))
                           OR LOWER(s.descricao) LIKE LOWER(CONCAT('%', :busca, '%'))
                           OR LOWER(s.categoria) LIKE LOWER(CONCAT('%', :busca, '%'))
                           OR LOWER(e.nomeNegocio) LIKE LOWER(CONCAT('%', :busca, '%'))
                           OR LOWER(e.localizacao) LIKE LOWER(CONCAT('%', :busca, '%')))
                    """,
            countQuery = """
                    SELECT COUNT(s) FROM Servico s
                    JOIN s.empreendedor e
                    WHERE e.status = :statusAprovado
                      AND (:categoria IS NULL OR LOWER(s.categoria) LIKE LOWER(CONCAT('%', :categoria, '%')))
                      AND (:empreendedorId IS NULL OR e.id = :empreendedorId)
                      AND (:empreendedorIdsEmpty = true OR e.id IN :empreendedorIds)
                      AND (:busca IS NULL
                           OR LOWER(s.titulo) LIKE LOWER(CONCAT('%', :busca, '%'))
                           OR LOWER(s.descricao) LIKE LOWER(CONCAT('%', :busca, '%'))
                           OR LOWER(s.categoria) LIKE LOWER(CONCAT('%', :busca, '%'))
                           OR LOWER(e.nomeNegocio) LIKE LOWER(CONCAT('%', :busca, '%'))
                           OR LOWER(e.localizacao) LIKE LOWER(CONCAT('%', :busca, '%')))
                    """
    )
    Page<Servico> buscarComFiltros(
            @Param("statusAprovado") StatusModeracao statusAprovado,
            @Param("categoria") String categoria,
            @Param("empreendedorId") Long empreendedorId,
            @Param("empreendedorIdsEmpty") boolean empreendedorIdsEmpty,
            @Param("empreendedorIds") Collection<Long> empreendedorIds,
            @Param("busca") String busca,
            Pageable pageable
    );

    @Query("""
            SELECT s FROM Servico s
            JOIN FETCH s.empreendedor e
            LEFT JOIN FETCH e.usuario
            WHERE s.id = :id
            """)
    Optional<Servico> buscarPorIdComEmpreendedor(@Param("id") Long id);
}
