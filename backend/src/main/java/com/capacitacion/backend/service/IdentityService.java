package com.capacitacion.backend.service;

import java.net.URI;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
public class IdentityService {
    public record Result(String dni,String nombres,String apellidos) {}
    private final String token;
    private final URI endpoint;
    private final RestClient client;
    private final Map<Long,Instant> attempts=new HashMap<>();

    public IdentityService(@Value("${DNI_API_URL:}") String url,@Value("${DNI_API_TOKEN:}") String token) {
        this.token=token;
        endpoint=URI.create(url);
        var factory=new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(4000);
        client=RestClient.builder().requestFactory(factory).build();
    }

    public boolean enabled() {
        return "https".equalsIgnoreCase(endpoint.getScheme()) && endpoint.getHost()!=null &&
            endpoint.getUserInfo()==null && !token.isBlank();
    }
    private synchronized void throttle(long id) {
        var now=Instant.now();
        attempts.values().removeIf(t->t.isBefore(now));
        if(attempts.size()>=60 || attempts.containsKey(id)) throw new ResponseStatusException(TOO_MANY_REQUESTS);
        attempts.put(id,now.plusSeconds(20));
    }
    public Result lookup(long account,String dni) {
        if(!enabled()) throw new ResponseStatusException(SERVICE_UNAVAILABLE);
        throttle(account);
        try {
            var result=client.post().uri(endpoint).headers(h->h.setBearerAuth(token))
                .body(Map.of("dni",dni)).retrieve().body(Result.class);
            if(result!=null && dni.equals(result.dni()) && result.nombres()!=null && result.apellidos()!=null &&
               !result.nombres().isBlank() && !result.apellidos().isBlank() &&
               result.nombres().length()<=100 && result.apellidos().length()<=150) return result;
        } catch(org.springframework.web.client.RestClientException ignored) {
            // Keep provider details and personal data out of errors and logs.
        }
        throw new ResponseStatusException(BAD_GATEWAY);
    }
}
