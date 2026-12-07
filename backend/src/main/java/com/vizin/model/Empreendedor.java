package com.vizin.model;

import com.vizin.enums.StatusModeracao;
import com.vizin.enums.TipoAtendimento;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "empreendedores")
public class Empreendedor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(name = "nome_negocio", nullable = false, length = 120)
    private String nomeNegocio;

    @Column(name = "ramo_atuacao", nullable = false, length = 80)
    private String ramoAtuacao;

    @Column(nullable = false, length = 20)
    private String telefone;

    @Column(nullable = false, length = 120)
    private String email;

    @Column(nullable = false, length = 120)
    private String localizacao;

    @Column(name = "endereco_completo", length = 220)
    private String enderecoCompleto;

    @Column(name = "exibir_endereco_completo", nullable = false)
    private boolean exibirEnderecoCompleto = false;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_atendimento", nullable = false, length = 20)
    private TipoAtendimento tipoAtendimento = TipoAtendimento.PRESENCIAL;

    @Column(length = 60)
    private String instagram;

    @Column(name = "site_portfolio", length = 255)
    private String sitePortfolio;

    @Column(name = "imagem_url", columnDefinition = "MEDIUMTEXT")
    private String imagemUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusModeracao status = StatusModeracao.PENDENTE;

    @Column(name = "motivo_rejeicao", length = 255)
    private String motivoRejeicao;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    @Column(name = "criado_em", updatable = false)
    private LocalDateTime criadoEm;

    public Empreendedor() {
    }

    @PrePersist
    protected void onCreate() {
        if (this.criadoEm == null) {
            this.criadoEm = LocalDateTime.now();
        }
        if (this.status == null) {
            this.status = StatusModeracao.PENDENTE;
        }
        if (this.tipoAtendimento == null) {
            this.tipoAtendimento = TipoAtendimento.PRESENCIAL;
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getNomeNegocio() { return nomeNegocio; }
    public void setNomeNegocio(String nomeNegocio) { this.nomeNegocio = nomeNegocio; }
    public String getRamoAtuacao() { return ramoAtuacao; }
    public void setRamoAtuacao(String ramoAtuacao) { this.ramoAtuacao = ramoAtuacao; }
    public String getTelefone() { return telefone; }
    public void setTelefone(String telefone) { this.telefone = telefone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getLocalizacao() { return localizacao; }
    public void setLocalizacao(String localizacao) { this.localizacao = localizacao; }
    public String getEnderecoCompleto() { return enderecoCompleto; }
    public void setEnderecoCompleto(String enderecoCompleto) { this.enderecoCompleto = enderecoCompleto; }
    public boolean isExibirEnderecoCompleto() { return exibirEnderecoCompleto; }
    public void setExibirEnderecoCompleto(boolean exibirEnderecoCompleto) { this.exibirEnderecoCompleto = exibirEnderecoCompleto; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public TipoAtendimento getTipoAtendimento() { return tipoAtendimento; }
    public void setTipoAtendimento(TipoAtendimento tipoAtendimento) { this.tipoAtendimento = tipoAtendimento; }
    public String getInstagram() { return instagram; }
    public void setInstagram(String instagram) { this.instagram = instagram; }
    public String getSitePortfolio() { return sitePortfolio; }
    public void setSitePortfolio(String sitePortfolio) { this.sitePortfolio = sitePortfolio; }
    public String getImagemUrl() { return imagemUrl; }
    public void setImagemUrl(String imagemUrl) { this.imagemUrl = imagemUrl; }
    public StatusModeracao getStatus() { return status; }
    public void setStatus(StatusModeracao status) { this.status = status; }
    public String getMotivoRejeicao() { return motivoRejeicao; }
    public void setMotivoRejeicao(String motivoRejeicao) { this.motivoRejeicao = motivoRejeicao; }
    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }
    public LocalDateTime getCriadoEm() { return criadoEm; }
    public void setCriadoEm(LocalDateTime criadoEm) { this.criadoEm = criadoEm; }
}
