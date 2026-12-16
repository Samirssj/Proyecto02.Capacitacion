package com.capacitacion.backend;

import com.capacitacion.backend.repository.AccountRepo;
import java.net.*;
import java.net.http.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.*;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,properties={
    "spring.datasource.url=jdbc:h2:mem:cap;MODE=MySQL;DATABASE_TO_LOWER=TRUE",
    "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
    "spring.datasource.username=sa","spring.datasource.password=",
    "spring.datasource.hikari.data-source-properties.trustCertificateKeyStoreUrl=unused",
    "spring.datasource.hikari.data-source-properties.trustCertificateKeyStorePassword=unused",
    "spring.sql.init.mode=always","spring.sql.init.schema-locations=classpath:db/migration/V1__platform.sql,classpath:institution-test.sql,classpath:db/migration/V2__institution.sql",
    "DNI_API_URL=","DNI_API_TOKEN=",
    "spring.jpa.hibernate.ddl-auto=none","app.secure=false"})
class ApiTest {
    @DynamicPropertySource
    static void secret(DynamicPropertyRegistry props) {
        byte[] bytes=new byte[32];
        new java.security.SecureRandom().nextBytes(bytes);
        props.add("app.secret",()->Base64.getEncoder().encodeToString(bytes));
    }

    @Value("${local.server.port}") int port;
    @Autowired AccountRepo accounts;
    @Autowired com.capacitacion.backend.service.InstitutionService institution;
    HttpClient client=HttpClient.newBuilder().cookieHandler(new CookieManager(null,CookiePolicy.ACCEPT_ALL)).build();
    String csrf;

    String request(String method,String path,String body,int expected) throws Exception {
        if(csrf!=null && !method.equals("GET"))
            csrf=request("GET","csrf","",200).split("\"")[3];
        var builder=HttpRequest.newBuilder(URI.create("http://localhost:"+port+"/api/"+path))
            .header("Content-Type","application/json").method(method,HttpRequest.BodyPublishers.ofString(body));
        if(csrf!=null) builder.header("X-XSRF-TOKEN",csrf);
        var response=client.send(builder.build(),HttpResponse.BodyHandlers.ofString());
        assertEquals(expected,response.statusCode(),path+" "+response.body());
        return response.body();
    }

    @Test void lifecycle() throws Exception {
        request("GET","me","",401);
        request("POST","register","{}",403);
        csrf=request("GET","csrf","",200).split("\"")[3];
        request("POST","register","{}",400);
        String credentials="\"email\":\"test@example.org\",\"password\":\""+UUID.randomUUID()+"\"}";
        assertTrue(request("POST","register","{\"name\":\"Ana\","+credentials,200).contains("STUDENT"));
        request("GET","admin/users","",403);
        request("GET","admin/enrollments","",403);
        request("GET","admin/participants","",403);
        request("POST","participant/dni","{\"dni\":\"12345678\"}",503);
        request("POST","participant","{}",400);
        String person="""
            {"dni":"00000001","nombres":"Ana","apellidos":"Prueba","celular":"900000000"}
            """;
        request("POST","participant",person,200);
        request("POST","participant",person,409);
        var account=accounts.findByEmail("test@example.org").orElseThrow();
        account.role="ADMIN";
        accounts.save(account);
        assertTrue(request("GET","me","",200).contains("ADMIN"));
        request("GET","admin/users","",200);
        request("PUT","admin/participants/1",person.replace("Prueba","Editado"),200);
        assertTrue(request("GET","admin/participants","",200).contains("Editado"));
        String offering="""
            {"codigo":"A1","nombre":"Curso","inicio":"2099-01-01","fin":"2099-02-01",
            "modalidad":"VIRTUAL","capacidad":1,"estado":"DISPONIBLE"}
            """;
        request("POST","admin/offerings",offering,200);
        request("POST","admin/offerings",offering.replace("A1","A2"),200);
        request("PUT","admin/offerings/1",offering.replace("DISPONIBLE","CERRADO"),200);
        request("PUT","offerings/1/enrollment","",409);
        request("PUT","admin/offerings/1",offering,200);
        request("POST","admin/offerings",offering.replace("2099-02","2098-02"),400);
        request("PUT","offerings/1/enrollment","",200);
        request("PUT","offerings/1/enrollment","",409);
        assertTrue(request("GET","admin/enrollments","",200).contains("A1"));
        assertTrue(request("GET","offerings","",200).contains("comprobante"));
        String course=request("POST","admin/courses","""
            {"title":"Java","description":"Bases","instructor":"Ana","category":"Web","image":"","published":true}
            """,200);
        request("POST","admin/courses/"+course+"/lessons","""
            {"title":"Inicio","content":"Texto"}
            """,200);
        request("PUT","enroll/"+course,"",200);
        request("PUT","enroll/"+course,"",409);
        request("PUT","enroll/"+course+"/1","",200);
        assertTrue(request("GET","courses","",200).contains("\"done\":true"));
        request("POST","logout","",200);
        request("GET","me","",401);
        assertFalse(request("GET","courses","",200).contains("Texto"));
        request("POST","login","{"+credentials,200);
        request("GET","admin/enrollments","",200);
        request("DELETE","admin/courses/"+course,"",200);
        assertEquals("[]",request("GET","courses","",200));
        request("POST","logout","",200);
        request("POST","register","{\"name\":\"Bea\","+credentials.replace("test@","second@"),200);
        request("POST","participant",person.replace("00000001","00000002"),200);
        assertTrue(request("PUT","offerings/1/enrollment","",409).contains("vacantes"));
        var other=accounts.findByEmail("second@example.org").orElseThrow();
        var pool=java.util.concurrent.Executors.newFixedThreadPool(2);
        var start=new java.util.concurrent.CyclicBarrier(2);
        try {
            var tasks=List.of(account,other).stream().map(a -> pool.submit(()->{
                start.await(5,java.util.concurrent.TimeUnit.SECONDS);
                try { institution.enroll(2,a); return 200; }
                catch(org.springframework.web.server.ResponseStatusException e) { return e.getStatusCode().value(); }
            })).toList();
            var statuses=new ArrayList<Integer>();
            for(var task:tasks) statuses.add(task.get(10,java.util.concurrent.TimeUnit.SECONDS));
            Collections.sort(statuses);
            assertEquals(List.of(200,409),statuses);
        } finally { pool.shutdownNow(); }
    }
}
