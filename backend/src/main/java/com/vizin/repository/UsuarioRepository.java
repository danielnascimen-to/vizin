package com.vizin.repository;

import com.vizin.model.Role;
import com.vizin.model.Usuario;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByAdminPrincipalTrue();

    List<Usuario> findByRoleAndAtivoTrue(Role role);

    List<Usuario> findByAdminPrincipalTrueAndAtivoTrue();

    long countByRoleAndAtivoTrue(Role role);

    @Query(
            value = """
                    SELECT u FROM Usuario u
                    WHERE (:role IS NULL OR u.role = :role)
                      AND (:busca IS NULL
                           OR LOWER(u.nome) LIKE LOWER(CONCAT('%', :busca, '%'))
                           OR LOWER(u.email) LIKE LOWER(CONCAT('%', :busca, '%')))
                    """,
            countQuery = """
                    SELECT COUNT(u) FROM Usuario u
                    WHERE (:role IS NULL OR u.role = :role)
                      AND (:busca IS NULL
                           OR LOWER(u.nome) LIKE LOWER(CONCAT('%', :busca, '%'))
                           OR LOWER(u.email) LIKE LOWER(CONCAT('%', :busca, '%')))
                    """
    )
    Page<Usuario> buscarParaAdmin(
            @Param("role") Role role,
            @Param("busca") String busca,
            Pageable pageable
    );
}
