import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCoachNotes1797687402497 implements MigrationInterface {
  name = 'AddCoachNotes1797687402497';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "coach_note" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "content" text NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT now(), "coach_id" uuid NOT NULL, "athlete_id" uuid NOT NULL, CONSTRAINT "PK_b5673206dae65ee1086dea825ff" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4d4640856dfd808c8e073fef25" ON "coach_note" ("athlete_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_coach_note_coach_athlete_created_at" ON "coach_note" ("coach_id", "athlete_id", "createdAt") `,
    );
    await queryRunner.query(
      `ALTER TABLE "coach_note" ADD CONSTRAINT "FK_ee14bfcb7f5222410046bab58de" FOREIGN KEY ("coach_id") REFERENCES "coach"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "coach_note" ADD CONSTRAINT "FK_4d4640856dfd808c8e073fef257" FOREIGN KEY ("athlete_id") REFERENCES "athlete"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "coach_note" DROP CONSTRAINT "FK_4d4640856dfd808c8e073fef257"`,
    );
    await queryRunner.query(
      `ALTER TABLE "coach_note" DROP CONSTRAINT "FK_ee14bfcb7f5222410046bab58de"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_coach_note_coach_athlete_created_at"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_4d4640856dfd808c8e073fef25"`,
    );
    await queryRunner.query(`DROP TABLE "coach_note"`);
  }
}
