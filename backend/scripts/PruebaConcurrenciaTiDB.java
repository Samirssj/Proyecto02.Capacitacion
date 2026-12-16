import java.sql.*;
import java.util.*;
import java.util.concurrent.*;

/**
 * Prueba aislada de concurrencia real contra MySQL / TiDB para RF04:
 * Dos hilos compiten simultaneamente por la ultima vacante disponible (capacidad = 1)
 * usando el mismo patron transaccional pesimista de InstitutionService (SELECT ... FOR UPDATE).
 *
 * SEGURIDAD: Se niega a ejecutarse contra la base de datos de produccion `capacitacion_db`.
 * Debe ejecutarse unicamente contra una base aislada autorizada por el usuario
 * (ej. `capacitacion_test` o instancia MySQL local de pruebas).
 */
public class PruebaConcurrenciaTiDB {
    public static void main(String[] args) throws Exception {
        String dbName = requiredEnv("TEST_DB_NAME");
        if ("capacitacion_db".equalsIgnoreCase(dbName.strip())) {
            System.err.println("BLOQUEADO: Esta prueba de concurrencia no puede ejecutarse sobre capacitacion_db.");
            System.exit(10);
        }

        String host = requiredEnv("TEST_DB_HOST");
        String port = requiredEnv("TEST_DB_PORT");
        String user = requiredEnv("TEST_DB_USER");
        String pass = requiredEnv("TEST_DB_PASSWORD");
        boolean useTls = Boolean.parseBoolean(System.getenv().getOrDefault("TEST_DB_TLS", "true"));

        String jdbcUrl = "jdbc:mysql://" + host + ":" + port + "/" + dbName
            + (useTls ? "?sslMode=VERIFY_IDENTITY&connectionTimeZone=UTC" : "?useSSL=false&allowPublicKeyRetrieval=true&connectionTimeZone=UTC");

        Properties props = new Properties();
        props.setProperty("user", user);
        props.setProperty("password", pass);
        if (useTls) {
            props.setProperty("trustCertificateKeyStoreUrl", requiredEnv("TIDB_TRUSTSTORE_URL"));
            props.setProperty("trustCertificateKeyStoreType", "PKCS12");
            props.setProperty("trustCertificateKeyStorePassword", requiredEnv("TIDB_TRUSTSTORE_PASSWORD"));
            props.setProperty("fallbackToSystemTrustStore", "false");
        }

        String suffix = UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        long courseId = -1, p1 = -1, p2 = -1, acc1 = -1, acc2 = -1;

        try (Connection setup = DriverManager.getConnection(jdbcUrl, props)) {
            System.out.println("Motor conectado: " + setup.getMetaData().getDatabaseProductVersion());
            setup.setAutoCommit(false);

            acc1 = insertAccount(setup, "conc1_" + suffix + "@test.local");
            acc2 = insertAccount(setup, "conc2_" + suffix + "@test.local");
            p1 = insertParticipant(setup, acc1, "91" + suffixNum(1), "conc1_" + suffix + "@test.local");
            p2 = insertParticipant(setup, acc2, "92" + suffixNum(2), "conc2_" + suffix + "@test.local");
            courseId = insertCourse(setup, "CONC-" + suffix);
            setup.commit();

            final long targetCourse = courseId;
            final long part1 = p1;
            final long part2 = p2;

            CyclicBarrier barrier = new CyclicBarrier(2);
            ExecutorService pool = Executors.newFixedThreadPool(2);
            try {
                Future<Integer> f1 = pool.submit(() -> tryEnroll(jdbcUrl, props, targetCourse, part1, barrier));
                Future<Integer> f2 = pool.submit(() -> tryEnroll(jdbcUrl, props, targetCourse, part2, barrier));
                List<Integer> results = new ArrayList<>(List.of(f1.get(30, TimeUnit.SECONDS), f2.get(30, TimeUnit.SECONDS)));
                Collections.sort(results);
                System.out.println("Resultados HTTP equivalentes: " + results);
                if (!results.equals(List.of(200, 409))) {
                    throw new AssertionError("Se esperaba exactamente [200, 409] pero se obtuvo: " + results);
                }
                int activeCountAfter;
                try (PreparedStatement check = setup.prepareStatement(
                    "SELECT COUNT(*) FROM inscripcion WHERE curso_id = ? AND estado = 'ACTIVA'"
                )) {
                    check.setLong(1, targetCourse);
                    try (ResultSet rs = check.executeQuery()) {
                        rs.next();
                        activeCountAfter = rs.getInt(1);
                    }
                }
                System.out.println("Inscripciones activas finales para curso de prueba (capacidad=1): " + activeCountAfter);
                if (activeCountAfter != 1) {
                    throw new AssertionError("Sobrecupo detectado: inscripciones activas = " + activeCountAfter);
                }
                System.out.println("CONCURRENCIA VERIFICADA: 1 inscripcion aceptada (200), 1 rechazada (409), 0 sobrecupo.");
            } finally {
                pool.shutdownNow();
            }
        } finally {
            // Limpieza garantizada en la base de pruebas aislada
            try (Connection cleanup = DriverManager.getConnection(jdbcUrl, props)) {
                cleanup.setAutoCommit(false);
                if (courseId > 0) {
                    execDelete(cleanup, "DELETE FROM inscripcion WHERE curso_id = ?", courseId);
                    execDelete(cleanup, "DELETE FROM curso WHERE id = ?", courseId);
                }
                if (p1 > 0) execDelete(cleanup, "DELETE FROM participante WHERE id = ?", p1);
                if (p2 > 0) execDelete(cleanup, "DELETE FROM participante WHERE id = ?", p2);
                if (acc1 > 0) execDelete(cleanup, "DELETE FROM cap_account WHERE id = ?", acc1);
                if (acc2 > 0) execDelete(cleanup, "DELETE FROM cap_account WHERE id = ?", acc2);
                cleanup.commit();
            } catch (Exception ignored) {
            }
        }
    }

