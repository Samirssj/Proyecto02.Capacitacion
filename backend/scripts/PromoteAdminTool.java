import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.Properties;

/**
 * Herramienta CLI controlada para inspeccionar y promover una cuenta existente
 * a rol ADMIN en capacitacion_db sin credenciales incrustadas.
 *
 * Uso (invocado desde PromoverAdmin.ps1):
 *   java -cp <mysql-connector-j.jar> backend/scripts/PromoteAdminTool.java inspect <email>
 *   java -cp <mysql-connector-j.jar> backend/scripts/PromoteAdminTool.java promote <email>
 */
public class PromoteAdminTool {
    public static void main(String[] args) throws Exception {
        if (args.length != 2) {
            System.err.println("Uso: PromoteAdminTool <inspect|promote> <email>");
            System.exit(2);
        }
        String mode = args[0].trim().toLowerCase();
        String email = args[1].trim().toLowerCase();
        if (!mode.equals("inspect") && !mode.equals("promote")) {
            System.err.println("Modo no permitido: " + mode);
            System.exit(2);
        }
        if (email.isBlank() || !email.contains("@")) {
            System.err.println("Correo invalido.");
            System.exit(2);
        }

        String host = requiredEnv("DB_HOST");
        String port = requiredEnv("DB_PORT");
        String dbName = requiredEnv("DB_NAME");
        String user = requiredEnv("DB_USER");
        String password = requiredEnv("TIDB_PASSWORD");
        String trustUrl = requiredEnv("TIDB_TRUSTSTORE_URL");
        String trustPass = requiredEnv("TIDB_TRUSTSTORE_PASSWORD");

        String jdbcUrl = "jdbc:mysql://" + host + ":" + port + "/" + dbName
            + "?sslMode=VERIFY_IDENTITY&connectionTimeZone=UTC";

        Properties props = new Properties();
        props.setProperty("user", user);
        props.setProperty("password", password);
        props.setProperty("trustCertificateKeyStoreUrl", trustUrl);
        props.setProperty("trustCertificateKeyStoreType", "PKCS12");
        props.setProperty("trustCertificateKeyStorePassword", trustPass);
        props.setProperty("fallbackToSystemTrustStore", "false");

        try (Connection conn = DriverManager.getConnection(jdbcUrl, props)) {
            if (mode.equals("inspect")) {
                inspect(conn, email);
            } else {
                promote(conn, email);
            }
        }
    }

    private static void inspect(Connection conn, String email) throws Exception {
        String sql = "SELECT id, email, role, revision, version FROM cap_account WHERE LOWER(email) = ?";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, email);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    System.out.println("STATUS=NOT_FOUND");
                    System.exit(3);
                }
                long id = rs.getLong("id");
                String foundEmail = rs.getString("email");
                String role = rs.getString("role");
                long revision = rs.getLong("revision");
                long version = rs.getLong("version");
                System.out.println("STATUS=FOUND");
                System.out.println("ACCOUNT_ID=" + id);
                System.out.println("ACCOUNT_EMAIL=" + foundEmail);
                System.out.println("ACCOUNT_ROLE=" + role);
                System.out.println("ACCOUNT_REVISION=" + revision);
                System.out.println("ACCOUNT_VERSION=" + version);
            }
        }
    }

    private static void promote(Connection conn, String email) throws Exception {
        conn.setAutoCommit(false);
        try {
            long id;
            String role;
            long revision;
            String selectSql = "SELECT id, role, revision FROM cap_account WHERE LOWER(email) = ? FOR UPDATE";
            try (PreparedStatement ps = conn.prepareStatement(selectSql)) {
                ps.setString(1, email);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        conn.rollback();
                        System.err.println("Cuenta no encontrada.");
                        System.exit(3);
                    }
                    id = rs.getLong("id");
                    role = rs.getString("role");
                    revision = rs.getLong("revision");
                }
            }

            if ("ADMIN".equalsIgnoreCase(role)) {
                conn.rollback();
                System.out.println("RESULT=ALREADY_ADMIN");
                return;
            }
            if (!"STUDENT".equalsIgnoreCase(role)) {
                conn.rollback();
                System.err.println("Rol actual inesperado: " + role);
                System.exit(4);
            }

            String updateSql = "UPDATE cap_account "
                + "SET role = 'ADMIN', revision = revision + 1, version = version + 1 "
                + "WHERE id = ? AND LOWER(email) = ? AND role = 'STUDENT'";
            int updated;
            try (PreparedStatement ps = conn.prepareStatement(updateSql)) {
                ps.setLong(1, id);
                ps.setString(2, email);
                updated = ps.executeUpdate();
            }

            if (updated != 1) {
                conn.rollback();
                System.err.println("No se pudo promover la cuenta de forma atomica.");
                System.exit(5);
            }

            conn.commit();
            System.out.println("RESULT=PROMOTED");
            System.out.println("ACCOUNT_ID=" + id);
            System.out.println("ACCOUNT_EMAIL=" + email);
            System.out.println("NEW_ROLE=ADMIN");
            System.out.println("NEW_REVISION=" + (revision + 1));
        } catch (Exception ex) {
            conn.rollback();
            throw ex;
        }
    }

    private static String requiredEnv(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Variable de entorno faltante: " + name);
        }
        return value;
    }
}
