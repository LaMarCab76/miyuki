CREATE TABLE "books" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "name" varchar, "created_at" datetime, "updated_at" datetime, "locale" varchar DEFAULT 'en', "description" text, "slug" varchar, "private" boolean DEFAULT 0);
CREATE TABLE "organizations" ("id" integer NOT NULL PRIMARY KEY, "name" varchar DEFAULT NULL, "book_id" integer DEFAULT NULL, "created_at" datetime DEFAULT NULL, "updated_at" datetime DEFAULT NULL, "settings" text DEFAULT '{}' NOT NULL, "theme" text DEFAULT '{}' NOT NULL, "profile" text DEFAULT '{}' NOT NULL, "progressive_display_lookahead" integer DEFAULT NULL, "target_audience" integer DEFAULT 0, "incognito_mode_enabled" boolean DEFAULT NULL, "display_name" text DEFAULT NULL, "display_description" text DEFAULT NULL, "wins_page" boolean DEFAULT NULL, "immersible" boolean DEFAULT NULL, "prevent_manual_evaluation_content" boolean DEFAULT NULL, "faqs" text DEFAULT NULL, CONSTRAINT "fk_rails_02b5c543e3"
FOREIGN KEY ("book_id")
  REFERENCES "books" ("id")
);
CREATE TABLE "guides" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "name" varchar, "created_at" datetime, "updated_at" datetime, "description" text, "locale" varchar DEFAULT 'en', "language_id" integer, "extra" text, "corollary" text, "beta" boolean DEFAULT 0, "expectations" text, "slug" varchar DEFAULT '' NOT NULL, "type" integer DEFAULT 0 NOT NULL, "authors" text, "collaborators" text, "id_format" varchar DEFAULT '%05d', "private" boolean DEFAULT 0, "teacher_info" text, "sources" text, "learn_more" text, "settings" text, "custom_expectations" text);
CREATE TABLE "exercises" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "name" varchar, "description" text, "test" text, "created_at" datetime, "updated_at" datetime, "language_id" integer DEFAULT 0, "submissions_count" integer, "guide_id" integer, "locale" varchar DEFAULT 'en', "hint" text, "extra" text, "number" integer, "corollary" text, "layout" integer DEFAULT 0 NOT NULL, "expectations" text, "type" varchar DEFAULT 'Problem' NOT NULL, "tag_list" text, "default_content" text, "bibliotheca_id" integer NOT NULL, "extra_visible" boolean DEFAULT 0, "manual_evaluation" boolean DEFAULT 0, "editor" integer DEFAULT 0 NOT NULL, "goal" text, "initial_state" varchar, "final_state" varchar, "assistance_rules" text, "randomizations" text, "free_form_editor_source" text, "teacher_info" text, "choices" text, "settings" text, "custom_expectations" text);
CREATE TABLE "languages" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "name" varchar, "runner_url" varchar, "created_at" datetime, "updated_at" datetime, "visible_success_output" boolean DEFAULT 0, "output_content_type" integer DEFAULT 0, "highlight_mode" varchar, "description" text, "queriable" boolean DEFAULT 0, "prompt" varchar, "stateful_console" boolean DEFAULT 0, "extension" varchar DEFAULT '' NOT NULL, "triable" boolean DEFAULT 0, "devicon" varchar, "comment_type" varchar DEFAULT 'cpp', "layout_js_urls" varchar, "layout_css_urls" varchar, "layout_html_urls" varchar, "editor_js_urls" varchar, "editor_html_urls" varchar, "editor_css_urls" varchar, "test_extension" varchar, "test_template" text, "feedback" boolean, "multifile" boolean DEFAULT 0, "layout_shows_loading_content" boolean, "editor_shows_loading_content" boolean, "settings" boolean DEFAULT 0, "expectations" boolean);
CREATE TABLE "topics" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "name" varchar, "locale" varchar, "description" text, "created_at" datetime, "updated_at" datetime, "appendix" text, "slug" varchar, "private" boolean DEFAULT 0);
CREATE TABLE "chapters" ("id" integer NOT NULL PRIMARY KEY, "created_at" datetime DEFAULT NULL, "updated_at" datetime DEFAULT NULL, "number" integer DEFAULT 0 NOT NULL, "book_id" integer DEFAULT NULL, "topic_id" integer DEFAULT NULL, CONSTRAINT "fk_rails_926eb76ba3"
FOREIGN KEY ("topic_id")
  REFERENCES "topics" ("id")
);
CREATE TABLE "lessons" ("id" integer NOT NULL PRIMARY KEY, "guide_id" integer DEFAULT NULL, "number" integer DEFAULT NULL, "created_at" datetime DEFAULT NULL, "updated_at" datetime DEFAULT NULL, "topic_id" integer DEFAULT NULL, CONSTRAINT "fk_rails_bac7128018"
FOREIGN KEY ("guide_id")
  REFERENCES "guides" ("id")
);
CREATE TABLE "complements" ("id" integer NOT NULL PRIMARY KEY, "guide_id" integer DEFAULT NULL, "book_id" integer DEFAULT NULL, "created_at" datetime DEFAULT NULL, "updated_at" datetime DEFAULT NULL, CONSTRAINT "fk_rails_358eb3050e"
FOREIGN KEY ("guide_id")
  REFERENCES "guides" ("id")
);
INSERT INTO books(id,name) VALUES(1,'Paradigmas de programación');
INSERT INTO organizations(id,name,book_id) VALUES(1,'Funcional · guía inicial',1);
INSERT INTO topics(id,name) VALUES(1,'Programación funcional');
INSERT INTO chapters(id,number,book_id,topic_id) VALUES(1,1,1,1);
INSERT INTO guides(id,name,description,slug) VALUES(1,'Funciones y tipos','Primeros pasos para pensar en funciones.','miyuki/funciones-y-tipos');
INSERT INTO lessons(id,number,topic_id,guide_id) VALUES(1,1,1,1);
INSERT INTO languages(id,name,extension,queriable) VALUES(1,'haskell','hs',1);
INSERT INTO exercises(id,number,bibliotheca_id,name,description,hint,default_content,test,guide_id,language_id,locale) VALUES(1,1,1,'Valores y tipos','Definí la constante `dias` con la cantidad de días de una semana.','Una constante también puede tener una firma de tipo.','dias :: Int
','describe "Valores y tipos" $ do
  it "dias `shouldBe` 7" $ dias `shouldBe` 7',1,1,'es');
INSERT INTO exercises(id,number,bibliotheca_id,name,description,hint,default_content,test,guide_id,language_id,locale) VALUES(2,2,2,'Primeras funciones','Definí `siguiente`, que suma uno a su argumento.','Usá el operador de suma.','siguiente :: Int -> Int
','describe "Primeras funciones" $ do
  it "siguiente 3 `shouldBe` 4" $ siguiente 3 `shouldBe` 4
  it "siguiente (-1) `shouldBe` 0" $ siguiente (-1) `shouldBe` 0',1,1,'es');
INSERT INTO exercises(id,number,bibliotheca_id,name,description,hint,default_content,test,guide_id,language_id,locale) VALUES(3,3,3,'El doble','Definí la función **doble**, que recibe un número y devuelve ese número multiplicado por dos.','Podés usar el operador de multiplicación.','doble :: Num a => a -> a
','describe "El doble" $ do
  it "doble 4 `shouldBe` 8" $ doble 4 `shouldBe` 8
  it "doble 0 `shouldBe` 0" $ doble 0 `shouldBe` 0
  it "doble (-3) `shouldBe` (-6)" $ doble (-3) `shouldBe` (-6)',1,1,'es');
INSERT INTO exercises(id,number,bibliotheca_id,name,description,hint,default_content,test,guide_id,language_id,locale) VALUES(4,4,4,'Componer funciones','Definí `dobleDelSiguiente` para duplicar el sucesor de un número.','Primero sumá uno y después duplicá.','dobleDelSiguiente :: Int -> Int
','describe "Componer funciones" $ do
  it "dobleDelSiguiente 3 `shouldBe` 8" $ dobleDelSiguiente 3 `shouldBe` 8',1,1,'es');
INSERT INTO exercises(id,number,bibliotheca_id,name,description,hint,default_content,test,guide_id,language_id,locale) VALUES(5,5,5,'Listas','Definí `duplicarTodos` para duplicar cada número de una lista.','Podés usar map.','duplicarTodos :: [Int] -> [Int]
','describe "Listas" $ do
  it "duplicarTodos [1,3] `shouldBe` [2,6]" $ duplicarTodos [1,3] `shouldBe` [2,6]
  it "duplicarTodos [] `shouldBe` []" $ duplicarTodos [] `shouldBe` []',1,1,'es');
INSERT INTO exercises(id,number,bibliotheca_id,name,description,hint,default_content,test,guide_id,language_id,locale) VALUES(6,6,6,'Aplicación parcial','Definí `sumarDiez` aplicando parcialmente la suma.','Podés usar (+ 10).','sumarDiez :: Int -> Int
','describe "Aplicación parcial" $ do
  it "sumarDiez 7 `shouldBe` 17" $ sumarDiez 7 `shouldBe` 17',1,1,'es');