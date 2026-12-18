import {
  pgTable,
  text,
  uuid,
  jsonb,
  timestamp,
  integer,
} from "drizzle-orm/pg-core";
import type { Board } from "@/lib/board";
export const boards = pgTable("jam_boards", {
  id: uuid().primaryKey().defaultRandom(),
  owner: text().notNull().unique(),
  data: jsonb().$type<Board>().notNull(),
  expires: timestamp().notNull(),
});
export const comments = pgTable("jam_comments", {
  id: uuid().primaryKey().defaultRandom(),
  shop: text().notNull(),
  body: text().notNull(),
  stars: integer().notNull(),
  created: timestamp().notNull().defaultNow(),
});
