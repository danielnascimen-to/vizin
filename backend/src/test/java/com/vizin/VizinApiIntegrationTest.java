package com.vizin;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class VizinApiIntegrationTest {

    @Container
    static MySQLContainer<?> mysql = new MySQLContainer<>("mysql:8.0")
            .withDatabaseName("vizin_test")
            .withUsername("vizin_test")
            .withPassword("vizin_test_pass");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () ->
                mysql.getJdbcUrl() + "?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC");
        registry.add("spring.datasource.username", mysql::getUsername);
        registry.add("spring.datasource.password", mysql::getPassword);
        registry.add("spring.flyway.enabled", () -> "true");
        registry.add("app.jwt.secret", () -> "chave-integracao-vizin-testcontainers-min-32-chars");
        registry.add("app.jwt.expiration-ms", () -> "900000");
        registry.add("app.jwt.refresh-expiration-ms", () -> "604800000");
        registry.add("app.admin.nome", () -> "Master Integracao");
        registry.add("app.admin.email", () -> "master@vizin.org");
        registry.add("app.admin.password", () -> "MasterForte@123");
        registry.add("app.rate-limit.auth-per-minute", () -> "1000");
        registry.add("app.rate-limit.api-per-minute", () -> "1000");
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void deveResponderHealthEPublicosEBloquearRotasPrivadas() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/empreendedores"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());

        mockMvc.perform(get("/api/cursos"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveRotacionarRefreshTokenERevogarSessaoAoDetectarReuso() throws Exception {
        JsonNode reg = registrarUsuario("Ana Teste", "ana.refresh@exemplo.com", "SenhaForte@123");
        String accessInicial = reg.get("accessToken").asText();
        String refreshInicial = reg.get("refreshToken").asText();

        assertThat(accessInicial).isNotBlank();
        assertThat(refreshInicial).isNotBlank();

        // Rota autenticada funciona com access token
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + accessInicial))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("ana.refresh@exemplo.com"));

        // Rotação válida emite novo par
        MvcResult refreshRes = mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", refreshInicial))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode rotacionado = objectMapper.readTree(refreshRes.getResponse().getContentAsString());
        String novoAccess = rotacionado.get("accessToken").asText();
        String novoRefresh = rotacionado.get("refreshToken").asText();
        assertThat(novoRefresh).isNotEqualTo(refreshInicial);

        // Reuso do refresh antigo dispara revogação geral (incrementa token_version)
        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", refreshInicial))))
                .andExpect(status().isUnauthorized());

        // Access token rotacionado cai imediatamente
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + novoAccess))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveAplicarGovernancaMasterERevogacaoImediataAoPromoverAdmin() throws Exception {
        // 1. Login do Admin Master criado no boot
        JsonNode masterLogin = logar("master@vizin.org", "MasterForte@123");
        String masterToken = masterLogin.get("accessToken").asText();
        assertThat(masterLogin.get("usuario").get("adminPrincipal").asBoolean()).isTrue();

        // 2. Cadastro de conta elegível @vizin.org
        JsonNode modReg = registrarUsuario("Moderador Local", "mod.it@vizin.org", "SenhaForte@123");
        long modId = modReg.get("usuario").get("id").asLong();
        String modTokenAntigo = modReg.get("accessToken").asText();

        // 3. Master promove para ROLE_ADMIN -> token antigo do moderador deve ser revogado na hora
        mockMvc.perform(patch("/api/admin/usuarios/" + modId + "/role")
                        .header("Authorization", "Bearer " + masterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ROLE_ADMIN"));

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + modTokenAntigo))
                .andExpect(status().isUnauthorized());

        // 4. Novo login do Admin comum: não pode criar curso direto, mas pode solicitar ao Master
        String modTokenNovo = logar("mod.it@vizin.org", "SenhaForte@123").get("accessToken").asText();

        Map<String, Object> cursoPayload = Map.of(
                "titulo", "Gestão de Bairro na Prática",
                "descricao", "Curso prático para microempreendedores de Niterói.",
                "instrutor", "Equipe Vizin",
                "cargaHoraria", 6,
                "categoria", "Gestão",
                "linkAcesso", "sebrae.com.br/vizin-gestao"
        );

        mockMvc.perform(post("/api/cursos")
                        .header("Authorization", "Bearer " + modTokenNovo)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(cursoPayload)))
                .andExpect(status().isForbidden());

        MvcResult solRes = mockMvc.perform(post("/api/admin/solicitacoes-master/cursos")
                        .header("Authorization", "Bearer " + modTokenNovo)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(cursoPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDENTE"))
                .andReturn();

        long solId = objectMapper.readTree(solRes.getResponse().getContentAsString()).get("id").asLong();

        // 5. Master aprova a solicitação -> curso é criado com https:// automático
        mockMvc.perform(patch("/api/admin/solicitacoes-master/" + solId)
                        .header("Authorization", "Bearer " + masterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "APROVADA"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APROVADA"));

        mockMvc.perform(get("/api/cursos")
                        .param("busca", "Gestão de Bairro na Prática")
                        .header("Authorization", "Bearer " + modTokenNovo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].linkAcesso").value("https://sebrae.com.br/vizin-gestao"));
    }

    @Test
    void devePermitirMesmoEmailEmMultiplosNegociosDoMesmoUsuarioEAdicionarHttps() throws Exception {
        String token = registrarUsuario("Carlos Multi", "carlos.multi@exemplo.com", "SenhaForte@123")
                .get("accessToken").asText();

        Map<String, Object> negocio1 = Map.of(
                "nome", "Carlos Multi",
                "nomeNegocio", "Café Icaraí",
                "ramoAtuacao", "Gastronomia",
                "telefone", "(21) 99999-1111",
                "email", "contato@carlosmulti.com",
                "localizacao", "Icaraí - Niterói/RJ",
                "tipoAtendimento", "PRESENCIAL",
                "sitePortfolio", "cafeicarai.com.br"
        );

        Map<String, Object> negocio2 = Map.of(
                "nome", "Carlos Multi",
                "nomeNegocio", "Doceria Fonseca",
                "ramoAtuacao", "Gastronomia",
                "telefone", "(21) 99999-1111",
                "email", "contato@carlosmulti.com",
                "localizacao", "Fonseca - Niterói/RJ",
                "tipoAtendimento", "HIBRIDO",
                "sitePortfolio", "doceriafonseca.com.br"
        );

        mockMvc.perform(post("/api/empreendedores")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(negocio1)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sitePortfolio").value("https://cafeicarai.com.br"));

        mockMvc.perform(post("/api/empreendedores")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(negocio2)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sitePortfolio").value("https://doceriafonseca.com.br"));
    }


    @Test
    void deveBloquearAdminComumDeRejeitarNegocioAprovadoEValidarHardeningV18() throws Exception {
        String masterToken = logar("master@vizin.org", "MasterForte@123").get("accessToken").asText();

        // Cria e promove admin comum
        JsonNode secReg = registrarUsuario("Admin Secundario", "sec.v18@vizin.org", "SenhaForte@123");
        long secId = secReg.get("usuario").get("id").asLong();
        mockMvc.perform(patch("/api/admin/usuarios/" + secId + "/role")
                        .header("Authorization", "Bearer " + masterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "ROLE_ADMIN"))))
                .andExpect(status().isOk());
        String secToken = logar("sec.v18@vizin.org", "SenhaForte@123").get("accessToken").asText();

        // Empreendedor cadastra negócio e Admin comum aprova
        JsonNode donoReg = registrarUsuario("Dono V18", "dono.v18@exemplo.com", "SenhaForte@123");
        String donoToken = donoReg.get("accessToken").asText();
        MvcResult empRes = mockMvc.perform(post("/api/empreendedores")
                        .header("Authorization", "Bearer " + donoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "nome", "Dono V18",
                                "nomeNegocio", "Padaria Aprovada V18",
                                "ramoAtuacao", "Gastronomia",
                                "telefone", "(21) 99999-2222",
                                "email", "padaria.v18@exemplo.com",
                                "localizacao", "Icaraí - Niterói/RJ",
                                "tipoAtendimento", "PRESENCIAL"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long empId = objectMapper.readTree(empRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/admin/empreendedores/" + empId + "/status")
                        .header("Authorization", "Bearer " + secToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "APROVADO"))))
                .andExpect(status().isOk());

        // Bug corrigido: Admin comum NÃO pode rejeitar negócio já APROVADO
        mockMvc.perform(patch("/api/admin/empreendedores/" + empId + "/status")
                        .header("Authorization", "Bearer " + secToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "REJEITADO",
                                "motivoRejeicao", "Tentativa indevida"
                        ))))
                .andExpect(status().isForbidden());

        // M5 + M14: senha atual incorreta e senha fraca no perfil retornam 400 (não 401)
        mockMvc.perform(put("/api/auth/me/perfil")
                        .header("Authorization", "Bearer " + donoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "nome", "Dono V18",
                                "dataNascimento", "1995-05-10",
                                "senhaAtual", "Errada@999",
                                "novaSenha", "NovaForte@123"
                        ))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/auth/me/perfil")
                        .header("Authorization", "Bearer " + donoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "nome", "Dono V18",
                                "dataNascimento", "1995-05-10",
                                "senhaAtual", "SenhaForte@123",
                                "novaSenha", "123456"
                        ))))
                .andExpect(status().isBadRequest());

        // M6: Admin secundário limpar suas notificações não apaga as do Master
        mockMvc.perform(delete("/api/notificacoes")
                        .header("Authorization", "Bearer " + secToken))
                .andExpect(status().isNoContent());

        MvcResult masterNotifs = mockMvc.perform(get("/api/notificacoes")
                        .header("Authorization", "Bearer " + masterToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(objectMapper.readTree(masterNotifs.getResponse().getContentAsString()).size()).isGreaterThan(0);

        // M2: Excluir conta e recadastrar o mesmo e-mail -> token antigo continua 401 por divergência de uid
        JsonNode vitimaReg = registrarUsuario("Vitima M2", "reuso.email@exemplo.com", "SenhaForte@123");
        long vitimaId = vitimaReg.get("usuario").get("id").asLong();
        String tokenAntigo = vitimaReg.get("accessToken").asText();

        mockMvc.perform(delete("/api/admin/usuarios/" + vitimaId)
                        .header("Authorization", "Bearer " + masterToken))
                .andExpect(status().isNoContent());

        registrarUsuario("Novo Dono Email", "reuso.email@exemplo.com", "SenhaForte@123");

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + tokenAntigo))
                .andExpect(status().isUnauthorized());
    }


    @Test
    void deveRespeitarPrivacidadeDeEnderecoEDarBaixaAutomaticaEmNotificacao() throws Exception {
        String masterToken = logar("master@vizin.org", "MasterForte@123").get("accessToken").asText();
        String donoToken = registrarUsuario("Dono Mapa V19", "dono.v19@exemplo.com", "SenhaForte@123")
                .get("accessToken").asText();

        // 1. Negócio com endereço privado (exibirEnderecoCompleto = false)
        MvcResult privadoRes = mockMvc.perform(post("/api/empreendedores")
                        .header("Authorization", "Bearer " + donoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("nome", "Dono Mapa V19"),
                                Map.entry("nomeNegocio", "Ateliê Privado V19"),
                                Map.entry("ramoAtuacao", "Artesanato"),
                                Map.entry("telefone", "(21) 99888-1111"),
                                Map.entry("email", "privado.v19@exemplo.com"),
                                Map.entry("localizacao", "Icaraí - Niterói/RJ"),
                                Map.entry("tipoAtendimento", "DOMICILIO"),
                                Map.entry("enderecoCompleto", "Rua Privada, 100 - Apt 202"),
                                Map.entry("exibirEnderecoCompleto", false),
                                Map.entry("latitude", -22.9056),
                                Map.entry("longitude", -43.1095)
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long privadoId = objectMapper.readTree(privadoRes.getResponse().getContentAsString()).get("id").asLong();

        // Modera o negócio -> notificação do Master para este negócio deve ser marcada como lida automaticamente
        mockMvc.perform(patch("/api/admin/empreendedores/" + privadoId + "/status")
                        .header("Authorization", "Bearer " + masterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "APROVADO"))))
                .andExpect(status().isOk());

        MvcResult notifsMaster = mockMvc.perform(get("/api/notificacoes")
                        .header("Authorization", "Bearer " + masterToken))
                .andExpect(status().isOk())
                .andReturn();
        for (JsonNode n : objectMapper.readTree(notifsMaster.getResponse().getContentAsString())) {
            if ("moderacao".equals(n.path("targetTab").asText())
                    && "empreendedores".equals(n.path("targetSecao").asText())
                    && n.path("referenciaId").asLong() == privadoId) {
                assertThat(n.path("lida").asBoolean()).isTrue();
            }
        }

        // Consulta pública (sem token) e consulta autenticada do próprio dono NÃO devem reter endereço/coordenadas quando exibirEnderecoCompleto = false
        mockMvc.perform(get("/api/empreendedores/" + privadoId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exibirEnderecoCompleto").value(false))
                .andExpect(jsonPath("$.enderecoCompleto").doesNotExist())
                .andExpect(jsonPath("$.latitude").doesNotExist())
                .andExpect(jsonPath("$.longitude").doesNotExist());

        mockMvc.perform(get("/api/empreendedores/" + privadoId)
                        .header("Authorization", "Bearer " + donoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exibirEnderecoCompleto").value(false))
                .andExpect(jsonPath("$.enderecoCompleto").doesNotExist())
                .andExpect(jsonPath("$.latitude").doesNotExist())
                .andExpect(jsonPath("$.longitude").doesNotExist());

        // 2. Negócio com endereço público (exibirEnderecoCompleto = true)
        MvcResult publicoRes = mockMvc.perform(post("/api/empreendedores")
                        .header("Authorization", "Bearer " + donoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("nome", "Dono Mapa V19"),
                                Map.entry("nomeNegocio", "Loja Aberta V19"),
                                Map.entry("ramoAtuacao", "Comércio"),
                                Map.entry("telefone", "(21) 99888-2222"),
                                Map.entry("email", "privado.v19@exemplo.com"),
                                Map.entry("localizacao", "Icaraí - Niterói/RJ"),
                                Map.entry("tipoAtendimento", "PRESENCIAL"),
                                Map.entry("enderecoCompleto", "Rua Moreira César, 250"),
                                Map.entry("exibirEnderecoCompleto", true),
                                Map.entry("latitude", -22.9061),
                                Map.entry("longitude", -43.1098)
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long publicoId = objectMapper.readTree(publicoRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/admin/empreendedores/" + publicoId + "/status")
                        .header("Authorization", "Bearer " + masterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "APROVADO"))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/empreendedores/" + publicoId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exibirEnderecoCompleto").value(true))
                .andExpect(jsonPath("$.enderecoCompleto").value("Rua Moreira César, 250"))
                .andExpect(jsonPath("$.latitude").value(-22.9061))
                .andExpect(jsonPath("$.longitude").value(-43.1098));

        // 3. Ao alternar negócio público para "Apenas bairro", backend apaga endereço e coordenadas
        mockMvc.perform(put("/api/empreendedores/" + publicoId)
                        .header("Authorization", "Bearer " + donoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("nome", "Dono Mapa V19"),
                                Map.entry("nomeNegocio", "Loja Aberta V19"),
                                Map.entry("ramoAtuacao", "Comércio"),
                                Map.entry("telefone", "(21) 99888-2222"),
                                Map.entry("email", "privado.v19@exemplo.com"),
                                Map.entry("localizacao", "Icaraí - Niterói/RJ"),
                                Map.entry("tipoAtendimento", "PRESENCIAL"),
                                Map.entry("enderecoCompleto", "Rua Moreira César, 250"),
                                Map.entry("exibirEnderecoCompleto", false),
                                Map.entry("latitude", -22.9061),
                                Map.entry("longitude", -43.1098)
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exibirEnderecoCompleto").value(false))
                .andExpect(jsonPath("$.enderecoCompleto").doesNotExist())
                .andExpect(jsonPath("$.latitude").doesNotExist())
                .andExpect(jsonPath("$.longitude").doesNotExist());
    }

    @Test
    void deveValidarCoordenadasDentroDaRegiaoDeNiteroiEGrandeRio() throws Exception {
        String donoToken = registrarUsuario("Dono Geo", "dono.geo@exemplo.com", "SenhaForte@123")
                .get("accessToken").asText();

        // Coordenadas fora da região de Niterói/Grande Rio (ex: São Paulo) -> 400
        mockMvc.perform(post("/api/empreendedores")
                        .header("Authorization", "Bearer " + donoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("nome", "Dono Geo"),
                                Map.entry("nomeNegocio", "Loja Fora da Região"),
                                Map.entry("ramoAtuacao", "Comércio"),
                                Map.entry("telefone", "(21) 99888-3333"),
                                Map.entry("email", "geo.fora@exemplo.com"),
                                Map.entry("localizacao", "Icaraí - Niterói/RJ"),
                                Map.entry("tipoAtendimento", "PRESENCIAL"),
                                Map.entry("enderecoCompleto", "Av. Paulista, 1000"),
                                Map.entry("exibirEnderecoCompleto", true),
                                Map.entry("latitude", -23.5614),
                                Map.entry("longitude", -46.6559)
                        ))))
                .andExpect(status().isBadRequest());

        // Par de coordenadas incompleto (apenas latitude) -> 400
        mockMvc.perform(post("/api/empreendedores")
                        .header("Authorization", "Bearer " + donoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("nome", "Dono Geo"),
                                Map.entry("nomeNegocio", "Loja Sem Longitude"),
                                Map.entry("ramoAtuacao", "Comércio"),
                                Map.entry("telefone", "(21) 99888-3333"),
                                Map.entry("email", "geo.incompleto@exemplo.com"),
                                Map.entry("localizacao", "Icaraí - Niterói/RJ"),
                                Map.entry("tipoAtendimento", "PRESENCIAL"),
                                Map.entry("enderecoCompleto", "Rua Moreira César, 100"),
                                Map.entry("exibirEnderecoCompleto", true),
                                Map.entry("latitude", -22.9061)
                        ))))
                .andExpect(status().isBadRequest());
    }


    @Test
    void deveBloquearAdminComumDeAlterarRolesEDevolver400E415Corretamente() throws Exception {
        String masterToken = logar("master@vizin.org", "MasterForte@123").get("accessToken").asText();

        JsonNode secReg = registrarUsuario("Admin Sec Role", "sec.role@vizin.org", "SenhaForte@123");
        long secId = secReg.get("usuario").get("id").asLong();
        mockMvc.perform(patch("/api/admin/usuarios/" + secId + "/role")
                        .header("Authorization", "Bearer " + masterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "ROLE_ADMIN"))))
                .andExpect(status().isOk());
        String secToken = logar("sec.role@vizin.org", "SenhaForte@123").get("accessToken").asText();

        JsonNode alvoReg = registrarUsuario("Alvo Equipe", "alvo.role@vizin.org", "SenhaForte@123");
        long alvoId = alvoReg.get("usuario").get("id").asLong();

        // Admin comum NÃO pode promover outra conta @vizin.org
        mockMvc.perform(patch("/api/admin/usuarios/" + alvoId + "/role")
                        .header("Authorization", "Bearer " + secToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "ROLE_ADMIN"))))
                .andExpect(status().isForbidden());

        // M14: parâmetro obrigatório ausente -> 400 (não 500)
        mockMvc.perform(get("/api/avaliacoes/resumos"))
                .andExpect(status().isBadRequest());

        // M14: Content-Type inválido -> 415 (não 500)
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.TEXT_PLAIN)
                        .content("texto puro"))
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void devePermitirPutDeCursoApenasParaAdminMaster() throws Exception {
        String masterToken = logar("master@vizin.org", "MasterForte@123").get("accessToken").asText();

        Map<String, Object> cursoInicial = Map.of(
                "titulo", "Precificação para Iniciantes",
                "descricao", "Como calcular custos e margem de lucro.",
                "instrutor", "Sebrae RJ",
                "cargaHoraria", 4,
                "categoria", "Finanças",
                "linkAcesso", "sebrae.com.br/precificacao"
        );

        MvcResult criadoRes = mockMvc.perform(post("/api/cursos")
                        .header("Authorization", "Bearer " + masterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(cursoInicial)))
                .andExpect(status().isCreated())
                .andReturn();
        long cursoId = objectMapper.readTree(criadoRes.getResponse().getContentAsString()).get("id").asLong();

        // Admin comum (@vizin.org promovido pelo Master)
        JsonNode adminComumReg = registrarUsuario("Admin Curso Put", "admin.curso.put@vizin.org", "SenhaForte@123");
        long adminComumId = adminComumReg.get("usuario").get("id").asLong();
        mockMvc.perform(patch("/api/admin/usuarios/" + adminComumId + "/role")
                        .header("Authorization", "Bearer " + masterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "ROLE_ADMIN"))))
                .andExpect(status().isOk());
        String adminComumToken = logar("admin.curso.put@vizin.org", "SenhaForte@123").get("accessToken").asText();

        // Usuário comum
        String userToken = registrarUsuario("Usuario Curso Put", "user.curso.put@exemplo.com", "SenhaForte@123")
                .get("accessToken").asText();

        Map<String, Object> cursoAtualizado = Map.of(
                "titulo", "Precificação Avançada",
                "descricao", "Formação de preço, fluxo de caixa e margem real.",
                "instrutor", "Sebrae Niterói",
                "cargaHoraria", 8,
                "categoria", "Gestão Financeira",
                "linkAcesso", "sebrae.com.br/precificacao-avancada"
        );
        String payloadAtualizado = objectMapper.writeValueAsString(cursoAtualizado);

        // Anônimo -> 401
        mockMvc.perform(put("/api/cursos/" + cursoId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadAtualizado))
                .andExpect(status().isUnauthorized());

        // Usuário comum -> 403
        mockMvc.perform(put("/api/cursos/" + cursoId)
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadAtualizado))
                .andExpect(status().isForbidden());

        // Admin comum -> 403
        mockMvc.perform(put("/api/cursos/" + cursoId)
                        .header("Authorization", "Bearer " + adminComumToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadAtualizado))
                .andExpect(status().isForbidden());

        // Admin Master -> 200 e campos atualizados
        mockMvc.perform(put("/api/cursos/" + cursoId)
                        .header("Authorization", "Bearer " + masterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadAtualizado))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(cursoId))
                .andExpect(jsonPath("$.titulo").value("Precificação Avançada"))
                .andExpect(jsonPath("$.descricao").value("Formação de preço, fluxo de caixa e margem real."))
                .andExpect(jsonPath("$.instrutor").value("Sebrae Niterói"))
                .andExpect(jsonPath("$.cargaHoraria").value(8))
                .andExpect(jsonPath("$.categoria").value("Gestão Financeira"))
                .andExpect(jsonPath("$.linkAcesso").value("https://sebrae.com.br/precificacao-avancada"));

        // Confirma persistência no banco
        mockMvc.perform(get("/api/cursos/" + cursoId)
                        .header("Authorization", "Bearer " + masterToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titulo").value("Precificação Avançada"))
                .andExpect(jsonPath("$.cargaHoraria").value(8));
    }

    @Test
    void devePermitirDonoExcluirNegocioPendenteOuRejeitadoEBloquearAprovadoOuTerceiro() throws Exception {
        String masterToken = logar("master@vizin.org", "MasterForte@123").get("accessToken").asText();
        String donoToken = registrarUsuario("Dono Exclusao", "dono.excl@exemplo.com", "SenhaForte@123")
                .get("accessToken").asText();
        String outroToken = registrarUsuario("Outro Usuario", "outro.excl@exemplo.com", "SenhaForte@123")
                .get("accessToken").asText();

        Map<String, Object> negocioBase = Map.of(
                "nome", "Dono Exclusao",
                "nomeNegocio", "Ateliê Ingá",
                "ramoAtuacao", "Moda e Costura",
                "telefone", "(21) 98888-1111",
                "email", "contato@atelieinga.com",
                "localizacao", "Ingá - Niterói/RJ",
                "tipoAtendimento", "PRESENCIAL"
        );

        // 1. Negócio PENDENTE: outro usuário recebe 403; dono exclui direto (204)
        MvcResult pendenteRes = mockMvc.perform(post("/api/empreendedores")
                        .header("Authorization", "Bearer " + donoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(negocioBase)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDENTE"))
                .andReturn();
        long pendenteId = objectMapper.readTree(pendenteRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(delete("/api/empreendedores/" + pendenteId)
                        .header("Authorization", "Bearer " + outroToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/empreendedores/" + pendenteId)
                        .header("Authorization", "Bearer " + donoToken))
                .andExpect(status().isNoContent());

        // 2. Negócio REJEITADO: dono também exclui direto (204)
        MvcResult rejeitadoRes = mockMvc.perform(post("/api/empreendedores")
                        .header("Authorization", "Bearer " + donoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(negocioBase)))
                .andExpect(status().isCreated())
                .andReturn();
        long rejeitadoId = objectMapper.readTree(rejeitadoRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/admin/empreendedores/" + rejeitadoId + "/status")
                        .header("Authorization", "Bearer " + masterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "REJEITADO",
                                "motivoRejeicao", "Faltam informações de contato."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJEITADO"));

        mockMvc.perform(delete("/api/empreendedores/" + rejeitadoId)
                        .header("Authorization", "Bearer " + donoToken))
                .andExpect(status().isNoContent());

        // 3. Negócio APROVADO: dono recebe 403 e outro usuário recebe 403; Master exclui direto (204)
        MvcResult aprovadoRes = mockMvc.perform(post("/api/empreendedores")
                        .header("Authorization", "Bearer " + donoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(negocioBase)))
                .andExpect(status().isCreated())
                .andReturn();
        long aprovadoId = objectMapper.readTree(aprovadoRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/admin/empreendedores/" + aprovadoId + "/status")
                        .header("Authorization", "Bearer " + masterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "APROVADO"))))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/empreendedores/" + aprovadoId)
                        .header("Authorization", "Bearer " + donoToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/empreendedores/" + aprovadoId)
                        .header("Authorization", "Bearer " + outroToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/empreendedores/" + aprovadoId)
                        .header("Authorization", "Bearer " + masterToken))
                .andExpect(status().isNoContent());
    }

    private JsonNode registrarUsuario(String nome, String email, String senha) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "nome", nome,
                                "email", email,
                                "senha", senha,
                                "dataNascimento", "1995-05-10"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString());
    }

    private JsonNode logar(String email, String senha) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "senha", senha
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString());
    }
}
