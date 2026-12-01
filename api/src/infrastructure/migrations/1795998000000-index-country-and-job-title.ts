import type { MigrationInterface, QueryRunner } from 'typeorm';

// The columns the list filters and the pay statistics group by. The first index also
// serves a filter on country alone, so country needs no index of its own.
export class IndexCountryAndJobTitle1795998000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner) {
    await queryRunner.query(
      'CREATE INDEX employees_country_job_title_idx ON employees (country, job_title)',
    );
    await queryRunner.query('CREATE INDEX employees_job_title_idx ON employees (job_title)');
  }

  async down(queryRunner: QueryRunner) {
    await queryRunner.query('DROP INDEX employees_job_title_idx');
    await queryRunner.query('DROP INDEX employees_country_job_title_idx');
  }
}
