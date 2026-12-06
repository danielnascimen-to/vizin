package com.vizin.service;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CursoServiceNormalizationTest {

    @Test
    void deveAdicionarHttpsAutomaticamenteQuandoSemProtocolo() {
        assertThat(CursoService.normalizarLinkAcesso("sebrae.com.br/cursos"))
                .isEqualTo("https://sebrae.com.br/cursos");
        assertThat(CursoService.normalizarLinkAcesso("  ///gov.br/mei  "))
                .isEqualTo("https://gov.br/mei");
    }

    @Test
    void devePreservarProtocolosHttpEHttps() {
        assertThat(CursoService.normalizarLinkAcesso("https://vizin.org/curso"))
                .isEqualTo("https://vizin.org/curso");
        assertThat(CursoService.normalizarLinkAcesso("http://exemplo.com/trilha"))
                .isEqualTo("http://exemplo.com/trilha");
    }

    @Test
    void deveBloquearEsquemasPerigososEEspacos() {
        assertThatThrownBy(() -> CursoService.normalizarLinkAcesso("javascript:alert(1)"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> CursoService.normalizarLinkAcesso("data:text/html,abc"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> CursoService.normalizarLinkAcesso("https://site com espaco.com"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> CursoService.normalizarLinkAcesso("   "))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
