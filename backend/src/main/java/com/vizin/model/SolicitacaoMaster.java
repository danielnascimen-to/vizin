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
@Table(name = "solicitacoes_master")
public class SolicitacaoMaster {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tipo_acao", nullable = false, length = 30)
    private String tipoAcao;

    @Column(name = "alvo_id")
    private Long alvoId;

    @Column(name = "alvo_resumo", nullable = false, length = 200)
    private String alvoResumo;

    @Column(name = "dados_json", columnDefinition = "TEXT")
    private String dadosJson;

    @Column(length = 400)
    private String motivo;

    @Column(name = "solicitante_usuario_id")
    private Long solicitanteUsuarioId;

    @Column(name = "solicitante_nome", nullable = false, length = 120)
    private String solicitanteNome;

    @Column(nullable = false, length = 20)
    private String status = "PENDENTE";

    @Column(name = "resposta_master", length = 300)
    private String respostaMaster;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private LocalDateTime criadoEm;

    @Column(name = "decidido_por_usuario_id")
    private Long decididoPorUsuarioId;

    @Column(name = "resolvido_em")
    private LocalDateTime resolvidoEm;

    public SolicitacaoMaster() {
    }

    @PrePersist
    protected void onCreate() {
        if (this.criadoEm == null) this.criadoEm = LocalDateTime.now();
        if (this.status == null || this.status.isBlank()) this.status = "PENDENTE";
    }

    public Long getId() { return id; }
    public String getTipoAcao() { return tipoAcao; }
    public void setTipoAcao(String tipoAcao) { this.tipoAcao = tipoAcao; }
    public Long getAlvoId() { return alvoId; }
    public void setAlvoId(Long alvoId) { this.alvoId = alvoId; }
    public String getAlvoResumo() { return alvoResumo; }
    public void setAlvoResumo(String alvoResumo) { this.alvoResumo = alvoResumo; }
    public String getDadosJson() { return dadosJson; }
    public void setDadosJson(String dadosJson) { this.dadosJson = dadosJson; }
    public String getMotivo() { return motivo; }
    public void setMotivo(String motivo) { this.motivo = motivo; }
    public Long getSolicitanteUsuarioId() { return solicitanteUsuarioId; }
    public void setSolicitanteUsuarioId(Long solicitanteUsuarioId) { this.solicitanteUsuarioId = solicitanteUsuarioId; }
    public String getSolicitanteNome() { return solicitanteNome; }
    public void setSolicitanteNome(String solicitanteNome) { this.solicitanteNome = solicitanteNome; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getRespostaMaster() { return respostaMaster; }
    public void setRespostaMaster(String respostaMaster) { this.respostaMaster = respostaMaster; }
    public LocalDateTime getCriadoEm() { return criadoEm; }
    public LocalDateTime getResolvidoEm() { return resolvidoEm; }
    public void setResolvidoEm(LocalDateTime resolvidoEm) { this.resolvidoEm = resolvidoEm; }

    public Long getDecididoPorUsuarioId() { return decididoPorUsuarioId; }
    public void setDecididoPorUsuarioId(Long decididoPorUsuarioId) { this.decididoPorUsuarioId = decididoPorUsuarioId; }
}