    private static int tryEnroll(String url, Properties props, long courseId, long participantId, CyclicBarrier barrier) throws Exception {
        try (Connection conn = DriverManager.getConnection(url, props)) {
            conn.setAutoCommit(false);
            barrier.await(10, TimeUnit.SECONDS);
            try {
                int capacity;
                try (PreparedStatement ps = conn.prepareStatement("SELECT capacidad, estado FROM curso WHERE id = ? FOR UPDATE")) {
                    ps.setLong(1, courseId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next() || !"DISPONIBLE".equals(rs.getString("estado"))) {
                            conn.rollback();
                            return 409;
                        }
                        capacity = rs.getInt("capacidad");
                    }
                }
                int activeCount = 0;
                try (PreparedStatement ps = conn.prepareStatement("SELECT participante_id FROM inscripcion WHERE curso_id = ? AND estado = 'ACTIVA' FOR UPDATE")) {
                    ps.setLong(1, courseId);
                    try (ResultSet rs = ps.executeQuery()) {
                        while (rs.next()) activeCount++;
                    }
                }
                if (activeCount >= capacity) {
                    conn.rollback();
                    return 409;
                }
                try (PreparedStatement ps = conn.prepareStatement(
                    "INSERT INTO inscripcion (participante_id, curso_id, codigo_inscripcion, estado) VALUES (?, ?, ?, 'ACTIVA')"
                )) {
                    ps.setLong(1, participantId);
                    ps.setLong(2, courseId);
                    ps.setString(3, UUID.randomUUID().toString());
                    ps.executeUpdate();
                }
                conn.commit();
                return 200;
            } catch (SQLException ex) {
                conn.rollback();
                return 409;
            }
        }
    }

    private static long insertAccount(Connection c, String email) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(
            "INSERT INTO cap_account (name, email, password_hash, role, revision, version) VALUES ('Test', ?, '$2a$10$dummyhashfortestingonly0000000000000000000000000000', 'STUDENT', 0, 0)",
            Statement.RETURN_GENERATED_KEYS
        )) {
            ps.setString(1, email);
            ps.executeUpdate();
            try (ResultSet rs = ps.getGeneratedKeys()) { rs.next(); return rs.getLong(1); }
        }
    }

    private static long insertParticipant(Connection c, long accId, String dni, String email) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(
            "INSERT INTO participante (cuenta_id, dni, nombres, apellidos, correo, celular) VALUES (?, ?, 'Test', 'Concurrencia', ?, '900000000')",
            Statement.RETURN_GENERATED_KEYS
        )) {
            ps.setLong(1, accId);
            ps.setString(2, dni);
            ps.setString(3, email);
            ps.executeUpdate();
            try (ResultSet rs = ps.getGeneratedKeys()) { rs.next(); return rs.getLong(1); }
        }
    }

    private static long insertCourse(Connection c, String code) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(
            "INSERT INTO curso (codigo, nombre, fecha_inicio, fecha_fin, modalidad, capacidad, estado) VALUES (?, 'Prueba Concurrencia', '2099-01-01', '2099-01-31', 'VIRTUAL', 1, 'DISPONIBLE')",
            Statement.RETURN_GENERATED_KEYS
        )) {
            ps.setString(1, code);
            ps.executeUpdate();
            try (ResultSet rs = ps.getGeneratedKeys()) { rs.next(); return rs.getLong(1); }
        }
    }

    private static void execDelete(Connection c, String sql, long id) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setLong(1, id);
            ps.executeUpdate();
        }
    }

    private static String suffixNum(int seed) {
        long n = Math.abs((System.nanoTime() + seed * 997L) % 1_000_000L);
        return String.format("%06d", n);
    }

    private static String requiredEnv(String name) {
        String v = System.getenv(name);
        if (v == null || v.isBlank()) throw new IllegalStateException("Falta variable: " + name);
        return v;
    }
}
