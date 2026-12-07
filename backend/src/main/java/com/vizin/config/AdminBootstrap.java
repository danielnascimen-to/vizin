package com.vizin.config;

import com.vizin.model.Role;
import com.vizin.model.Usuario;
import com.vizin.repository.RefreshTokenRepository;
import com.vizin.repository.UsuarioRepository;
import com.vizin.util.PasswordPolicy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Optional;

@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UsuarioRepository usuarioRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.nome:Administrador Vizin}")
    private String adminNome;

    @Value("${app.admin.email:}")
    private String adminEmail;

    @Value("${app.admin.password:}")
    private String adminPassword;

    @Value("${app.admin.data-nascimento:1990-01-01}")
    private String adminDataNascimento;

    public AdminBootstrap(
            UsuarioRepository usuarioRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.usuarioRepository = usuarioRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (adminEmail == null || adminEmail.isBlank()) {
            log.info("ADMIN_EMAIL não configurado. Pulando bootstrap de administrador principal.");
            return;
        }

        String emailNormalizado = adminEmail.trim().toLowerCase();
        Optional<Usuario> existenteOpt = usuarioRepository.findByEmailIgnoreCase(emailNormalizado);

        if (existenteOpt.isPresent()) {
            Usuario existente = existenteOpt.get();

            if (existente.getRole() == Role.ROLE_ADMIN) {
                if (!existente.isAdminPrincipal() && !usuarioRepository.existsByAdminPrincipalTrue()) {
                    existente.setAdminPrincipal(true);
                    usuarioRepository.save(existente);
                    log.info("Flag admin_principal vinculada ao administrador existente {}.", emailNormalizado);
                } else {
                    log.info("Administrador principal {} já existente; senha preservada.", emailNormalizado);
                }
                return;
            }

            if (usuarioRepository.existsByAdminPrincipalTrue()) {
                log.warn("Já existe um administrador principal definido no banco; promoção automática ignorada para {}.", emailNormalizado);
                return;
            }

            if (adminPassword == null || adminPassword.isBlank()) {
                log.warn("ADMIN_PASSWORD não informado; pulando promoção da conta existente {}.", emailNormalizado);
                return;
            }

            PasswordPolicy.validar(adminPassword);
            existente.setSenhaHash(passwordEncoder.encode(adminPassword));
            existente.setRole(Role.ROLE_ADMIN);
            existente.setAdminPrincipal(true);
            existente.setAtivo(true);
            existente.incrementarTokenVersion();
            usuarioRepository.save(existente);
            refreshTokenRepository.revogarTodosPorUsuarioId(existente.getId());
            log.info("Conta {} promovida a administrador principal com sessões anteriores revogadas.", emailNormalizado);
            return;
        }

        if (usuarioRepository.existsByAdminPrincipalTrue()) {
            log.info("Administrador principal já definido no banco. Ignorando criação duplicada para {}.", emailNormalizado);
            return;
        }

        if (adminPassword == null || adminPassword.isBlank()) {
            log.info("ADMIN_PASSWORD não configurado. Pulando criação inicial do administrador.");
            return;
        }

        PasswordPolicy.validar(adminPassword);

        Usuario admin = new Usuario();
        admin.setNome(adminNome.trim());
        admin.setEmail(emailNormalizado);
        admin.setDataNascimento(LocalDate.parse(adminDataNascimento.trim()));
        admin.setSenhaHash(passwordEncoder.encode(adminPassword));
        admin.setRole(Role.ROLE_ADMIN);
        admin.setAdminPrincipal(true);
        admin.setAtivo(true);
        admin.setTokenVersion(1);

        try {
            usuarioRepository.save(admin);
            log.info("Conta inicial de administrador principal criada para {}.", emailNormalizado);
        } catch (DataIntegrityViolationException ex) {
            log.info("Administrador principal já criado concorrentemente por outra instância.");
        }
    }
}
