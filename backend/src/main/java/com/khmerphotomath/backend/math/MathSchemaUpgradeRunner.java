package com.khmerphotomath.backend.math;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;

/**
 * Ensures existing PostgreSQL varchar(500) columns in math_problems and math_problem_steps
 * are upgraded to TEXT so full LaTeX step-by-step solutions are never truncated.
 */
@Component
@Order(1)
public class MathSchemaUpgradeRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(MathSchemaUpgradeRunner.class);

    private final DataSource dataSource;
    private final JdbcTemplate jdbcTemplate;

    public MathSchemaUpgradeRunner(DataSource dataSource, JdbcTemplate jdbcTemplate) {
        this.dataSource = dataSource;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) {
        try (Connection conn = dataSource.getConnection()) {
            String product = conn.getMetaData().getDatabaseProductName();
            if (product == null || !product.toLowerCase().contains("postgresql")) {
                return;
            }
            jdbcTemplate.execute("ALTER TABLE IF EXISTS math_problems ALTER COLUMN expression TYPE TEXT");
            jdbcTemplate.execute("ALTER TABLE IF EXISTS math_problems ALTER COLUMN result TYPE TEXT");
            jdbcTemplate.execute("ALTER TABLE IF EXISTS math_problem_steps ALTER COLUMN title_km TYPE TEXT");
            jdbcTemplate.execute("ALTER TABLE IF EXISTS math_problem_steps ALTER COLUMN title_en TYPE TEXT");
            jdbcTemplate.execute("ALTER TABLE IF EXISTS math_problem_steps ALTER COLUMN detail_km TYPE TEXT");
            jdbcTemplate.execute("ALTER TABLE IF EXISTS math_problem_steps ALTER COLUMN detail_en TYPE TEXT");
            jdbcTemplate.execute("ALTER TABLE IF EXISTS math_problem_steps ALTER COLUMN math_expression TYPE TEXT");
            log.info("Verified PostgreSQL math_problems & math_problem_steps TEXT columns.");
        } catch (Exception ex) {
            log.warn("Skipped PostgreSQL TEXT column upgrade: {}", ex.getMessage());
        }
    }
}

