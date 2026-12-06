package com.vizin.controller;

import com.vizin.dto.AtualizarPerfilRequest;
import com.vizin.dto.DecisaoAlteracaoEmailRequest;
import com.vizin.dto.PerfilUsuarioResponse;
import com.vizin.dto.SolicitacaoAlteracaoEmailRequest;
import com.vizin.dto.SolicitacaoAlteracaoEmailResponse;
import com.vizin.service.PerfilUsuarioService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class PerfilUsuarioController {

    private final PerfilUsuarioService service;

    public PerfilUsuarioController(PerfilUsuarioService service) {
        this.service = service;
    }

    @GetMapping("/api/auth/me/perfil")
    public ResponseEntity<PerfilUsuarioResponse> obterPerfil() {
        return ResponseEntity.ok(service.obterMeuPerfil());
    }

    @PutMapping("/api/auth/me/perfil")
    public ResponseEntity<PerfilUsuarioResponse> atualizarPerfil(
            @Valid @RequestBody AtualizarPerfilRequest request
    ) {
        return ResponseEntity.ok(service.atualizarMeuPerfil(request));
    }

    @GetMapping("/api/auth/me/alteracoes-email")
    public ResponseEntity<List<SolicitacaoAlteracaoEmailResponse>> listarMinhasAlteracoesEmail() {
        return ResponseEntity.ok(service.listarMinhasSolicitacoesEmail());
    }

    @PostMapping("/api/auth/me/alteracoes-email")
    public ResponseEntity<SolicitacaoAlteracaoEmailResponse> solicitarAlteracaoEmail(
            @Valid @RequestBody SolicitacaoAlteracaoEmailRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.solicitarAlteracaoEmail(request));
    }

    @GetMapping("/api/admin/usuarios/alteracoes-email")
    public ResponseEntity<List<SolicitacaoAlteracaoEmailResponse>> listarAlteracoesEmailAdmin(
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "busca", required = false) String busca
    ) {
        return ResponseEntity.ok(service.listarSolicitacoesAdmin(status, busca));
    }

    @PatchMapping("/api/admin/usuarios/alteracoes-email/{id}")
    public ResponseEntity<SolicitacaoAlteracaoEmailResponse> decidirAlteracaoEmailAdmin(
            @PathVariable("id") Long id,
            @Valid @RequestBody DecisaoAlteracaoEmailRequest request
    ) {
        return ResponseEntity.ok(service.decidirSolicitacaoAdmin(id, request));
    }
}
