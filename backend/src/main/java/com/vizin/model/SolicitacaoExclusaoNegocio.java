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
@Table(name = "solicitacoes_exclusao_negocio")
public class SolicitacaoExclusaoNegocio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "empreendedor_id")
    private Long empreendedorId;

    @Column(name = "nome_negocio_snapshot", nullable = false, length = 120)
    private String nomeNegocioSnapshot;

    @Column(name = "ramo_atuacao_snapshot", nullable = false, length = 80)
    private String ramoAtuacaoSnapshot;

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

    public SolicitacaoExclusaoNegocio() {
    }

    @PrePersist
    protected void onCreate() {
        if (this.criadoEm == null) this.criadoEm = LocalDateTime.now();
        if (this.status == null || this.status.isBlank()) this.status = "PENDENTE";
    }

    public Long getId() { return id; }
    public Long getEmpreendedorId() { return empreendedorId; }
    public void setEmpreendedorId(Long empreendedorId) { this.empreendedorId = empreendedorId; }
    public String getNomeNegocioSnapshot() { return nomeNegocioSnapshot; }
    public void setNomeNegocioSnapshot(String nomeNegocioSnapshot) { this.nomeNegocioSnapshot = nomeNegocioSnapshot; }
    public String getRamoAtuacaoSnapshot() { return ramoAtuacaoSnapshot; }
    public void setRamoAtuacaoSnapshot(String ramoAtuacaoSnapshot) { this.ramoAtuacaoSnapshot = ramoAtuacaoSnapshot; }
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
