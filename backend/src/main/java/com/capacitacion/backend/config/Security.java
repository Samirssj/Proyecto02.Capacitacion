package com.capacitacion.backend.config;

import com.capacitacion.backend.repository.AccountRepo;
import com.capacitacion.backend.security.Sessions;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.web.cors.*;

@Configuration
public class Security {
    @Bean org.springframework.security.core.userdetails.UserDetailsService noPasswordLogin() {
        return username -> { throw new org.springframework.security.core.userdetails.UsernameNotFoundException("JWT"); };
    }

    @Bean BCryptPasswordEncoder encoder() { return new BCryptPasswordEncoder(12); }

    @Bean Sessions sessions(AccountRepo repo, @Value("${app.secret}") String secret, @Value("${app.secure}") boolean secure) {
        return new Sessions(repo, secret, secure);
    }

    @Bean FilterRegistrationBean<Sessions> registration(Sessions sessions) {
        var bean = new FilterRegistrationBean<>(sessions);
        bean.setEnabled(false);
        return bean;
    }

    @Bean SecurityFilterChain chain(HttpSecurity http, Sessions sessions, @Value("${app.origin}") String origin,
            @Value("${app.secure}") boolean secure) throws Exception {
        var cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(origin));
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
        cors.setAllowedHeaders(List.of("Content-Type", "X-XSRF-TOKEN"));
        cors.setAllowCredentials(true);
        var csrf = new CookieCsrfTokenRepository();
        csrf.setCookieName("cap_xsrf");
        csrf.setCookieCustomizer(b -> b.secure(secure).sameSite("Strict").httpOnly(true).path("/api"));
        return http.cors(c -> c.configurationSource(r -> cors))
            .csrf(c -> c.csrfTokenRepository(csrf))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .headers(h -> {
                h.frameOptions(f -> f.deny())
                    .referrerPolicy(r -> r.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER))
                    .permissionsPolicyHeader(p -> p.policy("camera=(), microphone=(), geolocation=()"));
                if (secure) {
                    h.httpStrictTransportSecurity(hsts -> hsts.includeSubDomains(false).maxAgeInSeconds(31536000));
                }
            })
            .exceptionHandling(e -> e
                .authenticationEntryPoint((r, s, x) -> s.setStatus(401))
                .accessDeniedHandler((r, s, x) -> s.setStatus(403))
            )
            .authorizeHttpRequests(a -> a
                .requestMatchers(HttpMethod.GET, "/api/csrf", "/api/courses", "/api/offerings").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/login", "/api/register").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated()
            )
            .addFilterBefore(sessions, UsernamePasswordAuthenticationFilter.class)
            .build();
    }
}
