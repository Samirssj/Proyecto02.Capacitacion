package com.capacitacion.backend.security;

import com.capacitacion.backend.entity.*;
import com.capacitacion.backend.repository.*;
import com.capacitacion.backend.dto.Models.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import javax.crypto.SecretKey;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import java.io.IOException;

public class Sessions extends OncePerRequestFilter {
    private final AccountRepo accounts;
    private final SecretKey key;
    private final boolean secure;

    public Sessions(AccountRepo accounts,String secret,boolean secure) {
        this.accounts=accounts;
        this.key=Keys.hmacShaKeyFor(Base64.getDecoder().decode(secret));
        this.secure=secure;
    }

    public void cookie(HttpServletResponse res,Account a) {
        String token=a==null ? "" : Jwts.builder().subject(a.id.toString()).claim("rev",a.revision)
            .expiration(new Date(System.currentTimeMillis()+3600000)).signWith(key).compact();
        res.addHeader("Set-Cookie",ResponseCookie.from("cap_session",token).httpOnly(true)
            .secure(secure).sameSite("Strict").path("/api").maxAge(a==null?0:3600).build().toString());
    }

    protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
            throws IOException,ServletException {
        if(req.getCookies()!=null) for(Cookie c:req.getCookies()) {
            if(!c.getName().equals("cap_session")) continue;
            try {
                var claims=Jwts.parser().verifyWith(key).build().parseSignedClaims(c.getValue()).getPayload();
                accounts.findById(Long.valueOf(claims.getSubject()))
                    .filter(a -> a.revision==claims.get("rev",Long.class))
                    .ifPresent(a -> SecurityContextHolder.getContext().setAuthentication(
                        new UsernamePasswordAuthenticationToken(a,null,List.of(new SimpleGrantedAuthority("ROLE_"+a.role)))));
            } catch(JwtException | IllegalArgumentException ignored) {
                // Invalid or expired cookies grant no access.
            }
        }
        chain.doFilter(req,res);
    }
}
