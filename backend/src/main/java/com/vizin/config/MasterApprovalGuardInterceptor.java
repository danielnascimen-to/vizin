package com.vizin.config;

import com.vizin.exception.AcessoNegadoException;
import com.vizin.model.Empreendedor;
import com.vizin.model.Servico;
import com.vizin.model.Usuario;
import com.vizin.repository.ServicoRepository;
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import com.vizin.service.UsuarioAdminService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class MasterApprovalGuardInterceptor implements HandlerInterceptor {

    private static final Pattern DELETE_SERVICO_PATTERN = Pattern.compile("^/api/servicos/(\\d+)/?$");

    private final ContextoAutenticacao contextoAutenticacao;
    private final UsuarioRepository usuarioRepository;
    private final ServicoRepository servicoRepository;
    private final UsuarioAdminService usuarioAdminService;

    public MasterApprovalGuardInterceptor(
            ContextoAutenticacao contextoAutenticacao,
            UsuarioRepository usuarioRepository,
            ServicoRepository servicoRepository,
            UsuarioAdminService usuarioAdminService
    ) {
        this.contextoAutenticacao = contextoAutenticacao;
        this.usuarioRepository = usuarioRepository;
        this.servicoRepository = servicoRepository;
        this.usuarioAdminService = usuarioAdminService;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (!HttpMethod.DELETE.matches(request.getMethod())) {
            return true;
        }

        Matcher matcher = DELETE_SERVICO_PATTERN.matcher(request.getRequestURI());
        if (!matcher.matches()) {
            return true;
        }

        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado().orElse(null);
        if (principal == null || !principal.isAdmin()) {
            return true;
        }

        Usuario usuario = usuarioRepository.findById(principal.getId()).orElse(null);
        if (usuarioAdminService.isAdminPrincipal(usuario)) {
            return true;
        }

        Long servicoId = Long.parseLong(matcher.group(1));
        Servico servico = servicoRepository.buscarPorIdComEmpreendedor(servicoId).orElse(null);
        if (servico == null) {
            return true;
        }

        Empreendedor emp = servico.getEmpreendedor();
        Long donoId = (emp != null && emp.getUsuario() != null) ? emp.getUsuario().getId() : null;
        if (donoId != null && donoId.equals(principal.getId())) {
            return true;
        }

        throw new AcessoNegadoException(
                "Apenas o administrador principal pode excluir serviços de outros empreendedores diretamente. Envie uma solicitação de aprovação."
        );
    }
}
