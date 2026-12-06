package com.vizin.controller;

import com.vizin.dto.DecisaoMasterRequest;
import com.vizin.dto.SolicitarCriarCursoRequest;
import com.vizin.dto.SolicitacaoMasterResponse;
import com.vizin.dto.SolicitacaoMotivoRequest;
import com.vizin.service.SolicitacaoMasterService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/solicitacoes-master")
public class SolicitacaoMasterController {

    private final SolicitacaoMasterService service;

    public SolicitacaoMasterController(SolicitacaoMasterService service) {
        this.service = service;
    }

    @PostMapping("/cursos")
    public ResponseEntity<SolicitacaoMasterResponse> solicitarCriarCurso(
            @Valid @RequestBody SolicitarCriarCursoRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.solicitarCriarCurso(request));
    }

    @PostMapping("/cursos/{cursoId}/exclusao")
    public ResponseEntity<SolicitacaoMasterResponse> solicitarExcluirCurso(
            @PathVariable("cursoId") Long cursoId,
            @Valid @RequestBody(required = false) SolicitacaoMotivoRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.solicitarExcluirCurso(cursoId, request));
    }

    @PostMapping("/usuarios/{usuarioId}/exclusao")
    public ResponseEntity<SolicitacaoMasterResponse> solicitarExcluirUsuario(
            @PathVariable("usuarioId") Long usuarioId,
            @Valid @RequestBody(required = false) SolicitacaoMotivoRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.solicitarExcluirUsuarioComum(usuarioId, request));
    }

    @PostMapping("/empreendedores/{empreendedorId}/exclusao")
    public ResponseEntity<SolicitacaoMasterResponse> solicitarExcluirEmpreendedor(
            @PathVariable("empreendedorId") Long empreendedorId,
            @Valid @RequestBody(required = false) SolicitacaoMotivoRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.solicitarExcluirEmpreendedor(empreendedorId, request));
    }

    @PostMapping("/servicos/{servicoId}/exclusao")
    public ResponseEntity<SolicitacaoMasterResponse> solicitarExcluirServico(
            @PathVariable("servicoId") Long servicoId,
            @Valid @RequestBody(required = false) SolicitacaoMotivoRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.solicitarExcluirServico(servicoId, request));
    }

    @GetMapping
    public ResponseEntity<List<SolicitacaoMasterResponse>> listar(
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "tipoAcao", required = false) String tipoAcao,
            @RequestParam(value = "busca", required = false) String busca
    ) {
        return ResponseEntity.ok(service.listar(status, tipoAcao, busca));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<SolicitacaoMasterResponse> decidir(
            @PathVariable("id") Long id,
            @Valid @RequestBody DecisaoMasterRequest request
    ) {
        return ResponseEntity.ok(service.decidir(id, request));
    }
}
