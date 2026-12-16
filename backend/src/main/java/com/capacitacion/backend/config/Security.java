package com.capacitacion.backend.config;

import com.capacitacion.backend.security.Sessions;
import com.capacitacion.backend.repository.AccountRepo;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.web.cors.*;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import java.util.List;

@Configuration
public class Security {
    @Bean org.springframework.security.core.userdetails.UserDetailsService noPasswordLogin() {
        return username -> { throw new org.springframework.security.core.userdetails.UsernameNotFoundException("JWT"); };
    }
    @Bean BCryptPasswordEncoder encoder() { return new BCryptPasswordEncoder(12); }

    @Bean Sessions sessions(AccountRepo repo,@Value("${app.secret}") String secret,@Value("${app.secure}") boolean secure) {
        return new Sessions(repo,secret,secure);
    }

    @Bean FilterRegistrationBean<Sessions> registration(Sessions sessions) {
        var bean=new FilterRegistrationBean<>(sessions);
        bean.setEnabled(false);
        return bean;
    }

    @Bean SecurityFilterChain chain(HttpSecurity http,Sessions sessions,@Value("${app.origin}") String origin,
            @Value("${app.secure}") boolean secure) throws Exception {
        var cors=new CorsConfiguration();
        cors.setAllowedOrigins(List.of(origin));
        cors.setAllowedMethods(List.of("GET","POST","PUT","DELETE"));
        cors.setAllowedHeaders(List.of("Content-Type","X-XSRF-TOKEN"));
        cors.setAllowCredentials(true);
        var csrf=new CookieCsrfTokenRepository();
        csrf.setCookieCustomizer(b -> b.secure(secure).sameSite("Strict").httpOnly(true));
        return http.cors(c -> c.configurationSource(r -> cors))
            .csrf(c -> c.csrfTokenRepository(csrf))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(e -> e.authenticationEntryPoint((r,s,x)->s.setStatus(401))
                .accessDeniedHandler((r,s,x)->s.setStatus(403)))
            .authorizeHttpRequests(a -> a.requestMatchers("/api/csrf","/api/login","/api/register","/api/courses").permitAll()
                .requestMatchers(org.springframework.http.HttpMethod.GET,"/api/offerings").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN").anyRequest().authenticated())
            .addFilterBefore(sessions,UsernamePasswordAuthenticationFilter.class).build();
    }
}
