package com.vizin.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    private final MasterApprovalGuardInterceptor masterApprovalGuardInterceptor;

    public WebMvcConfig(MasterApprovalGuardInterceptor masterApprovalGuardInterceptor) {
        this.masterApprovalGuardInterceptor = masterApprovalGuardInterceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(masterApprovalGuardInterceptor)
                .addPathPatterns("/api/servicos/*");
    }
}
