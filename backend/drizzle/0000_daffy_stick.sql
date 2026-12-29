CREATE TABLE "activities" (
	"id" bigint PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"distance" real,
	"elapsed_time" integer,
	"moving_time" integer,
	"elevation" real,
	"sport" text,
	"start_date" timestamp NOT NULL,
	"start_lat" real,
	"start_long" real,
	"average_speed" real,
	"max_speed" real,
	"summary_polyline" text,
	"extra_data_got" boolean DEFAULT false NOT NULL,
	"recheck_details" boolean DEFAULT true NOT NULL,
	"checked_date" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bags" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "bags_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"fell_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"activity_id" bigint,
	"bag_sequence" integer NOT NULL,
	"bag_date" timestamp,
	"manual" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "classifications" (
	"id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fell_classifications" (
	"fell_id" integer NOT NULL,
	"classification_id" integer NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "fell_classifications_fell_id_classification_id_pk" PRIMARY KEY("fell_id","classification_id")
);
--> statement-breakpoint
CREATE TABLE "fells" (
	"id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"elevation" real NOT NULL,
	"latitude" real NOT NULL,
	"longitude" real NOT NULL,
	"country" text NOT NULL,
	"trig" boolean NOT NULL,
	"trig_attached" boolean NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trigs" (
	"fell_id" integer NOT NULL,
	"trigpointing_id" integer PRIMARY KEY NOT NULL,
	"waypoint" text,
	"category_code" text NOT NULL,
	"condition" text NOT NULL,
	"county" text,
	"town" text,
	"approximate_elevation" boolean NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" integer PRIMARY KEY NOT NULL,
	"clerk_id" text NOT NULL,
	"first_name" text DEFAULT '',
	"last_name" text DEFAULT '',
	"profile_picture" text DEFAULT '',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"last_full_refresh" timestamp DEFAULT now() NOT NULL,
	"last_update_request" timestamp DEFAULT now() NOT NULL,
	"data_back_checked" boolean DEFAULT false NOT NULL,
	"first_update" boolean DEFAULT true NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "users_clerk_id_unique" UNIQUE("clerk_id")
);
--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bags" ADD CONSTRAINT "bags_fell_id_fells_id_fk" FOREIGN KEY ("fell_id") REFERENCES "public"."fells"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bags" ADD CONSTRAINT "bags_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bags" ADD CONSTRAINT "bags_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fell_classifications" ADD CONSTRAINT "fell_classifications_fell_id_fells_id_fk" FOREIGN KEY ("fell_id") REFERENCES "public"."fells"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fell_classifications" ADD CONSTRAINT "fell_classifications_classification_id_classifications_id_fk" FOREIGN KEY ("classification_id") REFERENCES "public"."classifications"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trigs" ADD CONSTRAINT "trigs_fell_id_fells_id_fk" FOREIGN KEY ("fell_id") REFERENCES "public"."fells"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "bags_fell_user_activity_sequence_unique" ON "bags" USING btree ("fell_id","user_id","activity_id","bag_sequence");--> statement-breakpoint
CREATE INDEX "fells_active_lat_lon_idx" ON "fells" USING btree ("active","latitude","longitude");