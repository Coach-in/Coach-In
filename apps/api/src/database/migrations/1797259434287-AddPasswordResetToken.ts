import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPasswordResetToken1797259434287 implements MigrationInterface {
  name = 'AddPasswordResetToken1797259434287';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "password_reset_token" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tokenHash" character varying(64) NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL, "user_id" uuid NOT NULL, CONSTRAINT "PK_838af121380dfe3a6330e04f5bb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_324e592c57094c9dcfa00ddf91" ON "password_reset_token" ("tokenHash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7eabb22ed38459ffc24dc8b415" ON "password_reset_token" ("user_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "password_reset_token" ADD CONSTRAINT "FK_7eabb22ed38459ffc24dc8b415d" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "password_reset_token" DROP CONSTRAINT "FK_7eabb22ed38459ffc24dc8b415d"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_7eabb22ed38459ffc24dc8b415"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_324e592c57094c9dcfa00ddf91"`,
    );
    await queryRunner.query(`DROP TABLE "password_reset_token"`);
  }
}
