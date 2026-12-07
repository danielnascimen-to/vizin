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
@Table(name = "solicitacoes_alteracao_email")
public class SolicitacaoAlteracaoEmail {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    @Column(name = "usuario_nome_snapshot", nullable = false, length = 120)
    private String usuarioNomeSnapshot;

    @Column(name = "email_atual", nullable = false, length = 120)
    private String emailAtual;

    @Column(name = "novo_email", nullable = false, length = 120)
    private String novoEmail;

    @Column(length = 400)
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

    public SolicitacaoAlteracaoEmail() {
    }

    @PrePersist
    protected void onCreate() {
        if (this.criadoEm == null) this.criadoEm = LocalDateTime.now();
        if (this.status == null || this.status.isBlank()) this.status = "PENDENTE";
    }

    public Long getId() { return id; }
    public Long getUsuarioId() { return usuarioId; }
    public void setUsuarioId(Long usuarioId) { this.usuarioId = usuarioId; }
    public String getUsuarioNomeSnapshot() { return usuarioNomeSnapshot; }
    public void setUsuarioNomeSnapshot(String usuarioNomeSnapshot) { this.usuarioNomeSnapshot = usuarioNomeSnapshot; }
    public String getEmailAtual() { return emailAtual; }
    public void setEmailAtual(String emailAtual) { this.emailAtual = emailAtual; }
    public String getNovoEmail() { return novoEmail; }
    public void setNovoEmail(String novoEmail) { this.novoEmail = novoEmail; }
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
