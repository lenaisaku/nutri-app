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

// 1) Nove namirnice (alternative za alergene)
MERGE (f:Food {id:'f6'}) SET f.name='Heljdine pahuljice', f.caloriesPer100g=343.0;
MERGE (f:Food {id:'f7'}) SET f.name='Bezlaktozni jogurt', f.caloriesPer100g=61.0;
MERGE (f:Food {id:'f8'}) SET f.name='Bademovo mleko', f.caloriesPer100g=24.0;

// 2) Kategorije
MATCH (f:Food {id:'f6'}), (c:Category {name:'Žitarice'})          MERGE (f)-[:IN_CATEGORY]->(c);
MATCH (f:Food {id:'f7'}), (c:Category {name:'Mlečni proizvodi'})  MERGE (f)-[:IN_CATEGORY]->(c);
MATCH (f:Food {id:'f8'}), (c:Category {name:'Mlečni proizvodi'})  MERGE (f)-[:IN_CATEGORY]->(c);

// 3) Alergeni (heljda i bezlaktozni jogurt nemaju alergene koje pratimo)
MATCH (f:Food {id:'f8'}), (a:Allergen {name:'Orasasti plodovi'}) MERGE (f)-[:CONTAINS_ALLERGEN]->(a);

// 4) Slicnost (koristi se za alternative)
MATCH (a:Food {id:'f4'}), (b:Food {id:'f6'}) MERGE (a)-[s:SIMILAR_TO]->(b) SET s.score=0.9;
MATCH (a:Food {id:'f3'}), (b:Food {id:'f7'}) MERGE (a)-[s:SIMILAR_TO]->(b) SET s.score=0.95;
MATCH (a:Food {id:'f5'}), (b:Food {id:'f8'}) MERGE (a)-[s:SIMILAR_TO]->(b) SET s.score=0.7;

// 5) Svi nutrijenti po 100 g - MealService racuna proteine/UH/masti iz ovih veza
UNWIND [
  {id:'f1', p:0.3,  c:14.0, fat:0.2, v:2.4},
  {id:'f2', p:31.0, c:0.0,  fat:3.6, v:0.0},
  {id:'f3', p:3.5,  c:4.7,  fat:3.3, v:0.0},
  {id:'f4', p:13.5, c:66.0, fat:6.9, v:10.0},
  {id:'f5', p:3.3,  c:1.8,  fat:1.8, v:0.4},
  {id:'f6', p:13.3, c:71.5, fat:3.4, v:10.0},
  {id:'f7', p:3.5,  c:4.7,  fat:3.3, v:0.0},
  {id:'f8', p:0.6,  c:3.0,  fat:1.1, v:0.2}
] AS x
MATCH (food:Food {id:x.id})
UNWIND [['Protein', x.p], ['Ugljeni hidrati', x.c], ['Masti', x.fat], ['Vlakna', x.v]] AS n
MATCH (nu:Nutrient {name:n[0]})
MERGE (food)-[r:CONTAINS]->(nu) SET r.amountPer100g = n[1];


MATCH (g:Goal {name:'Gubitak težine'}) WHERE g.calorieAdjust IS NULL SET g.calorieAdjust = -15;
MATCH (g:Goal {name:'Povećanje mišićne mase'}) WHERE g.calorieAdjust IS NULL SET g.calorieAdjust = 10;