package com.capacitacion.backend;

import com.capacitacion.backend.repository.AccountRepo;
import com.capacitacion.backend.security.AuthRateLimiter;
import java.net.*;
import java.net.http.*;
import java.time.LocalDate;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.*;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spring.datasource.url=jdbc:h2:mem:cap;MODE=MySQL;DATABASE_TO_LOWER=TRUE",
    "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
    "spring.datasource.username=sa", "spring.datasource.password=",
    "spring.datasource.hikari.data-source-properties.trustCertificateKeyStoreUrl=unused",
    "spring.datasource.hikari.data-source-properties.trustCertificateKeyStorePassword=unused",
    "spring.sql.init.mode=always",
    "spring.sql.init.schema-locations=classpath:db/migration/V1__platform.sql,classpath:institution-test.sql,classpath:db/migration/V2__institution.sql",
    "DNI_API_ENABLED=false", "DNI_API_URL=", "DNI_API_TOKEN=",
    "spring.jpa.hibernate.ddl-auto=none", "app.secure=false"
})
class ApiTest {
    @DynamicPropertySource
    static void secret(DynamicPropertyRegistry props) {
        byte[] bytes = new byte[32];
        new java.security.SecureRandom().nextBytes(bytes);
        props.add("app.secret", () -> Base64.getEncoder().encodeToString(bytes));
    }

    @Value("${local.server.port}") int port;
    @Autowired AccountRepo accounts;
    @Autowired AuthRateLimiter rateLimiter;
    @Autowired com.capacitacion.backend.service.InstitutionService institution;

    HttpClient client;
    String csrf;

