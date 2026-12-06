package com.vizin.controller;

import com.vizin.dto.DecisaoExclusaoNegocioRequest;
import com.vizin.dto.SolicitacaoExclusaoNegocioRequest;
import com.vizin.dto.SolicitacaoExclusaoNegocioResponse;
import com.vizin.service.ExclusaoNegocioService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class ExclusaoNegocioController {

    private final ExclusaoNegocioService service;

    public ExclusaoNegocioController(ExclusaoNegocioService service) {
        this.service = service;
    }

    @PostMapping("/api/empreendedores/{id}/solicitar-exclusao")
    public ResponseEntity<SolicitacaoExclusaoNegocioResponse> solicitar(
            @PathVariable("id") Long id,
            @Valid @RequestBody SolicitacaoExclusaoNegocioRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.solicitar(id, request));
    }

    @GetMapping("/api/empreendedores/meus/exclusoes")
    public ResponseEntity<List<SolicitacaoExclusaoNegocioResponse>> listarMinhas() {
        return ResponseEntity.ok(service.listarMinhas());
    }

    @GetMapping("/api/admin/empreendedores/exclusoes")
    public ResponseEntity<List<SolicitacaoExclusaoNegocioResponse>> listarAdmin(
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "busca", required = false) String busca
    ) {
        return ResponseEntity.ok(service.listarParaAdmin(status, busca));
    }

    @PatchMapping("/api/admin/empreendedores/exclusoes/{id}")
    public ResponseEntity<SolicitacaoExclusaoNegocioResponse> decidirAdmin(
            @PathVariable("id") Long id,
            @Valid @RequestBody DecisaoExclusaoNegocioRequest request
    ) {
        return ResponseEntity.ok(service.decidirAdmin(id, request));
    }
}
