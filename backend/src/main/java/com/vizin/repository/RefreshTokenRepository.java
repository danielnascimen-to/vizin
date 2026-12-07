package com.vizin.repository;

import com.vizin.model.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE RefreshToken r SET r.revogado = true WHERE r.id = :id AND r.revogado = false")
    int revogarAtomicamenteSeAtivo(@Param("id") Long id);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE RefreshToken r SET r.revogado = true WHERE r.usuarioId = :usuarioId AND r.revogado = false")
    int revogarTodosPorUsuarioId(@Param("usuarioId") Long usuarioId);

    @Modifying
    @Query("DELETE FROM RefreshToken r WHERE r.expiraEm < :agora OR (r.revogado = true AND r.criadoEm < :limiteRevogados)")
    int limparExpiradosOuRevogadosAntigos(
            @Param("agora") LocalDateTime agora,
            @Param("limiteRevogados") LocalDateTime limiteRevogados
    );
}
