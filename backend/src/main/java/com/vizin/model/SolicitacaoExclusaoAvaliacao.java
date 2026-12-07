package com.vizin.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "solicitacoes_exclusao_avaliacao")
public class SolicitacaoExclusaoAvaliacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "avaliacao_id")
    private Long avaliacaoId;

    @Column(name = "tipo_alvo", nullable = false, length = 20)
    private String tipoAlvo;

    @Column(name = "alvo_id", nullable = false)
    private Long alvoId;

    @Column(name = "alvo_titulo_snapshot", nullable = false, length = 140)
    private String alvoTituloSnapshot;

    @Column(name = "avaliacao_autor_snapshot", nullable = false, length = 120)
    private String avaliacaoAutorSnapshot;

    @Column(name = "avaliacao_nota_snapshot", nullable = false)
    private Integer avaliacaoNotaSnapshot;

    @Column(name = "avaliacao_comentario_snapshot", nullable = false, length = 600)
    private String avaliacaoComentarioSnapshot;

    @Column(name = "solicitante_usuario_id", nullable = false)
    private Long solicitanteUsuarioId;

    @Column(name = "solicitante_nome", nullable = false, length = 120)
    private String solicitanteNome;

    @Column(nullable = false, length = 400)
    private String motivo;

    @Column(nullable = false, length = 20)
    private String status = "PENDENTE";

    @Column(name = "resposta_admin", length = 300)
    private String respostaAdmin;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private LocalDateTime criadoEm;

    @Column(name = "decidido_por_usuario_id")
    private Long decididoPorUsuarioId;

    @Column(name = "resolvido_em")
    private LocalDateTime resolvidoEm;

    public SolicitacaoExclusaoAvaliacao() {
    }

    @PrePersist
    protected void onCreate() {
        if (this.criadoEm == null) this.criadoEm = LocalDateTime.now();
        if (this.status == null || this.status.isBlank()) this.status = "PENDENTE";
    }

    public Long getId() { return id; }
    public Long getAvaliacaoId() { return avaliacaoId; }
    public void setAvaliacaoId(Long avaliacaoId) { this.avaliacaoId = avaliacaoId; }
    public String getTipoAlvo() { return tipoAlvo; }
    public void setTipoAlvo(String tipoAlvo) { this.tipoAlvo = tipoAlvo; }
    public Long getAlvoId() { return alvoId; }
    public void setAlvoId(Long alvoId) { this.alvoId = alvoId; }
    public String getAlvoTituloSnapshot() { return alvoTituloSnapshot; }
    public void setAlvoTituloSnapshot(String alvoTituloSnapshot) { this.alvoTituloSnapshot = alvoTituloSnapshot; }
    public String getAvaliacaoAutorSnapshot() { return avaliacaoAutorSnapshot; }
    public void setAvaliacaoAutorSnapshot(String avaliacaoAutorSnapshot) { this.avaliacaoAutorSnapshot = avaliacaoAutorSnapshot; }
    public Integer getAvaliacaoNotaSnapshot() { return avaliacaoNotaSnapshot; }
    public void setAvaliacaoNotaSnapshot(Integer avaliacaoNotaSnapshot) { this.avaliacaoNotaSnapshot = avaliacaoNotaSnapshot; }
    public String getAvaliacaoComentarioSnapshot() { return avaliacaoComentarioSnapshot; }
    public void setAvaliacaoComentarioSnapshot(String avaliacaoComentarioSnapshot) { this.avaliacaoComentarioSnapshot = avaliacaoComentarioSnapshot; }
    public Long getSolicitanteUsuarioId() { return solicitanteUsuarioId; }
    public void setSolicitanteUsuarioId(Long solicitanteUsuarioId) { this.solicitanteUsuarioId = solicitanteUsuarioId; }
    public String getSolicitanteNome() { return solicitanteNome; }
    public void setSolicitanteNome(String solicitanteNome) { this.solicitanteNome = solicitanteNome; }
    public String getMotivo() { return motivo; }
    public void setMotivo(String motivo) { this.motivo = motivo; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getRespostaAdmin() { return respostaAdmin; }
    public void setRespostaAdmin(String respostaAdmin) { this.respostaAdmin = respostaAdmin; }
    public LocalDateTime getCriadoEm() { return criadoEm; }
    public LocalDateTime getResolvidoEm() { return resolvidoEm; }
    public void setResolvidoEm(LocalDateTime resolvidoEm) { this.resolvidoEm = resolvidoEm; }

    public Long getDecididoPorUsuarioId() { return decididoPorUsuarioId; }
    public void setDecididoPorUsuarioId(Long decididoPorUsuarioId) { this.decididoPorUsuarioId = decididoPorUsuarioId; }
}
