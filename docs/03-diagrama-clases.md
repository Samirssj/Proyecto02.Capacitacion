# Diagrama de Clases UML (Backend Real)

Diagrama generado directamente a partir de las 21 clases fuente en `backend/src/main/java/com/capacitacion/backend/`.

```mermaid
classDiagram
    direction TB

    class BackendApplication {
        +main(String[] args) void
    }

    %% --- Capa Controller ---
    class Api {
        -AccountRepo accounts
        -Catalog catalog
        -Sessions sessions
        -PasswordEncoder passwords
        -AuthRateLimiter limiter
        +csrf(CsrfToken) Map
        +courses(Account) List
        +me(Account) Me
        +register(Signup, HttpServletRequest, HttpServletResponse) Me
        +login(Login, HttpServletRequest, HttpServletResponse) Me
        +logout(Account, HttpServletResponse) void
        +enroll(long, Account) void
        +complete(long, long, Account) void
        +users() List
        +role(long, Role, Account) void
    }

    class InstitutionApi {
        -InstitutionService service
        -IdentityService identity
        +courses(Account) List
        +profile(Account) Map
        +register(Account, Person) void
        +updateOwn(Account, Person) void
        +lookup(Account, Identity) Object
        +enroll(long, Account) Map
        +people(Long cursoId) List
        +edit(long, Person) void
        +create(Offering) void
        +update(long, Offering) void
        +deactivate(long) void
        +report() List
        +cancel(long) void
        +reportParticipantsEnrolled() List
        +reportParticipantsByCourse(Long) List
        +reportEnrollmentsByDate(LocalDate, LocalDate) List
        +reportTopCourses() List
        +reportAvailableSeats() List
    }

    %% --- Capa Service ---
    class InstitutionService {
        -InstitutionRepo repo
        +profile(Account) Map
        +participants(Long) List
        +offerings(Account) List
        +register(Account, Person) void
        +updateOwnProfile(Account, Person) void
        +edit(long, Person) void
        +save(Long, Offering) void
        +deactivateOffering(long) void
        +enroll(long, Account) Map
        +cancelEnrollment(long) void
        +reportParticipantsEnrolled() List
        +reportParticipantsByCourse(Long) List
        +reportEnrollmentsByDate(LocalDate, LocalDate) List
        +reportTopCourses() List
        +reportAvailableSeats() List
    }

    class IdentityService {
        -boolean enabledFlag
        -String token
        -URI endpoint
        -RestClient client
        +enabled() boolean
        +lookup(long accountId, String rawDni) Result
    }

    class Catalog {
        -CourseRepo courses
        -LessonRepo lessons
        -EnrollmentRepo enrollments
        +list(Account) List
        +saveCourse(Long, CourseInput) Long
        +archiveCourse(long) void
        +saveLesson(long, Long, LessonInput) void
        +deleteLesson(long, long) void
        +enroll(long, Account) void
        +complete(long, long, Account) void
    }

    %% --- Capa Repository ---
    class InstitutionRepo {
        -JdbcTemplate db
        +people(Long) List
        +peopleByCourse(long) List
        +insertPerson(Account, Person) void
        +updateOwnPerson(long, Person) int
        +editPerson(long, Person) int
        +listings(long, boolean) List
        +lock(long) Optional
        +seats(long) List
        +findEnrollment(long, long) Optional
        +findEnrollmentById(long) Optional
        +save(Long, Offering) void
        +deactivateCourse(long) void
        +book(long, long, String) void
        +reactivateBooking(long, String) void
        +cancelEnrollment(long) int
        +reportParticipantsEnrolled() List
        +reportParticipantsByCourse(Long) List
        +reportEnrollmentsByDate(Timestamp, Timestamp) List
        +reportCourseMetrics(boolean) List
    }

    class AccountRepo {
        <<interface>>
        +findByEmail(String) Optional~Account~
    }
    class CourseRepo {
        <<interface>>
        +findByArchivedFalseOrderByCreatedAtDesc() List~Course~
        +findByPublishedTrueAndArchivedFalseOrderByCreatedAtDesc() List~Course~
    }
    class LessonRepo {
        <<interface>>
        +findByCourseIdOrderByPositionAscIdAsc(long) List~Lesson~
    }
    class EnrollmentRepo {
        <<interface>>
        +findByStudentId(long) List~Enrollment~
        +findByStudentIdAndCourseId(long, long) Optional~Enrollment~
    }

    %% --- Capa Entity (JPA) ---
    class Account {
        +Long id
        +String name
        +String email
        +String passwordHash
        +String role
        +long revision
        +long version
    }
    class Course {
        +Long id
        +String title
        +String description
        +String category
        +String image
        +String instructor
        +boolean published
        +boolean archived
        +int capacity
        +Instant createdAt
    }
    class Lesson {
        +Long id
        +Course course
        +String title
        +String content
        +int position
    }
    class Enrollment {
        +Long id
        +Account student
        +Course course
        +Set~Lesson~ completed
    }

    %% --- Capa Security, Config & Exception ---
    class Security {
        +filter(HttpSecurity, Sessions, String) SecurityFilterChain
        +passwords() PasswordEncoder
        +noPasswordLogin() UserDetailsService
    }
    class Sessions {
        -AccountRepo accounts
        -SecretKey key
        -boolean secure
        +issue(Account, HttpServletResponse) void
        +clear(HttpServletResponse) void
        +doFilterInternal(...) void
    }
    class AuthRateLimiter {
        +check(String scope, String clientKey) void
        +clear() void
    }
    class Errors {
        +validation(MethodArgumentNotValidException) ResponseEntity
        +unreadable(Exception) ResponseEntity
        +error(Exception) ResponseEntity
    }

    %% --- DTOs ---
    class Institution {
        <<record container>>
        +Person
        +Offering
        +Identity
    }
    class Models {
        <<record container>>
        +Signup
        +Login
        +Me
        +Role
        +CourseInput
        +LessonInput
    }

    %% --- Relaciones ---
    InstitutionApi --> InstitutionService
    InstitutionApi --> IdentityService
    InstitutionApi ..> Institution
    InstitutionService --> InstitutionRepo
    InstitutionService ..> Account

    Api --> AccountRepo
    Api --> Catalog
    Api --> Sessions
    Api --> AuthRateLimiter
    Api ..> Models

    Catalog --> CourseRepo
    Catalog --> LessonRepo
    Catalog --> EnrollmentRepo

    AccountRepo ..> Account
    CourseRepo ..> Course
    LessonRepo ..> Lesson
    EnrollmentRepo ..> Enrollment

    Lesson "*" --> "1" Course
    Enrollment "*" --> "1" Account
    Enrollment "*" --> "1" Course
    Enrollment "*" --> "*" Lesson

    Security --> Sessions
    Sessions --> AccountRepo
```