    @BeforeEach
    void resetClient() {
        rateLimiter.clear();
        client = HttpClient.newBuilder()
            .cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL))
            .build();
        csrf = null;
    }

    HttpResponse<String> rawRequest(String method, String path, String body, int expected) throws Exception {
        if (csrf != null && !method.equals("GET")) {
            csrf = rawRequest("GET", "csrf", "", 200).body().split("\"")[3];
        }
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/" + path))
            .header("Content-Type", "application/json")
            .method(method, HttpRequest.BodyPublishers.ofString(body));
        if (csrf != null) builder.header("X-XSRF-TOKEN", csrf);
        var response = client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(expected, response.statusCode(), path + " -> " + response.body());
        return response;
    }

    String request(String method, String path, String body, int expected) throws Exception {
        return rawRequest(method, path, body, expected).body();
    }

    private static long extractFirstId(String json) {
        Matcher m = Pattern.compile("\"id\":(\\d+)").matcher(json);
        assertTrue(m.find(), "Se esperaba un campo id en: " + json);
        return Long.parseLong(m.group(1));
    }

    @Test
    void fullInstitutionalLifecycleAndSecurity() throws Exception {
        // RF08: unauthenticated access & security headers
        var unauth = rawRequest("GET", "me", "", 401);
        assertEquals("DENY", unauth.headers().firstValue("X-Frame-Options").orElse(""));
        assertEquals("no-referrer", unauth.headers().firstValue("Referrer-Policy").orElse(""));
        request("GET", "admin/reports/top-courses", "", 401);

        // CSRF enforcement & isolated host-only cookie name cap_xsrf
        request("POST", "register", "{}", 403);
        var csrfRes = rawRequest("GET", "csrf", "", 200);
        var cookies = ((CookieManager) client.cookieHandler().orElseThrow()).getCookieStore().getCookies();
        var xsrfCookie = cookies.stream().filter(c -> "cap_xsrf".equals(c.getName())).findFirst();
        assertTrue(xsrfCookie.isPresent(), "La cookie CSRF debe llamarse cap_xsrf para aislarse de OpenLMS");
        assertTrue(xsrfCookie.get().isHttpOnly(), "La cookie CSRF debe ser HttpOnly");
        assertEquals("/api", xsrfCookie.get().getPath(), "La cookie CSRF debe restringirse a /api");
        csrf = csrfRes.body().split("\"")[3];

        // RF02: Unauthenticated DNI lookup rejected with 401
        request("POST", "participant/dni", "{\"dni\":\"12345678\",\"consent\":true}", 401);

        // Validation on signup & prevention of privilege escalation
        request("POST", "register", "{}", 400);
        String pass1 = "Segura-" + UUID.randomUUID();
        String signup1 = "{\"name\":\"Ana\",\"email\":\"test@example.org\",\"password\":\"" + pass1 + "\",\"role\":\"ADMIN\"}";
        var signupRes = rawRequest("POST", "register", signup1, 200);
        String sessionCookie = signupRes.headers().allValues("Set-Cookie").stream().collect(java.util.stream.Collectors.joining(";"));
        assertTrue(sessionCookie.contains("cap_session=") && sessionCookie.contains("HttpOnly") && sessionCookie.contains("SameSite=Strict"));
        assertFalse(sessionCookie.toLowerCase(Locale.ROOT).contains("domain="), "La cookie de sesion debe ser host-only");
        String me1 = signupRes.body();
        assertTrue(me1.contains("\"role\":\"STUDENT\""));
        assertFalse(me1.contains("\"role\":\"ADMIN\""));

        // RF08: STUDENT denied on all admin & report routes
        request("GET", "admin/users", "", 403);
        request("GET", "admin/enrollments", "", 403);
        request("GET", "admin/participants", "", 403);
        request("GET", "admin/reports/participants-enrolled", "", 403);
        request("GET", "admin/reports/participants-by-course", "", 403);
        request("GET", "admin/reports/enrollments-by-date", "", 403);
        request("GET", "admin/reports/top-courses", "", 403);
        request("GET", "admin/reports/available-seats", "", 403);

        // RF02: DNI validation, consent requirement, and disabled provider 503
        request("POST", "participant/dni", "{\"dni\":\"123\",\"consent\":true}", 400);
        request("POST", "participant/dni", "{\"dni\":\"12345678\",\"consent\":false}", 400);
        request("POST", "participant/dni", "{\"dni\":\"12345678\",\"consent\":true}", 503);

        // RF01: participant validation (invalid DNI, future birth date, valid manual create, duplicate 409, own update PUT)
        request("POST", "participant", "{}", 400);
        String futureBirth = """
            {"dni":"00000001","nombres":"Ana","apellidos":"Prueba","celular":"900000000","nacimiento":"2099-05-05"}
            """;
        request("POST", "participant", futureBirth, 400);
        String person = """
            {"dni":"00000001","nombres":"Ana","apellidos":"Prueba","celular":"900000000","institucion":"UNMSM","profesion":"Ingeniera","nacimiento":"1998-04-12"}
            """;
        request("POST", "participant", person, 200);
        // RF02: Once own ficha exists, further DNI queries are blocked with 409
        request("POST", "participant/dni", "{\"dni\":\"12345678\",\"consent\":true}", 409);
        request("POST", "participant", person, 409);
        request("PUT", "participant", person.replace("UNMSM", "UNI"), 200);
        assertTrue(request("GET", "participant", "", 200).contains("UNI"));

        // Promote first account in isolated H2 test DB to verify admin workflows
        var account = accounts.findByEmail("test@example.org").orElseThrow();
        account.role = "ADMIN";
        accounts.save(account);
        assertTrue(request("GET", "me", "", 200).contains("ADMIN"));
        request("GET", "admin/users", "", 200);

        // RF05: Admin edits participant & filters by course
        request("PUT", "admin/participants/1", person.replace("Prueba", "Editado"), 200);
        assertTrue(request("GET", "admin/participants", "", 200).contains("Editado"));

        // RF03 & RF06: Create courses, validate states & transitions, logical delete
        String offering1 = """
            {"codigo":"A1","nombre":"Arquitectura Web","inicio":"2099-01-01","fin":"2099-02-01",
             "horario":"Lun 19:00","modalidad":"VIRTUAL","capacidad":1,"estado":"DISPONIBLE"}
            """;
        request("POST", "admin/offerings", offering1, 200);
        request("POST", "admin/offerings", offering1.replace("A1", "A2").replace("Arquitectura Web", "Seguridad Cloud"), 200);
        request("POST", "admin/offerings", offering1.replace("A1", "A3").replace("DISPONIBLE", "INACTIVO"), 400);
        request("POST", "admin/offerings", offering1.replace("2099-02", "2098-02"), 400);

        // Closed & FINALIZADO course must reject enrollments (409)
        request("PUT", "admin/offerings/1", offering1.replace("DISPONIBLE", "CERRADO"), 200);
        request("PUT", "offerings/1/enrollment", "", 409);
        request("PUT", "admin/offerings/1", offering1.replace("DISPONIBLE", "FINALIZADO"), 200);
        request("PUT", "offerings/1/enrollment", "", 409);

        // Reopen offering 1, enroll once (200), duplicate enrollment (409)
        request("PUT", "admin/offerings/1", offering1, 200);
        String enrollBody1 = request("PUT", "offerings/1/enrollment", "", 200);
        assertTrue(enrollBody1.contains("\"codigo\""));
        request("PUT", "offerings/1/enrollment", "", 409);

        // RF05: filter participants by course
        assertTrue(request("GET", "admin/participants?cursoId=1", "", 200).contains("Editado"));
        assertEquals("[]", request("GET", "admin/participants?cursoId=2", "", 200));

        // RF07: All 5 mandatory reports return valid data from DB
        String rep1 = request("GET", "admin/reports/participants-enrolled", "", 200);
        assertTrue(rep1.contains("Editado"));
        assertFalse(rep1.contains("00000001"), "El reporte general no debe exponer DNI");

        String rep2 = request("GET", "admin/reports/participants-by-course?cursoId=1", "", 200);
        assertTrue(rep2.contains("A1") && rep2.contains("ACTIVA"));

        String today = LocalDate.now(java.time.ZoneId.of("America/Lima")).toString();
        String rep3 = request("GET", "admin/reports/enrollments-by-date?desde=" + today + "&hasta=" + today, "", 200);
        assertTrue(rep3.contains("A1"));
        request("GET", "admin/reports/enrollments-by-date?desde=2099-05-10&hasta=2099-05-01", "", 400);

        String rep4 = request("GET", "admin/reports/top-courses", "", 200);
        assertTrue(rep4.contains("\"inscritos\":1") && rep4.contains("ocupacion_pct"));

        String rep5 = request("GET", "admin/reports/available-seats", "", 200);
        assertTrue(rep5.contains("A2") && rep5.contains("\"disponibles\":1"));

        // RF04 & RF05: Cancel enrollment -> frees seat -> double cancel returns 409 -> re-enrollment succeeds with new code
        String enrollmentsJson = request("GET", "admin/enrollments", "", 200);
        long enrollmentId = extractFirstId(enrollmentsJson);
        request("PUT", "admin/enrollments/" + enrollmentId + "/cancel", "", 200);
        request("PUT", "admin/enrollments/" + enrollmentId + "/cancel", "", 409);
        assertTrue(request("GET", "admin/reports/available-seats", "", 200).contains("\"disponibles\":1"));

        String reEnrollBody = request("PUT", "offerings/1/enrollment", "", 200);
        assertNotEquals(enrollBody1, reEnrollBody);

        // RF06: Logical delete preserves history, hides from public catalog, blocks INACTIVO -> DISPONIBLE
        request("POST", "admin/offerings", offering1.replace("A1", "A4").replace("Arquitectura Web", "Curso Temporal"), 200);
        request("DELETE", "admin/offerings/3", "", 200);
        request("DELETE", "admin/offerings/3", "", 409);
        request("PUT", "admin/offerings/3", offering1.replace("A1", "A4"), 409);
        request("PUT", "admin/offerings/3", offering1.replace("A1", "A4").replace("DISPONIBLE", "CERRADO"), 200);
        request("DELETE", "admin/offerings/3", "", 200);

        // Preserve LMS course/lesson compatibility
        String course = request("POST", "admin/courses", """
            {"title":"Java","description":"Bases","instructor":"Ana","category":"Web","image":"","published":true}
            """, 200);
        request("POST", "admin/courses/" + course + "/lessons", """
            {"title":"Inicio","content":"Texto"}
            """, 200);
        request("PUT", "enroll/" + course, "", 200);
        request("PUT", "enroll/" + course, "", 409);
        request("PUT", "enroll/" + course + "/1", "", 200);
        assertTrue(request("GET", "courses", "", 200).contains("\"done\":true"));
        request("DELETE", "admin/courses/" + course, "", 200);

        // Logout & check public catalog excludes INACTIVO course A4
        request("POST", "logout", "", 200);
        request("GET", "me", "", 401);
        assertFalse(request("GET", "offerings", "", 200).contains("\"codigo\":\"A4\""));

        // Second participant tests full course (409) & concurrent last-seat contention on offering 2
        String pass2 = "Segura-" + UUID.randomUUID();
        request("POST", "register", "{\"name\":\"Bea\",\"email\":\"second@example.org\",\"password\":\"" + pass2 + "\"}", 200);
        request("POST", "participant", person.replace("00000001", "00000002").replace("Ana", "Bea"), 200);
        assertTrue(request("PUT", "offerings/1/enrollment", "", 409).contains("vacantes"));

        var other = accounts.findByEmail("second@example.org").orElseThrow();
        var pool = java.util.concurrent.Executors.newFixedThreadPool(2);
        var start = new java.util.concurrent.CyclicBarrier(2);
        try {
            var tasks = List.of(account, other).stream().map(a -> pool.submit(() -> {
                start.await(5, java.util.concurrent.TimeUnit.SECONDS);
                try {
                    institution.enroll(2, a);
                    return 200;
                } catch (org.springframework.web.server.ResponseStatusException e) {
                    return e.getStatusCode().value();
                }
            })).toList();
            var statuses = new ArrayList<Integer>();
            for (var task : tasks) statuses.add(task.get(10, java.util.concurrent.TimeUnit.SECONDS));
            Collections.sort(statuses);
            assertEquals(List.of(200, 409), statuses);
        } finally {
            pool.shutdownNow();
        }

        // RF08: Login rate limiter returns 429 after 15 attempts
        request("POST", "logout", "", 200);
        rateLimiter.clear();
        for (int i = 0; i < 15; i++) {
            request("POST", "login", "{\"email\":\"second@example.org\",\"password\":\"wrong-password\"}", 401);
        }
        request("POST", "login", "{\"email\":\"second@example.org\",\"password\":\"wrong-password\"}", 429);
    }

    @Test
    void peruvianPhoneValidationAcrossCreateSelfUpdateAndAdminUpdate() throws Exception {
        var csrfRes = rawRequest("GET", "csrf", "", 200);
        csrf = csrfRes.body().split("\"")[3];

        String pass = "Segura-" + UUID.randomUUID();
        request("POST", "register", "{\"name\":\"Carlos\",\"email\":\"celular-test@example.org\",\"password\":\"" + pass + "\"}", 200);

        String basePayload = """
            {"dni":"00009991","nombres":"Carlos","apellidos":"Mendoza","celular":"%s","institucion":"UNMSM","profesion":"Ingeniero","nacimiento":"1996-08-20"}
            """;

        List<String> invalidPhones = List.of(
            "",
            "   ",
            "812345678",
            "123456789",
            "91234567",
            "9123456789",
            "91234abcd",
            "987-654-321",
            "+51987654321"
        );

        // 1. Direct API creation (POST /api/participant) rejects every invalid phone with HTTP 400 and persists nothing
        for (String invalid : invalidPhones) {
            String errBody = request("POST", "participant", String.format(basePayload, invalid), 400);
            if (!invalid.isBlank()) {
                assertTrue(
                    errBody.contains("Datos erróneos. El celular debe comenzar por 9 y contener exactamente 9 dígitos."),
                    "Mensaje inesperado para celular inválido [" + invalid + "]: " + errBody
                );
            } else {
                assertTrue(
                    errBody.contains("El número de celular es obligatorio"),
                    "Mensaje inesperado para celular vacío: " + errBody
                );
            }
        }
        String emptyProfile = request("GET", "participant", "", 200);
        assertTrue(emptyProfile.contains("\"person\":{}"), "Ningún número inválido debe persistirse: " + emptyProfile);

        // 2. Valid Peruvian mobile number (9 digits starting with 9) succeeds on POST /api/participant
        request("POST", "participant", String.format(basePayload, "987654321"), 200);
        String createdProfile = request("GET", "participant", "", 200);
        assertTrue(createdProfile.contains("\"celular\":\"987654321\""));
        long participantId = extractFirstId(createdProfile);

        // 3. Self-update (PUT /api/participant) rejects invalid phones with HTTP 400 and keeps previous DB value
        for (String invalid : invalidPhones) {
            request("PUT", "participant", String.format(basePayload, invalid), 400);
        }
        assertTrue(request("GET", "participant", "", 200).contains("\"celular\":\"987654321\""));

        // Self-update with valid phone succeeds
        request("PUT", "participant", String.format(basePayload, "912345678"), 200);
        assertTrue(request("GET", "participant", "", 200).contains("\"celular\":\"912345678\""));

        // 4. Admin update (PUT /api/admin/participants/{id}) rejects invalid phones with HTTP 400 and keeps DB value
        var account = accounts.findByEmail("celular-test@example.org").orElseThrow();
        account.role = "ADMIN";
        accounts.save(account);

        for (String invalid : invalidPhones) {
            request("PUT", "admin/participants/" + participantId, String.format(basePayload, invalid), 400);
        }
        assertTrue(request("GET", "participant", "", 200).contains("\"celular\":\"912345678\""));

        // Admin update with valid phone succeeds
        request("PUT", "admin/participants/" + participantId, String.format(basePayload, "998877665"), 200);
        assertTrue(request("GET", "participant", "", 200).contains("\"celular\":\"998877665\""));
    }
}
