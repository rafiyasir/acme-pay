import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEmployees1795996800000 implements MigrationInterface {
  async up(queryRunner: QueryRunner) {
    await queryRunner.query('CREATE SEQUENCE employee_code_seq');

    // lpad cuts text longer than the target width, so the width grows with numbers above 99999.
    await queryRunner.query(`
      CREATE FUNCTION next_employee_code() RETURNS text LANGUAGE sql AS $$
        SELECT 'EMP-' || lpad(number::text, greatest(5, length(number::text)), '0')
        FROM nextval('employee_code_seq') AS number
      $$
    `);

    await queryRunner.query(`
      CREATE TABLE employees (
        id uuid PRIMARY KEY,
        code text NOT NULL DEFAULT next_employee_code(),
        full_name text NOT NULL,
        email text NOT NULL,
        job_title text NOT NULL,
        country text NOT NULL,
        employment_type text NOT NULL,
        hire_date date NOT NULL,
        salary integer NOT NULL,
        CONSTRAINT employees_code_key UNIQUE (code),
        CONSTRAINT employees_email_key UNIQUE (email)
      )
    `);

    // Ties the sequence to the column, so TRUNCATE ... RESTART IDENTITY restarts it.
    await queryRunner.query('ALTER SEQUENCE employee_code_seq OWNED BY employees.code');
  }

  async down(queryRunner: QueryRunner) {
    // Dropping the table also drops the sequence it owns.
    await queryRunner.query('DROP TABLE employees');
    await queryRunner.query('DROP FUNCTION next_employee_code');
  }
}
