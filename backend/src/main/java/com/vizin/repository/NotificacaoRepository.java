package com.vizin.repository;

import com.vizin.model.Notificacao;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NotificacaoRepository extends JpaRepository<Notificacao, Long> {

    @Query("""
            SELECT n FROM Notificacao n
            WHERE n.usuarioId = :usuarioId
            ORDER BY n.criadoEm DESC, n.id DESC
            """)
    List<Notificacao> listarDoUsuario(@Param("usuarioId") Long usuarioId, Pageable pageable);

    @Query("""
            SELECT n FROM Notificacao n
            WHERE n.paraAdmin = true OR n.usuarioId = :usuarioId
            ORDER BY n.criadoEm DESC, n.id DESC
            """)
    List<Notificacao> listarParaAdmin(@Param("usuarioId") Long usuarioId, Pageable pageable);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Notificacao n SET n.lida = true WHERE n.lida = false AND n.usuarioId = :usuarioId")
    int marcarTodasUsuarioComoLidas(@Param("usuarioId") Long usuarioId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Notificacao n SET n.lida = true WHERE n.lida = false AND (n.paraAdmin = true OR n.usuarioId = :usuarioId)")
    int marcarTodasAdminComoLidas(@Param("usuarioId") Long usuarioId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE Notificacao n
            SET n.lida = true
            WHERE n.lida = false
              AND n.targetTab = :targetTab
              AND ((:targetSecao IS NULL AND n.targetSecao IS NULL) OR n.targetSecao = :targetSecao)
              AND n.referenciaId = :referenciaId
            """)
    int marcarLidasPorReferencia(
            @Param("targetTab") String targetTab,
            @Param("targetSecao") String targetSecao,
            @Param("referenciaId") Long referenciaId
    );

    @Modifying
    @Query("DELETE FROM Notificacao n WHERE n.usuarioId = :usuarioId")
    int limparDoUsuario(@Param("usuarioId") Long usuarioId);

    @Modifying
    @Query("DELETE FROM Notificacao n WHERE n.paraAdmin = true OR n.usuarioId = :usuarioId")
    int limparParaAdmin(@Param("usuarioId") Long usuarioId);
}
