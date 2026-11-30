import type { MigrationInterface, QueryRunner } from 'typeorm';

// The database now ignores letter case too, so a write that skips the domain cannot
// add the same email twice (E2). The index keeps the name the repository looks for.
export class UniqueLowerCaseEmail1795997000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner) {
    await queryRunner.query('ALTER TABLE employees DROP CONSTRAINT employees_email_key');
    await queryRunner.query('CREATE UNIQUE INDEX employees_email_key ON employees (lower(email))');
  }

  async down(queryRunner: QueryRunner) {
    await queryRunner.query('DROP INDEX employees_email_key');
    await queryRunner.query(
      'ALTER TABLE employees ADD CONSTRAINT employees_email_key UNIQUE (email)',
    );
  }
}
