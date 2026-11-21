CREATE CONSTRAINT user_id IF NOT EXISTS FOR (u:User) REQUIRE u.id IS UNIQUE;
CREATE CONSTRAINT user_email IF NOT EXISTS FOR (u:User) REQUIRE u.email IS UNIQUE;
CREATE CONSTRAINT food_id IF NOT EXISTS FOR (f:Food) REQUIRE f.id IS UNIQUE;
CREATE CONSTRAINT nutrient_name IF NOT EXISTS FOR (n:Nutrient) REQUIRE n.name IS UNIQUE;
CREATE CONSTRAINT allergen_name IF NOT EXISTS FOR (a:Allergen) REQUIRE a.name IS UNIQUE;
CREATE CONSTRAINT goal_name IF NOT EXISTS FOR (g:Goal) REQUIRE g.name IS UNIQUE;
CREATE CONSTRAINT category_name IF NOT EXISTS FOR (c:Category) REQUIRE c.name IS UNIQUE;
CREATE INDEX food_name IF NOT EXISTS FOR (f:Food) ON (f.name);

MERGE (:Allergen {name:'Gluten'});
MERGE (:Allergen {name:'Laktoza'});
MERGE (:Allergen {name:'Orasasti plodovi'});

MERGE (:Nutrient {name:'Protein', unit:'g'});
MERGE (:Nutrient {name:'Ugljeni hidrati', unit:'g'});
MERGE (:Nutrient {name:'Masti', unit:'g'});
MERGE (:Nutrient {name:'Vlakna', unit:'g'});

MERGE (:Category {name:'Voće'});
MERGE (:Category {name:'Mlečni proizvodi'});
MERGE (:Category {name:'Žitarice'});
MERGE (:Category {name:'Meso'});

MERGE (:Goal {name:'Gubitak težine'});
MERGE (:Goal {name:'Povećanje mišićne mase'});

MERGE (f:Food {id:'f1'}) SET f.name='Jabuka', f.caloriesPer100g=52.0;
MERGE (f:Food {id:'f2'}) SET f.name='Pileća prsa', f.caloriesPer100g=165.0;
MERGE (f:Food {id:'f3'}) SET f.name='Jogurt', f.caloriesPer100g=61.0;
MERGE (f:Food {id:'f4'}) SET f.name='Ovsene pahuljice', f.caloriesPer100g=389.0;
MERGE (f:Food {id:'f5'}) SET f.name='Sojino mleko', f.caloriesPer100g=33.0;

MATCH (g:Goal {name:'Gubitak težine'}), (n:Nutrient) WHERE n.name IN ['Protein','Vlakna'] MERGE (g)-[:PRIORITIZES]->(n);
MATCH (g:Goal {name:'Povećanje mišićne mase'}), (n:Nutrient {name:'Protein'}) MERGE (g)-[:PRIORITIZES]->(n);

MATCH (f:Food {id:'f1'}), (c:Category {name:'Voće'}), (n:Nutrient {name:'Vlakna'})
  MERGE (f)-[:IN_CATEGORY]->(c) MERGE (f)-[r:CONTAINS]->(n) SET r.amountPer100g=2.4;
MATCH (f:Food {id:'f2'}), (c:Category {name:'Meso'}), (n:Nutrient {name:'Protein'})
  MERGE (f)-[:IN_CATEGORY]->(c) MERGE (f)-[r:CONTAINS]->(n) SET r.amountPer100g=31.0;
MATCH (f:Food {id:'f3'}), (c:Category {name:'Mlečni proizvodi'}), (n:Nutrient {name:'Protein'}), (a:Allergen {name:'Laktoza'})
  MERGE (f)-[:IN_CATEGORY]->(c) MERGE (f)-[r:CONTAINS]->(n) SET r.amountPer100g=3.5 MERGE (f)-[:CONTAINS_ALLERGEN]->(a);
MATCH (f:Food {id:'f4'}), (c:Category {name:'Žitarice'}), (n:Nutrient {name:'Vlakna'}), (a:Allergen {name:'Gluten'})
  MERGE (f)-[:IN_CATEGORY]->(c) MERGE (f)-[r:CONTAINS]->(n) SET r.amountPer100g=10.0 MERGE (f)-[:CONTAINS_ALLERGEN]->(a);
MATCH (f:Food {id:'f5'}), (c:Category {name:'Mlečni proizvodi'}), (n:Nutrient {name:'Protein'})
  MERGE (f)-[:IN_CATEGORY]->(c) MERGE (f)-[r:CONTAINS]->(n) SET r.amountPer100g=3.3;
MATCH (a:Food {id:'f3'}), (b:Food {id:'f5'}) MERGE (a)-[s:SIMILAR_TO]->(b) SET s.score=0.8;

CREATE CONSTRAINT recipe_id IF NOT EXISTS FOR (r:Recipe) REQUIRE r.id IS UNIQUE;
CREATE CONSTRAINT plan_id IF NOT EXISTS FOR (p:Plan) REQUIRE p.id IS UNIQUE;
CREATE INDEX recipe_name IF NOT EXISTS FOR (r:Recipe) ON (r.name);