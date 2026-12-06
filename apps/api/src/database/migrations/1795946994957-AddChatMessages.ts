import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddChatMessages1795946994957 implements MigrationInterface {
  name = 'AddChatMessages1795946994957';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "message" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "content" text NOT NULL, "sentAt" TIMESTAMP(3) NOT NULL DEFAULT now(), "readAt" TIMESTAMP(3), "relationship_id" uuid NOT NULL, "sender_id" uuid NOT NULL, CONSTRAINT "PK_ba01f0a3e0123651915008bc578" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c0ab99d9dfc61172871277b52f" ON "message" ("sender_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_message_relationship_sent_at" ON "message" ("relationship_id", "sentAt") `,
    );
    await queryRunner.query(
      `ALTER TABLE "message" ADD CONSTRAINT "FK_79e1b2db145a4ab1f252f94e6d1" FOREIGN KEY ("relationship_id") REFERENCES "relationship"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "message" ADD CONSTRAINT "FK_c0ab99d9dfc61172871277b52f6" FOREIGN KEY ("sender_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "message" DROP CONSTRAINT "FK_c0ab99d9dfc61172871277b52f6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "message" DROP CONSTRAINT "FK_79e1b2db145a4ab1f252f94e6d1"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_message_relationship_sent_at"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c0ab99d9dfc61172871277b52f"`,
    );
    await queryRunner.query(`DROP TABLE "message"`);
  }
}
