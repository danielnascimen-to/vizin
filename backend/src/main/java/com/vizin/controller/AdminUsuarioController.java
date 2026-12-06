package com.vizin.controller;

import com.vizin.dto.AlterarRoleUsuarioRequest;
import com.vizin.dto.PaginaResponse;
import com.vizin.dto.UsuarioAdminResponse;
import com.vizin.model.Role;
import com.vizin.service.UsuarioAdminService;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/usuarios")
public class AdminUsuarioController {

    private final UsuarioAdminService service;

    public AdminUsuarioController(UsuarioAdminService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<PaginaResponse<UsuarioAdminResponse>> listar(
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) String busca,
            @ParameterObject Pageable pageable
    ) {
        return ResponseEntity.ok(service.listarParaAdmin(role, busca, pageable));
    }

    @PatchMapping("/{id}/role")
    public ResponseEntity<UsuarioAdminResponse> alterarRole(
            @PathVariable Long id,
            @Valid @RequestBody AlterarRoleUsuarioRequest request
    ) {
        return ResponseEntity.ok(service.alterarRole(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        service.excluirUsuarioDireto(id);
        return ResponseEntity.noContent().build();
    }
}
